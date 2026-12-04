// 레슨 진도·퀴즈를 브라우저에서 한 곳에 들고 있는 작은 저장소(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - 로그인 여부는 설정 저장소(lib/learner-settings-store)의 load()가 알아낸 값을 같이 써요(요청 한 번).
//   로그인 상태면 GET /api/me/progress(401이면 로그인 전으로 봐요), 아니면 이 브라우저의 'ait:progress'.
// - 쓰기(seen·done·퀴즈): 로그인 상태면 설정 저장소와 같은 서버 저장(createServerStore)으로 epoch·세션 티켓을 붙여 보내요.
//   409(epoch 불일치·account_mismatch)나 401이면 서버 저장이 대기 중 쓰기를 버리고, 이 저장소는 다시 읽어요.
//   로그인 전이면 브라우저에 써요(저장이 막혀 있어도 화면은 그대로 동작).
// 홈('이어서 하기'·모듈 진도), 레슨(seen·done·퀴즈), 목차 완료 표시가 같은 저장소를 구독해요.

import { laterTime, earlierTime } from './learner-validate.ts';
import {
  browserStorage,
  createBrowserStore,
  createServerStore,
  type FetchLike,
  type KeyValueStorage,
  type Progress,
  type QuizResult,
  type ServerStore,
  type WriteOutcome,
} from './learner-store.ts';
import { sharedSettingsStore, type SettingsSnapshot } from './learner-settings-store.ts';

export type ProgressSnapshot = {
  status: 'idle' | 'loading' | 'ready';
  /** null: 아직 모름(또는 확인 실패) */
  loggedIn: boolean | null;
  progress: Progress;
};

export const INITIAL_PROGRESS: ProgressSnapshot = Object.freeze({ status: 'idle', loggedIn: null, progress: Object.freeze({}) as Progress });

/** 설정 저장소에서 진도 저장소가 쓰는 부분 */
export type SettingsSource = {
  load(): Promise<SettingsSnapshot>;
  getSnapshot(): SettingsSnapshot;
};

export type ProgressStoreDeps = {
  storage?: KeyValueStorage | null;
  fetch?: FetchLike;
  server?: ServerStore;
  settings?: SettingsSource;
};

/** 쓰기 결과: 어디에 썼는지(또는 버렸는지) */
export type ProgressWrite = 'server' | 'browser' | 'dropped' | 'failed';

const defaultFetch: FetchLike = (url, init) => fetch(url, init);
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

function cleanServerProgress(x: unknown): Progress {
  const out: Progress = {};
  if (!isObj(x)) return out;
  for (const [id, e] of Object.entries(x)) {
    if (!isObj(e)) continue;
    const seenAt = typeof e.seenAt === 'string' ? e.seenAt : null;
    const doneAt = typeof e.doneAt === 'string' ? e.doneAt : null;
    if (seenAt || doneAt) out[id] = { seenAt, doneAt };
  }
  return out;
}

/** POST /api/me/progress 응답의 progress {seenAt, doneAt} */
function entryOf(b: Obj): { seenAt: string | null; doneAt: string | null } {
  const p = isObj(b.progress) ? b.progress : {};
  return { seenAt: typeof p.seenAt === 'string' ? p.seenAt : null, doneAt: typeof p.doneAt === 'string' ? p.doneAt : null };
}

export function createProgressStore(deps: ProgressStoreDeps = {}) {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  const fetchImpl = deps.fetch ?? defaultFetch;
  const server = deps.server ?? createServerStore({ fetch: fetchImpl });
  const browser = () => createBrowserStore(storage);
  const listeners = new Set<() => void>();
  let snap: ProgressSnapshot = { ...INITIAL_PROGRESS, progress: browser().readProgress() };
  let inflight: Promise<ProgressSnapshot> | null = null;
  let generation = 0;

  function set(next: ProgressSnapshot) {
    snap = next;
    for (const l of [...listeners]) l();
  }

  /** 로그인 여부: 설정 저장소가 있으면 그 결과, 없으면 profile GET 결과 */
  async function whoAmI(): Promise<boolean | null> {
    if (deps.settings) {
      const s = deps.settings.getSnapshot().status === 'ready' ? deps.settings.getSnapshot() : await deps.settings.load();
      if (s.loggedIn !== true) return s.loggedIn;
      if (!server.session) await server.load();
      return server.session ? true : false;
    }
    return (await server.load()) ? true : false;
  }

  async function doLoad(gen: number): Promise<ProgressSnapshot> {
    const apply = (next: ProgressSnapshot) => {
      if (gen === generation) set(next);
      return snap;
    };
    if (snap.status !== 'ready') set({ ...snap, status: 'loading' });
    const loggedIn = await whoAmI();
    if (loggedIn !== true) return apply({ status: 'ready', loggedIn, progress: browser().readProgress() });
    let res: Response;
    try {
      res = await fetchImpl('/api/me/progress', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      return apply({ status: 'ready', loggedIn: null, progress: {} });
    }
    if (res.status === 401) return apply({ status: 'ready', loggedIn: false, progress: browser().readProgress() });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    if (!res.ok || !isObj(body)) return apply({ status: 'ready', loggedIn: true, progress: {} });
    if (server.session && typeof body.progressEpoch === 'number') server.session.progressEpoch = body.progressEpoch;
    return apply({ status: 'ready', loggedIn: true, progress: cleanServerProgress(body.progress) });
  }

  function load(): Promise<ProgressSnapshot> {
    if (!inflight) {
      const gen = generation;
      const p: Promise<ProgressSnapshot> = doLoad(gen)
        .catch(() => {
          if (gen === generation) set({ status: 'ready', loggedIn: null, progress: browser().readProgress() });
          return snap;
        })
        .finally(() => {
          if (inflight === p) inflight = null;
        });
      inflight = p;
    }
    return inflight;
  }

  /** 읽는 중인 결과를 버리고 새로 읽어요(계정·epoch가 바뀐 뒤). */
  function reload(): Promise<ProgressSnapshot> {
    generation++;
    inflight = null;
    if (deps.settings) void deps.settings.load();
    return load();
  }

  async function ready(): Promise<ProgressSnapshot> {
    return snap.status === 'ready' ? snap : load();
  }

  function patch(lessonId: string, f: (e: { seenAt: string | null; doneAt: string | null }) => { seenAt: string | null; doneAt: string | null }) {
    const cur = snap.progress[lessonId] ?? { seenAt: null, doneAt: null };
    set({ ...snap, progress: { ...snap.progress, [lessonId]: f(cur) } });
  }

  /** 서버 쓰기 결과를 정리해요. 계정·epoch가 바뀌었으면(대기 쓰기는 서버 저장이 이미 버림) 다시 읽어요. */
  function settle(r: WriteOutcome, onOk: (body: Obj) => void): ProgressWrite {
    if (r.ok) {
      onOk(r.body);
      return 'server';
    }
    if (r.reason === 'account' || r.reason === 'epoch' || r.reason === 'dropped') {
      void reload();
      return 'dropped';
    }
    return 'failed';
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: (): ProgressSnapshot => snap,
    getServerSnapshot: (): ProgressSnapshot => INITIAL_PROGRESS,
    load,
    reload,
    /** 레슨을 봤어요(이 방문의 visitId와 함께). */
    async markSeen(lessonId: string, visitId: string): Promise<ProgressWrite> {
      const s = await ready();
      if (s.loggedIn === true) {
        const r = await server.markSeen(lessonId, visitId);
        return settle(r, (b) => {
          const row = entryOf(b);
          const seenAt = row.seenAt ?? new Date().toISOString();
          patch(lessonId, (e) => ({ seenAt: laterTime(e.seenAt, seenAt), doneAt: earlierTime(e.doneAt, row.doneAt) }));
        });
      }
      const at = new Date().toISOString();
      browser().markSeen(lessonId, visitId, at);
      patch(lessonId, (e) => ({ seenAt: laterTime(e.seenAt, at), doneAt: e.doneAt }));
      return 'browser';
    },
    /** 레슨을 끝냈어요(먼저 끝낸 시각을 지켜요). */
    async markDone(lessonId: string): Promise<ProgressWrite> {
      const s = await ready();
      if (s.loggedIn === true) {
        const r = await server.markDone(lessonId);
        return settle(r, (b) => {
          const row = entryOf(b);
          const doneAt = row.doneAt ?? new Date().toISOString();
          patch(lessonId, (e) => ({ seenAt: laterTime(e.seenAt, row.seenAt), doneAt: earlierTime(e.doneAt, doneAt) }));
        });
      }
      const at = new Date().toISOString();
      browser().markDone(lessonId, at);
      patch(lessonId, (e) => ({ seenAt: e.seenAt, doneAt: earlierTime(e.doneAt, at) }));
      return 'browser';
    },
    /** 퀴즈 결과 저장(같은 clientId는 한 번만 — 서버·브라우저 모두). */
    async addQuiz(result: QuizResult): Promise<ProgressWrite> {
      const s = await ready();
      if (s.loggedIn === true) return settle(await server.addQuiz(result), () => undefined);
      browser().addQuiz(result);
      return 'browser';
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;

let shared: ProgressStore | null = null;

/** 브라우저에서 하나만 쓰는 저장소. 설정 저장소와 같은 서버 저장(세션 티켓·epoch)을 써요. */
export function sharedProgressStore(): ProgressStore {
  if (!shared) {
    const settings = sharedSettingsStore();
    shared = createProgressStore({ settings, server: settings.server });
  }
  return shared;
}
