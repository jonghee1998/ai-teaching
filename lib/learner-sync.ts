// 화면이 저장 계층(lib/learner-store.ts)을 부르는 자리(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - 로그인·가입·복구 직후 이관: startAuthImport(응답 본문) — 어떤 await보다 먼저 소유자를 고정하고 뒤에서 보내요.
//   이관 실패는 로그인 실패가 아니에요: waitThenGo가 정해진 시간(IMPORT_WAIT_MS) 안에 안 끝나도 그대로 이동해요.
// - 다음 페이지 로드에서 재시도: retryPendingImport(대기 스냅샷이 있을 때만 profile GET).
// - 첫 설문 저장: saveSurveyProfile(로그인 상태면 서버 — 세션 티켓을 붙여서, 아니면 브라우저).
// - 로그아웃·탈퇴 뒤 정리: signOutAndClear(200일 때만 브라우저 학습 기록을 지움).

import {
  beginImport,
  browserStorage,
  clearLearnerBrowserData,
  createBrowserStore,
  createServerStore,
  readImportPending,
  runImport,
  type ImportDeps,
  type ImportStatus,
  type KeyValueStorage,
  type LearnerProfile,
  type ServerStore,
  type FetchLike,
} from './learner-store.ts';

/** 로그인·가입·복구 뒤 이동하기 전에 이관을 기다리는 최대 시간(ms) */
export const IMPORT_WAIT_MS = 3000;
/** 설문을 마치고 첫 레슨으로 가기 전에 저장을 기다리는 최대 시간(ms) */
export const SAVE_WAIT_MS = 3000;

export type ImportResult = ImportStatus | 'error';

// 한 페이지 안의 이관은 하나씩(로그인 화면의 재시도와 로그인 직후 이관이 겹치지 않게).
let importQueue: Promise<unknown> = Promise.resolve();
function queueImport(deps: ImportDeps): Promise<ImportResult> {
  const run = () => runImport(deps).catch((): ImportResult => 'error');
  const p = importQueue.then(run, run);
  importQueue = p;
  return p;
}

/** 로그인·가입·복구 응답 본문에서 user.loginId를 읽어요(없으면 null). */
export function authLoginId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return null;
  const user = (body as { user?: unknown }).user;
  if (typeof user !== 'object' || user === null) return null;
  const loginId = (user as { loginId?: unknown }).loginId;
  return typeof loginId === 'string' && loginId ? loginId : null;
}

/**
 * 로그인(200)·가입(201)·복구(200) 응답을 받은 자리에서 불러요. 이 함수 안의 동기 구간에서
 * 소유자를 고정(beginImport: 다른 계정의 대기 기록은 지우고, 아니면 owner={loginId, ticket:null} 스냅샷)한 뒤
 * 이관을 뒤에서 시작해요. 돌려주는 약속은 실패해도 reject하지 않아요.
 */
export function startAuthImport(responseBody: unknown, deps: ImportDeps = {}): Promise<ImportResult> {
  const loginId = authLoginId(responseBody);
  if (!loginId) return Promise.resolve('logged-out');
  try {
    beginImport(loginId, { storage: deps.storage });
  } catch {
    return Promise.resolve('error');
  }
  return queueImport(deps);
}

/** 다음 페이지 로드에서 남은 이관을 다시 보내요. 대기 스냅샷이 없으면 아무 요청도 하지 않아요. */
export function retryPendingImport(deps: ImportDeps = {}): Promise<ImportResult> {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  if (!readImportPending(storage)) return Promise.resolve('done');
  return queueImport({ ...deps, storage });
}

/** p가 ms 안에 끝나면 그 값, 아니면 'timeout'(p의 실패도 'timeout'처럼 넘겨요). */
export function settleWithin<T>(p: Promise<T>, ms: number): Promise<T | 'timeout'> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('timeout'), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve('timeout');
      },
    );
  });
}

/** 작업(이관·저장)을 ms까지만 기다린 뒤 이동해요. 작업이 실패하거나 늦어도 이동은 해요. */
export async function waitThenGo(work: Promise<unknown> | null | undefined, go: () => void, ms: number): Promise<void> {
  if (work) await settleWithin(work, ms);
  go();
}

export type SurveySaveResult =
  | 'server' // 로그인 상태: 계정에 저장
  | 'browser' // 로그인 전: 이 브라우저에 저장
  | 'account-mismatch' // 쓰는 사이 계정이 바뀜(409 account_mismatch): 버리고 브라우저로도 옮기지 않음
  | 'failed'; // 저장 못 함(화면은 그대로 이동)

export type SurveySaveDeps = { storage?: KeyValueStorage | null; fetch?: FetchLike; server?: ServerStore };

/**
 * 첫 설문 결과(수준·내 AI 구성)를 저장해요. profile GET이 200이면 계정에(세션 티켓을 붙인 PUT),
 * 401·실패면 브라우저에 저장해요. 계정 쓰기가 409 account_mismatch면 버리고 브라우저로 옮기지 않아요
 * (오래된 탭의 값이 다른 계정의 브라우저 기록이 되지 않게). 쓰는 사이 로그아웃(401)됐으면 브라우저에 저장해요.
 */
export async function saveSurveyProfile(profile: LearnerProfile, deps: SurveySaveDeps = {}): Promise<SurveySaveResult> {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  const toBrowser = (): SurveySaveResult => (createBrowserStore(storage).writeProfile(profile) ? 'browser' : 'failed');
  try {
    const server = deps.server ?? createServerStore({ fetch: deps.fetch });
    const session = await server.load();
    if (!session) return toBrowser();
    const r = await server.putProfile(profile);
    if (r.ok) return 'server';
    if (r.reason === 'account' && r.status === 401 && !server.session) return toBrowser();
    if (r.reason === 'account' || r.reason === 'dropped') return 'account-mismatch';
    return 'failed';
  } catch {
    return 'failed';
  }
}

/**
 * 로그아웃(POST /api/auth/logout)·탈퇴(DELETE /api/auth/me)를 보내고, 200이면 그 자리에서
 * 브라우저의 학습 기록(진도·퀴즈·시작 시각·방문·이관 대기)을 지워요. 실패 응답·네트워크 오류면 지우지 않아요
 * (오류는 그대로 던져요).
 */
export async function signOutAndClear<R extends { status: number }>(
  send: () => Promise<R>,
  storage: KeyValueStorage | null = browserStorage(),
): Promise<R> {
  const res = await send();
  if (res.status === 200) clearLearnerBrowserData(storage);
  return res;
}
