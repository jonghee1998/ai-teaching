// 저장된 내 수준·내 AI 구성을 브라우저에서 한 곳에 들고 있는 작은 저장소(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - 처음 값: 이 브라우저의 'ait:profile'(로그인 전 저장값).
// - load(): GET /api/auth/me로 로그인했는지 먼저 봐요(로그인 전이면 200 user:null이라 /api/me/* 401 없이 끝나요).
//   로그인했으면 GET /api/me/profile의 계정 profile이 저장값이에요(비었으면 브라우저 값). 로그인 전(false)은
//   user:null 또는 profile GET 401일 때만이에요. 5xx·연결 실패·시간 초과·본문 모양 틀림은 '모름'(loggedIn null)으로 두고
//   status는 'ready'예요(sheetLoadState가 'failed'). 모름 뒤 load()는 읽는 동안 'loading'이에요.
//   요청마다 제한 시간(withFetchTimeout)이 있어서 응답이 없어도 load()가 끝나요.
// - save(): lib/learner-actions saveSurveyProfile과 같은 규칙 — profile GET이 401이면 브라우저에 쓰고, 로그인 상태면
//   세션 티켓을 붙여 PUT해요(applied가 true일 때만 'server'). 로그인 여부를 모르거나 저장이 안 됐으면 'failed'(저장값 그대로).
//   409 account_mismatch면 버리고 다시 읽어요.
// 헤더 알약·시트·레슨 본문이 같은 저장소를 구독하므로 저장하면 한꺼번에 바뀌어요.

import { FETCH_TIMEOUT_MS, saveSurveyProfile, withFetchTimeout, type SurveySaveResult } from './learner-actions.ts';
import {
  browserStorage,
  createBrowserStore,
  createServerStore,
  type FetchLike,
  type KeyValueStorage,
  type LearnerProfile,
  type ServerStore,
} from './learner-store.ts';

export type SettingsSnapshot = {
  /** 'ready'가 되기 전에는 브라우저 저장값만 알아요. */
  status: 'idle' | 'loading' | 'ready';
  /** null: 아직 모름(또는 확인 실패) */
  loggedIn: boolean | null;
  saved: LearnerProfile | null;
};

export const INITIAL_SETTINGS: SettingsSnapshot = Object.freeze({ status: 'idle', loggedIn: null, saved: null });

export type SettingsStoreDeps = {
  storage?: KeyValueStorage | null;
  fetch?: FetchLike;
  server?: ServerStore;
  /** 요청 하나를 기다리는 가장 긴 시간(ms). 테스트에서 짧게 넣어요. */
  timeoutMs?: number;
};

/** 시트가 보여 줄 읽기 상태: 읽는 중 / 확인 실패(다시 해야 함) / 준비됨 */
export function sheetLoadState(snapshot: Pick<SettingsSnapshot, 'status' | 'loggedIn'>): 'loading' | 'failed' | 'ready' {
  if (snapshot.status !== 'ready') return 'loading';
  return snapshot.loggedIn === null ? 'failed' : 'ready';
}

const defaultFetch: FetchLike = (url, init) => fetch(url, init);

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** 로그인했는지: true·false, 알 수 없으면(5xx·예외·본문 모양 틀림) null. lib/progress-store.ts와 같은 규칙. */
async function authUser(fetchImpl: FetchLike): Promise<boolean | null> {
  try {
    const res = await fetchImpl('/api/auth/me', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (!isObj(body) || !('user' in body)) return null;
    if (body.user === null) return false;
    return isObj(body.user) ? true : null;
  } catch {
    return null;
  }
}

export function createSettingsStore(deps: SettingsStoreDeps = {}) {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  // authUser·서버 저장소·저장이 모두 이 감싼 fetch를 써요(deps.server를 직접 넘기면 그 server의 fetch는 그대로).
  const fetchImpl = withFetchTimeout(deps.fetch ?? defaultFetch, deps.timeoutMs ?? FETCH_TIMEOUT_MS);
  const server = deps.server ?? createServerStore({ fetch: fetchImpl });
  const local = () => createBrowserStore(storage).readProfile();
  const listeners = new Set<() => void>();
  let snap: SettingsSnapshot = { ...INITIAL_SETTINGS, saved: local() };
  let inflight: Promise<SettingsSnapshot> | null = null;
  // 저장이 끝나거나(성공·계정 바뀜) 할 때마다 올려요. 읽기를 시작할 때의 번호와 다르면 그 읽기 결과는 버려요
  // (저장 전에 시작한 느린 GET이 방금 저장한 값을 옛 값으로 되돌리지 않게).
  let generation = 0;

  function set(next: SettingsSnapshot) {
    snap = next;
    for (const l of [...listeners]) l();
  }

  async function doLoad(gen: number): Promise<SettingsSnapshot> {
    const apply = (next: SettingsSnapshot) => {
      if (gen === generation) set(next);
      return snap;
    };
    // 처음 읽거나, 지난번 확인이 실패(loggedIn null)였던 다시 읽기는 읽는 동안 'loading'이에요.
    if (snap.status !== 'ready' || snap.loggedIn === null) set({ ...snap, status: 'loading' });
    const user = await authUser(fetchImpl);
    if (user !== true) return apply({ status: 'ready', loggedIn: user === false ? false : null, saved: local() });
    const session = await server.load();
    if (!session) {
      // 401일 때만 로그인 전이에요. 5xx·연결 실패·시간 초과·본문 모양 틀림은 모름.
      return apply({ status: 'ready', loggedIn: server.lastLoadStatus === 401 ? false : null, saved: local() });
    }
    return apply({ status: 'ready', loggedIn: true, saved: session.profile ?? local() });
  }

  function load(): Promise<SettingsSnapshot> {
    if (!inflight) {
      const gen = generation;
      const p: Promise<SettingsSnapshot> = doLoad(gen)
        .catch(() => {
          if (gen === generation) set({ status: 'ready', loggedIn: null, saved: local() });
          return snap;
        })
        .finally(() => {
          if (inflight === p) inflight = null;
        });
      inflight = p;
    }
    return inflight;
  }

  /** 지금 읽는 중인 결과를 무효로 하고, 다음 load()는 새로 읽게 해요. */
  function invalidate() {
    generation++;
    inflight = null;
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot(): SettingsSnapshot {
      return snap;
    },
    getServerSnapshot(): SettingsSnapshot {
      return INITIAL_SETTINGS;
    },
    /** 저장값을 다시 읽어요. 이미 읽는 중이면 그 결과를 같이 기다려요(화면 여러 곳이 불러도 요청은 한 번). */
    load,
    /** 시트에서 저장. 'server'·'browser'면 바로 저장값을 바꿔요. 'dropped'(계정이 바뀜)면 다시 읽어요. */
    async save(profile: LearnerProfile): Promise<SurveySaveResult> {
      let result: SurveySaveResult;
      try {
        result = await saveSurveyProfile(profile, { storage, server });
      } catch {
        result = 'failed';
      }
      if (result === 'server' || result === 'browser') {
        invalidate();
        set({ status: 'ready', loggedIn: result === 'server', saved: profile });
      } else if (result === 'dropped') {
        invalidate();
        void load();
      }
      return result;
    },
  };
}

export type SettingsStore = ReturnType<typeof createSettingsStore>;

let shared: SettingsStore | null = null;

/** 브라우저에서 하나만 쓰는 저장소(헤더·레슨 본문이 같이 구독). */
export function sharedSettingsStore(): SettingsStore {
  if (!shared) shared = createSettingsStore();
  return shared;
}
