// 화면이 부르는 학습 기록 동작(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - finishAuth: 로그인·가입·복구 응답을 받은 자리에서 이관을 시작(소유자 고정은 첫 await 전)하고 정해진 시간까지만 기다려요.
// - saveSurveyProfile: 첫 설문 결과 저장. 로그인 상태면 서버(세션 티켓을 붙여, applied가 true일 때만 성공), 401이면 브라우저,
//   연결 실패·5xx·응답 없음(제한 시간 withFetchTimeout)은 아무 데도 쓰지 않고 실패.
// - loadMeProfile: 내 정보 '내 AI 구성' 칸의 profile 읽기(meProfileState에 제한 시간을 붙임).
// - clearAfterSignOut: 로그아웃·탈퇴가 200으로 끝난 뒤에만 브라우저 학습 기록을 지워요.
// - confirmAndResetProgress: 내 정보 '진도 처음부터 다시'(확인 → 대기 쓰기 중지 → reset → 브라우저 기록 지움 → 다시 읽기).

import type { Level } from './curriculum.ts';
import type { ProfileEntry } from './providers.ts';
import type { ResetResult } from './progress-store.ts';
import { browserSession, clearEntryPass, type SessionLike } from './entry-gate.ts';
import {
  IMPORT_WAIT_MS,
  browserStorage,
  clearLearnerBrowserData,
  createBrowserStore,
  createServerStore,
  importAfterAuth,
  meProfileState,
  waitAtMost,
  type FetchLike,
  type ImportStatus,
  type KeyValueStorage,
  type LearnerProfile,
  type ServerStore,
  type SessionOwner,
} from './learner-store.ts';

export type AuthDeps = { storage?: KeyValueStorage | null; fetch?: FetchLike };

/**
 * 로그인·가입·복구 성공 응답을 받은 바로 그 자리에서 불러요(이 함수 안에서 소유자 고정 스냅샷이 await 전에 저장돼요).
 * 돌려준 약속은 이관이 끝나거나 waitMs가 지나면 풀려요(이관 실패는 로그인 실패가 아니에요).
 */
export function finishAuth(
  responseBody: unknown,
  deps: AuthDeps & { waitMs?: number } = {},
): Promise<ImportStatus | 'timeout'> {
  let started: Promise<ImportStatus>;
  try {
    started = importAfterAuth(responseBody, { storage: deps.storage, fetch: deps.fetch });
  } catch {
    started = Promise.resolve('retry-later');
  }
  return waitAtMost(started, deps.waitMs ?? IMPORT_WAIT_MS);
}

export type SurveySaveResult =
  | 'server' // 계정에 저장(PUT 200이고 applied가 true)
  | 'browser' // 로그인 전(profile GET 401): 이 브라우저에 저장
  | 'dropped' // 쓰는 사이 계정이 바뀜(401·409 account_mismatch): 버리고 브라우저로도 옮기지 않음
  | 'failed'; // 저장 실패: 로그인 여부를 모름(연결 실패·5xx·시간 초과·본문 모양 틀림)이거나 PUT 실패·applied 아님, 브라우저 쓰기 실패. 브라우저에 쓰지 않음

/** 설문 결과로 저장할 프로필 */
export function surveyLearnerProfile(level: Level, ais: ProfileEntry[], at: string = new Date().toISOString()): LearnerProfile {
  return { level, ais, updatedAt: at };
}

/** 설정·진도 저장·읽기 요청 하나를 기다리는 가장 긴 시간(ms). 넘으면 연결 실패와 같게 다뤄요. */
export const FETCH_TIMEOUT_MS = 10000;

/**
 * fetch를 제한 시간으로 감싸요. 호출마다 AbortController 신호를 붙이고, ms가 지나면 abort하고 reject해요
 * (가짜 fetch가 signal을 무시해도 끝나요). 제때 온 응답은 그대로 돌려줘요.
 */
export function withFetchTimeout(fetchImpl: FetchLike, ms: number = FETCH_TIMEOUT_MS): FetchLike {
  return (url, init) => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('timeout'));
      }, ms);
    });
    let request: Promise<Response>;
    try {
      request = Promise.resolve(fetchImpl(url, { ...init, signal: controller.signal }));
    } catch (e) {
      clearTimeout(timer);
      return Promise.reject(e);
    }
    request.catch(() => undefined); // 시간 초과 뒤에 늦게 거부돼도 처리 안 된 거부가 되지 않게
    // 헤더가 온 뒤 본문이 끝나지 않는 경우도 같은 제한 시간 안에 끝나야 해요: 복제본의 본문을 다 받은 뒤에 응답을 돌려줘요
    // (본문을 읽다 실패하면 그대로 돌려줘서 부른 쪽의 JSON 읽기 실패로 이어져요).
    const whole = request.then(async (res) => {
      try {
        if (typeof res.clone === 'function') await res.clone().arrayBuffer();
      } catch {
        // 읽기 오류는 부른 쪽이 res.json()에서 겪어요
      }
      return res;
    });
    whole.catch(() => undefined);
    return Promise.race([whole, timeout]).finally(() => clearTimeout(timer));
  };
}

/**
 * PUT으로 보낼 프로필. 서버 값(serverProfile)보다 새 값의 updatedAt이 늦지 않으면(같거나 이르면, 기기 시계가 느린 경우)
 * 서버 값 + 1ms로 바꾼 복사본을 돌려줘요. 늦으면 받은 객체 그대로예요(받은 객체는 고치지 않아요).
 */
export function profileForPut(profile: LearnerProfile, serverProfile: LearnerProfile | null): LearnerProfile {
  if (!serverProfile) return profile;
  const server = Date.parse(serverProfile.updatedAt);
  const mine = Date.parse(profile.updatedAt);
  if (!Number.isFinite(server) || server >= 8.64e15) return profile; // 날짜 범위 끝에서는 +1ms를 만들 수 없어요
  if (Number.isFinite(mine) && mine > server) return profile;
  return { ...profile, updatedAt: new Date(server + 1).toISOString() };
}

/**
 * 첫 설문 결과를 저장해요. profile GET이 로그인 상태를 알려 주면 서버에(세션 티켓을 붙여) PUT하고,
 * 401(로그인 전)이면 브라우저('ait:profile')에 써요. 연결 실패·5xx·응답 없음(제한 시간)·본문 모양 틀림은
 * 로그인 여부를 모르므로 아무 데도 쓰지 않고 'failed'예요. PUT은 200이어도 applied가 true일 때만 'server'예요.
 */
export async function saveSurveyProfile(
  profile: LearnerProfile,
  deps: AuthDeps & { server?: ServerStore; timeoutMs?: number } = {},
): Promise<SurveySaveResult> {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  const server =
    deps.server ??
    createServerStore({ fetch: withFetchTimeout(deps.fetch ?? ((url, init) => fetch(url, init)), deps.timeoutMs ?? FETCH_TIMEOUT_MS) });
  const session = await server.load();
  if (!session) {
    if (server.lastLoadStatus !== 401) return 'failed';
    return createBrowserStore(storage).writeProfile(profile) ? 'browser' : 'failed';
  }
  const r = await server.putProfile(profileForPut(profile, session.profile));
  if (r.ok) return r.body.applied === true ? 'server' : 'failed';
  if (r.reason === 'account' || r.reason === 'dropped') return 'dropped';
  return 'failed';
}

/**
 * 내 정보 '내 AI 구성' 칸의 읽기: 제한 시간을 붙인 fetch로 meProfileState를 불러 그 결과를 그대로 돌려줘요.
 * 응답 없음·본문이 끝나지 않음도 연결 실패·5xx와 같은 error(다시 불러오기 가능)예요. 401만 logged-out이에요.
 */
export function loadMeProfile(deps: { fetch?: FetchLike; timeoutMs?: number } = {}): ReturnType<typeof meProfileState> {
  return meProfileState(withFetchTimeout(deps.fetch ?? ((url, init) => fetch(url, init)), deps.timeoutMs ?? FETCH_TIMEOUT_MS));
}

/**
 * 내 정보 '진도 처음부터 다시' 순서: ① 확인(취소면 아무 요청도 보내지 않고 'cancelled') ② 대기 중 쓰기 중지와
 * POST /api/me/progress/reset(store.resetProgress — 세션 티켓을 붙임) ③ 200이고 새 epoch를 확인하면 브라우저 진도·퀴즈·startedAt·방문·
 * import-pending 지움 ④ 새 epoch로 다시 읽기. store는 lib/progress-store.ts의 진도 저장소예요.
 * owner는 확인 전에 화면에 보인 진도의 주인(meProgressState의 owner)이에요. 확인하는 순간 세션을 새로 읽지 않아요 —
 * 그사이 다른 탭에서 계정이 바뀌었으면 서버가 409 account_mismatch로 막아요. owner를 모르면 요청 없이 'failed'.
 */
export async function confirmAndResetProgress(
  confirm: () => boolean | Promise<boolean>,
  store: { resetProgress(owner: SessionOwner): Promise<ResetResult> },
  owner: SessionOwner | null,
): Promise<ResetResult> {
  let ok = false;
  try {
    ok = await confirm();
  } catch {
    ok = false;
  }
  if (!ok) return 'cancelled';
  if (!owner) return 'failed';
  return store.resetProgress(owner);
}

/**
 * 로그아웃·탈퇴 응답을 받은 뒤 불러요. 200일 때만 브라우저 학습 기록과 이 탭의 첫 진입 기억(sessionStorage)을 지우고 true
 * (실패 응답이면 그대로 남겨요).
 */
export function clearAfterSignOut(
  status: number,
  storage: KeyValueStorage | null = browserStorage(),
  session: SessionLike | null = browserSession(),
): boolean {
  if (status !== 200) return false;
  clearLearnerBrowserData(storage);
  clearEntryPass(session);
  return true;
}
