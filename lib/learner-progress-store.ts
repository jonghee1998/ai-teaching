// 레슨 진도·퀴즈 저장소(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - 로그인 여부와 계정 세션(loginId·세션 티켓·epoch)은 설정 저장소(lib/learner-settings-store.ts)와 같이 써요:
//   /api/auth/me로 먼저 확인하고(로그아웃이면 /api/me/* 401 없이 끝나요), 로그인이면 GET /api/me/progress.
// - 로그인 전에는 브라우저 저장('ait:progress'·'ait:visits'·'ait:quiz')에 써요. localStorage가 막혀도 빈 진도로 동작해요.
// - 로그인 상태의 쓰기는 epoch와 세션 티켓을 붙여 보내요(lib/learner-store.ts createServerStore).
//   401·409(account_mismatch·epoch_mismatch)면 대기 중 쓰기는 버려지고, 여기서 진도를 다시 읽어요.
// 홈(이어서 하기·모듈 진도)·레슨 목차(완료 표시)·레슨 본문(seen·done·퀴즈)이 같은 저장소를 구독해요.

import { laterTime, earlierTime } from './learner-validate.ts';
import {
  browserStorage,
  createBrowserStore,
  type FetchLike,
  type KeyValueStorage,
  type Progress,
  type QuizResult,
  type WriteOutcome,
} from './learner-store.ts';
import { sharedSettingsStore, type SettingsStore } from './learner-settings-store.ts';

export type ProgressSnapshot = {
  status: 'idle' | 'loading' | 'ready';
  /** null: 아직 모름(또는 확인 실패 — 이때는 브라우저 저장을 써요) */
  loggedIn: boolean | null;
  progress: Progress;
};

export const INITIAL_PROGRESS: ProgressSnapshot = Object.freeze({ status: 'idle', loggedIn: null, progress: Object.freeze({}) as Progress });

export type WriteResult = 'server' | 'browser' | 'dropped' | 'failed';

export type ProgressStoreDeps = { settings?: SettingsStore; storage?: KeyValueStorage | null; fetch?: FetchLike };

const defaultFetch: FetchLike = (url, init) => fetch(url, init);
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

/** GET /api/me/progress 응답의 progress를 읽어요(모양이 틀린 항목은 빼요). */
export function parseProgressBody(body: unknown): Progress {
  const out: Progress = {};
  const p = isObj(body) && isObj(body.progress) ? body.progress : null;
  if (!p) return out;
  for (const [id, e] of Object.entries(p)) {
    if (!isObj(e)) continue;
    const seenAt = typeof e.seenAt === 'string' ? e.seenAt : null;
    const doneAt = typeof e.doneAt === 'string' ? e.doneAt : null;
    if (seenAt || doneAt) out[id] = { seenAt, doneAt };
  }
  return out;
}

/** 진도 GET 한 번(401이면 status 401, 연결 실패면 0). */
export async function fetchProgress(fetchImpl: FetchLike = defaultFetch): Promise<{ status: number; progress: Progress; epoch: number | null }> {
  try {
    const res = await fetchImpl('/api/me/progress', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    const epoch = isObj(body) && typeof body.progressEpoch === 'number' ? body.progressEpoch : null;
    return { status: res.status, progress: res.status === 200 ? parseProgressBody(body) : {}, epoch };
  } catch {
    return { status: 0, progress: {}, epoch: null };
  }
}

export function createProgressStore(deps: ProgressStoreDeps = {}) {
  const settings = deps.settings ?? sharedSettingsStore();
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  const fetchImpl = deps.fetch ?? defaultFetch;
  const browser = () => createBrowserStore(storage);
  const listeners = new Set<() => void>();
  let snap: ProgressSnapshot = { ...INITIAL_PROGRESS, progress: browser().readProgress() };
  let inflight: Promise<ProgressSnapshot> | null = null;
  let generation = 0;

  function set(next: ProgressSnapshot) {
    snap = next;
    for (const l of [...listeners]) l();
  }

  async function doLoad(gen: number, fresh: boolean): Promise<ProgressSnapshot> {
    const apply = (next: ProgressSnapshot) => {
      if (gen === generation) set(next);
      return snap;
    };
    if (snap.status !== 'ready') set({ ...snap, status: 'loading' });
    const s0 = settings.getSnapshot();
    const s = !fresh && s0.status === 'ready' ? s0 : await settings.load();
    const session = settings.server.session;
    if (s.loggedIn !== true || !session) {
      return apply({ status: 'ready', loggedIn: s.loggedIn === true ? null : s.loggedIn, progress: browser().readProgress() });
    }
    const r = await fetchProgress(fetchImpl);
    if (r.status === 401) return apply({ status: 'ready', loggedIn: false, progress: browser().readProgress() });
    if (r.status !== 200) return apply({ status: 'ready', loggedIn: true, progress: snap.loggedIn === true ? snap.progress : {} });
    // 그사이 초기화로 epoch가 바뀌었으면 세션의 epoch도 맞춰요(그전에 줄 선 진도·퀴즈 쓰기는 버려져요).
    if (r.epoch !== null && settings.server.session === session) session.progressEpoch = r.epoch;
    return apply({ status: 'ready', loggedIn: true, progress: r.progress });
  }

  function load(opts: { fresh?: boolean } = {}): Promise<ProgressSnapshot> {
    if (!inflight || opts.fresh) {
      if (opts.fresh) generation++;
      const gen = generation;
      const p: Promise<ProgressSnapshot> = doLoad(gen, !!opts.fresh)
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

  async function ready(): Promise<ProgressSnapshot> {
    return snap.status === 'ready' && !inflight ? snap : load();
  }

  /** 서버 쓰기 결과를 정리해요. 계정·epoch가 바뀌었으면(401·409) 진도를 새로 읽어요. */
  function settle(out: WriteOutcome): WriteResult {
    if (out.ok) return 'server';
    if (out.reason === 'account' || out.reason === 'epoch' || out.reason === 'dropped') {
      void load({ fresh: true });
      return 'dropped';
    }
    return 'failed';
  }

  function patch(lessonId: string, entry: { seenAt?: string | null; doneAt?: string | null }) {
    const cur = snap.progress[lessonId] ?? { seenAt: null, doneAt: null };
    const next = {
      seenAt: laterTime(cur.seenAt, entry.seenAt ?? null),
      doneAt: earlierTime(cur.doneAt, entry.doneAt ?? null),
    };
    set({ ...snap, progress: { ...snap.progress, [lessonId]: next } });
  }

  function serverEntry(out: WriteOutcome): { seenAt: string | null; doneAt: string | null } | null {
    if (!out.ok || !isObj(out.body.progress)) return null;
    const p = out.body.progress;
    return { seenAt: typeof p.seenAt === 'string' ? p.seenAt : null, doneAt: typeof p.doneAt === 'string' ? p.doneAt : null };
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot(): ProgressSnapshot {
      return snap;
    },
    getServerSnapshot(): ProgressSnapshot {
      return INITIAL_PROGRESS;
    },
    /** 진도를 읽어요. 이미 읽는 중이면 같이 기다려요. */
    load,
    /** 레슨을 봤어요(방문 visitId와 함께). */
    async markSeen(lessonId: string, visitId: string): Promise<WriteResult> {
      const s = await ready();
      if (s.loggedIn === true) {
        const out = await settings.server.markSeen(lessonId, visitId);
        const e = serverEntry(out);
        if (e) patch(lessonId, e);
        return settle(out);
      }
      browser().markSeen(lessonId, visitId);
      set({ ...snap, progress: browser().readProgress() });
      return 'browser';
    },
    /** 레슨을 끝냈어요. */
    async markDone(lessonId: string): Promise<WriteResult> {
      const s = await ready();
      if (s.loggedIn === true) {
        const out = await settings.server.markDone(lessonId);
        const e = serverEntry(out);
        if (e) patch(lessonId, e);
        return settle(out);
      }
      browser().markDone(lessonId);
      const progress = browser().readProgress();
      set({ ...snap, progress });
      // 저장이 막혔거나(접근 차단·용량 초과) 다시 읽은 기록에 끝낸 시각이 없으면 실패예요: '다 봤어요'를 다시 누를 수 있게 해요.
      return progress[lessonId]?.doneAt ? 'browser' : 'failed';
    },
    /** 퀴즈 결과를 저장해요(같은 clientId는 서버·브라우저 모두 한 번만 들어가요). */
    async addQuiz(result: QuizResult): Promise<WriteResult> {
      const s = await ready();
      if (s.loggedIn === true) return settle(await settings.server.addQuiz(result));
      return browser().addQuiz(result) ? 'browser' : 'failed';
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;

let shared: ProgressStore | null = null;

/** 브라우저에서 하나만 쓰는 진도 저장소 */
export function sharedProgressStore(): ProgressStore {
  if (!shared) shared = createProgressStore();
  return shared;
}
