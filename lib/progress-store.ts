// 레슨 진도·퀴즈 저장소(브라우저 전용 코드, 서버 전용 파일을 import하지 않아요).
// 홈 '이어서 하기'·모듈 진도, 레슨 왼쪽 목차 완료 표시, 레슨 seen/done 기록, 퀴즈 저장이 같은 저장소를 써요.
//
// 로그인 여부(auth):
// - GET /api/auth/me: 200 user:null → 'out', 200 user(객체) → 계정 확인으로, 그 밖(아래 '모름') → 'unknown'.
// - 계정 확인은 GET /api/me/profile(세션 티켓·epoch): 401 → 'out', 그 밖의 실패 → 'unknown'.
// - 'unknown'은 로그아웃으로 단정하지 않아요. 진도는 비워 두고('error'), 다음 load()(다음 화면 이동)에서 다시 확인해요.
//   'unknown'일 때 쓰기는 먼저 다시 확인하고, 그래도 모르면 아무 데도 쓰지 않고 'failed'예요.
// 진도 읽기: 'out'이면 브라우저('ait:progress'), 'in'이면 GET /api/me/progress. 읽기 실패(모름)는 빈 진도로
//   두지 않고 status 'error'(다음 load()에서 다시 읽음)예요.
// 세션 세대(generation): 로그인 사용자(로그아웃·다른 계정·다른 탭 로그인으로 바뀐 세션 포함)가 바뀌면 올려요.
//   요청을 시작할 때의 세대를 기억했다가 응답 때 다르면 화면에 반영하지 않아요(다른 사람 진도가 보이지 않게).
// 같은 사람 안의 읽기·쓰기 순서는 '나중 쓰기가 이김' 하나로 처리해요: 같은 epoch 안에서는 진도가 앞으로만 가므로
//   읽은 값과 쓴 값을 합쳐요(seenAt 늦은 값, doneAt 먼저 값). epoch가 바뀌면(초기화) 읽은 값으로 바꿔요.
// '모름'(연결 실패·5xx·시간 초과·본문이 끝나지 않음·JSON 아님·본문 모양 틀림)은 실패로 처리해요. 로그인 전·저장됨으로 치지 않아요.
//   서버 쓰기는 200이어도 본문이 맞을 때만 'saved'예요(seen·done: 같은 lessonId와 그 시각, 퀴즈: ok:true).
// 제한 시간: createProgressStore와 meProgressState의 모든 요청에 withFetchTimeout(기본 FETCH_TIMEOUT_MS)이 붙어요. 넘으면 연결 실패와 같게
//   다루고, 늦게 온 응답은 쓰지 않아요. 쓰기는 다시 보내도 서버에 중복되지 않아서 'failed' 뒤 다시 눌러도 돼요.
//   제한 시간은 요청 하나 기준이다. 동작 하나는 로그인 확인(모름이면 load()를 두 번까지 부름)과 앞에 줄 선 쓰기를
//   기다리느라 그 몇 배까지 걸릴 수 있다.

import { FETCH_TIMEOUT_MS, withFetchTimeout } from './learner-actions.ts';
import { mergeEntry, mergeProgress } from './learning-progress.ts';
import {
  browserStorage,
  clearLearnerBrowserData,
  createBrowserStore,
  createServerStore,
  isSameOwner,
  readSessionOwner,
  type FetchLike,
  type KeyValueStorage,
  type Progress,
  type QuizResult,
  type ServerStore,
  type SessionOwner,
  type WriteOutcome,
} from './learner-store.ts';

export type ProgressAuth = 'unknown' | 'out' | 'in';

export type ProgressSnapshot = {
  /** idle: 아직 안 읽음 · loading · ready: progress가 지금 사용자 값 · error: 읽기 실패(다시 시도 가능) */
  status: 'idle' | 'loading' | 'ready' | 'error';
  auth: ProgressAuth;
  progress: Progress;
  /** 학습 시작 시각(서버 profiles.started_at 또는 브라우저 'ait:started-at'). 홈 '새 소식' 기준. 모르면 null. */
  startedAt: string | null;
  /** 세션 세대 */
  generation: number;
};

export const INITIAL_PROGRESS: ProgressSnapshot = Object.freeze({
  status: 'idle',
  auth: 'unknown',
  progress: Object.freeze({}) as Progress,
  startedAt: null,
  generation: 0,
});

/** 기록 결과: 저장함 / 저장 못 함(다시 시도 가능) / 계정·세대가 바뀌어 버림(다시 읽음) */
export type RecordResult = 'saved' | 'failed' | 'dropped';

/**
 * 진도 처음부터 다시의 결과: 지움 / 로그인이 풀림(401) / 계정이 바뀜(409 account_mismatch) / 실패(연결·5xx·시간 초과·새 epoch를 확인하지 못함 — 다시 시도 가능).
 * 'cancelled'는 확인 대화상자에서 취소(아무 요청도 보내지 않음).
 */
export type ResetResult = 'reset' | 'cancelled' | 'logged-out' | 'account-changed' | 'failed';

/**
 * 레슨 방문 판정값: 이 방문(visitId) 직전의 방문 시각과, 이 방문 전에 끝낸 레슨인지.
 * 서버(progress POST의 previousSeenAt)·브라우저(markSeen의 previousSeenAt) 모두 방문 id별 첫 값을 돌려줘요.
 */
export type VisitBaseline = { previousSeenAt: string | null; doneBefore: boolean };
export type SeenVisitResult = { result: RecordResult; visit: VisitBaseline | null };

export type ProgressStoreDeps = {
  storage?: KeyValueStorage | null;
  fetch?: FetchLike;
  server?: ServerStore;
  now?: () => string;
  /** 요청 하나를 기다리는 가장 긴 시간(ms). 테스트에서 짧게 넣어요. */
  timeoutMs?: number;
};

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const defaultFetch: FetchLike = (url, init) => fetch(url, init);

/** GET /api/auth/me: true(로그인)·false(로그인 전)·null(모름 — 연결 실패·5xx·시간 초과·본문 모양 틀림). lib/learner-settings-store.ts와 같은 규칙. */
async function authUser(fetchImpl: FetchLike): Promise<boolean | null> {
  try {
    const res = await fetchImpl('/api/auth/me', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (res.status !== 200) return null;
    const body: unknown = await res.json();
    if (!isObj(body) || !('user' in body)) return null;
    if (body.user === null) return false;
    return isObj(body.user) ? true : null;
  } catch {
    return null;
  }
}

type ProgressRead =
  | { kind: 'ok'; progress: Progress; epoch: number; startedAt: string | null }
  | { kind: 'logged-out' }
  | { kind: 'error' };

function cleanTime(x: unknown): string | null {
  return typeof x === 'string' && Number.isFinite(Date.parse(x)) ? x : null;
}

function cleanServerProgress(x: unknown): Progress {
  const out: Progress = {};
  if (!isObj(x)) return out;
  for (const [id, e] of Object.entries(x)) {
    if (!isObj(e)) continue;
    const seenAt = cleanTime(e.seenAt);
    const doneAt = cleanTime(e.doneAt);
    if (seenAt || doneAt) out[id] = { seenAt, doneAt };
  }
  return out;
}

/** 서버의 진도 epoch: 0 이상의 정수 */
const isEpoch = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;

/** GET /api/me/progress (내 정보 진도 칸도 이 함수를 써요). 200이어도 progress·progressEpoch 모양이 틀리면 error예요. */
export async function fetchServerProgress(fetchImpl: FetchLike = defaultFetch): Promise<ProgressRead> {
  try {
    const res = await fetchImpl('/api/me/progress', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (res.status === 401) return { kind: 'logged-out' };
    if (res.status !== 200) return { kind: 'error' };
    const body: unknown = await res.json();
    if (!isObj(body) || !isObj(body.progress) || !isEpoch(body.progressEpoch)) return { kind: 'error' };
    return {
      kind: 'ok',
      progress: cleanServerProgress(body.progress),
      epoch: body.progressEpoch,
      startedAt: cleanTime(body.startedAt),
    };
  } catch {
    return { kind: 'error' };
  }
}

/** 저장된 진도 한 줄(화면 값에 반영할 것) */
type SavedEntry = { lessonId: string; entry: { seenAt: string | null; doneAt: string | null }; startedAt?: string | null };

/** seen·done 쓰기의 200 본문 확인: 보낸 레슨이고 이번에 쓴 시각(key)이 있을 때만 저장된 것으로 봐요. */
function savedEntry(body: Obj, lessonId: string, key: 'seenAt' | 'doneAt'): SavedEntry | 'failed' {
  if (body.lessonId !== lessonId || !isObj(body.progress)) return 'failed';
  const entry = { seenAt: cleanTime(body.progress.seenAt), doneAt: cleanTime(body.progress.doneAt) };
  if (!entry[key]) return 'failed';
  return { lessonId, entry, startedAt: cleanTime(body.startedAt) };
}

/**
 * 내 정보 진도 칸이 쓰는 상태: 200 → ready, 401 → logged-out, 그 밖(연결·5xx·시간 초과·본문 모양 틀림) → error(다시 불러오기 가능).
 * ready에는 이 진도의 주인(owner: loginId·sessionTicket)이 붙어요 — '진도 처음부터 다시'는 확인하는 순간 세션을
 * 새로 읽지 않고 이 owner의 티켓으로 보내요(다른 탭에서 계정이 바뀌었으면 서버가 409 account_mismatch로 막아요).
 * 진도 GET 앞뒤로 profile GET을 불러 두 주인이 같을 때만 ready예요(읽는 사이 계정이 바뀌면 error → 다시 불러오기).
 * 세 요청 모두 제한 시간(timeoutMs, 요청 하나 기준)이 붙은 같은 fetch를 써요.
 */
export async function meProgressState(
  fetchImpl: FetchLike = defaultFetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<{ status: 'ready'; progress: Progress; owner: SessionOwner } | { status: 'error' } | { status: 'logged-out' }> {
  const timed = withFetchTimeout(fetchImpl, timeoutMs);
  const before = await readSessionOwner(timed);
  if (before.kind !== 'ok') return { status: before.kind };
  const r = await fetchServerProgress(timed);
  if (r.kind !== 'ok') return { status: r.kind === 'logged-out' ? 'logged-out' : 'error' };
  const after = await readSessionOwner(timed);
  if (after.kind !== 'ok') return { status: after.kind };
  if (!isSameOwner(before.owner, after.owner)) return { status: 'error' };
  return { status: 'ready', progress: r.progress, owner: before.owner };
}

export function createProgressStore(deps: ProgressStoreDeps = {}) {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  // authUser·진도 GET·서버 저장소가 모두 이 감싼 fetch를 써요(deps.server를 직접 넘기면 그 server의 fetch는 그대로).
  const fetchImpl = withFetchTimeout(deps.fetch ?? defaultFetch, deps.timeoutMs ?? FETCH_TIMEOUT_MS);
  const server = deps.server ?? createServerStore({ fetch: fetchImpl });
  const now = deps.now ?? (() => new Date().toISOString());
  const browser = () => createBrowserStore(storage);
  const listeners = new Set<() => void>();

  let snap: ProgressSnapshot = INITIAL_PROGRESS;
  let generation = 0;
  /** 지금 화면에 보이는 진도의 주인: 'out' 또는 'in:<loginId>:<ticket>'(모르면 null) */
  let identity: string | null = null;
  /** 지금 진도의 epoch(서버) */
  let epoch: number | null = null;
  let inflight: Promise<ProgressSnapshot> | null = null;

  function set(next: Omit<ProgressSnapshot, 'generation'>) {
    snap = { ...next, generation };
    for (const l of [...listeners]) l();
  }

  /** 사용자가 바뀌면 세대를 올리고 진도를 비워요(앞 사용자 진도가 남아 보이지 않게). */
  function switchIdentity(next: string, auth: ProgressAuth) {
    if (identity === next) return;
    generation++;
    identity = next;
    epoch = null;
    set({ status: 'loading', auth, progress: {}, startedAt: null });
  }

  /** 사용자를 모르게 됨: 세대를 올리고 진도를 비워요(다음 load가 다시 확인). */
  function forget() {
    generation++;
    identity = null;
    epoch = null;
    inflight = null;
    set({ status: 'error', auth: 'unknown', progress: {}, startedAt: null });
  }

  async function doLoad(): Promise<ProgressSnapshot> {
    const startGen = generation;
    if (snap.status !== 'ready') set({ ...snap, status: 'loading' });
    const user = await authUser(fetchImpl);
    if (generation !== startGen) return snap;
    if (user === null) {
      forget();
      return snap;
    }
    if (user === false) return loadBrowser();

    const s = await server.load();
    if (generation !== startGen) return snap;
    if (!s) {
      if (server.lastLoadStatus === 401) return loadBrowser();
      forget();
      return snap;
    }
    switchIdentity(`in:${s.loginId}:${s.sessionTicket}`, 'in');
    const gen = generation;
    const r = await fetchServerProgress(fetchImpl);
    if (gen !== generation) return snap; // 그사이 사용자가 바뀌었으면 이 응답은 버려요
    if (r.kind === 'logged-out') {
      // 세션이 끝났어요. 다음 load에서 처음부터 다시 확인해요.
      forget();
      return snap;
    }
    if (r.kind === 'error') {
      set({ status: 'error', auth: 'in', progress: snap.progress, startedAt: snap.startedAt });
      return snap;
    }
    const sameEpoch = r.epoch === epoch;
    epoch = r.epoch;
    set({
      status: 'ready',
      auth: 'in',
      progress: sameEpoch ? mergeProgress(snap.progress, r.progress) : r.progress,
      startedAt: r.startedAt ?? (sameEpoch ? snap.startedAt : null),
    });
    return snap;
  }

  function loadBrowser(): ProgressSnapshot {
    switchIdentity('out', 'out');
    const b = browser();
    set({ status: 'ready', auth: 'out', progress: b.readProgress(), startedAt: b.readStartedAt() });
    return snap;
  }

  /** 진도를 다시 읽어요. 이미 읽는 중이면 그 결과를 같이 기다려요(화면 여러 곳이 불러도 요청은 한 번). */
  function load(): Promise<ProgressSnapshot> {
    if (!inflight) {
      const p: Promise<ProgressSnapshot> = doLoad()
        .catch(() => {
          forget();
          return snap;
        })
        .finally(() => {
          if (inflight === p) inflight = null;
        });
      inflight = p;
    }
    return inflight;
  }

  /** 쓰기 전에 로그인 여부를 알아요(이미 알면 다시 읽는 중이어도 기다리지 않고, 모르면 한 번 다시 확인). */
  async function knownAuth(): Promise<ProgressAuth> {
    if (snap.auth === 'unknown' || snap.status === 'idle' || snap.status === 'loading') await load();
    if (snap.auth === 'unknown') await load();
    return snap.auth;
  }

  function applyEntry(gen: number, lessonId: string, entry: { seenAt: string | null; doneAt: string | null }, startedAt?: string | null) {
    if (gen !== generation) return;
    const progress = { ...snap.progress, [lessonId]: mergeEntry(snap.progress[lessonId], entry) };
    set({ ...snap, progress, startedAt: snap.startedAt ?? startedAt ?? null });
  }

  /** 서버 쓰기 실패 처리: 401·409(account·epoch)·버려짐이면 대기 쓰기는 이미 버려졌고, 세대를 정리한 뒤 다시 읽어요. */
  function afterServerWrite(gen: number, r: Extract<WriteOutcome, { ok: false }>): RecordResult {
    if (r.reason === 'account') {
      // ServerStore가 대기 쓰기를 버리고 profile을 다시 읽었어요. 사용자가 바뀌었을 수 있으니 세대를 올려 다시 읽어요.
      if (gen === generation) forget();
      void load();
      return 'dropped';
    }
    if (r.reason === 'epoch' || r.reason === 'dropped') {
      inflight = null;
      void load();
      return 'dropped';
    }
    return 'failed';
  }

  async function record(
    onBrowser: () => SavedEntry | 'failed' | 'saved',
    onServer: () => Promise<WriteOutcome>,
    /** 서버 쓰기 200의 본문이 정말 저장됐다는 모양인지 */
    checkBody: (body: Obj) => SavedEntry | 'failed' | 'saved',
  ): Promise<RecordResult> {
    const auth = await knownAuth();
    const gen = generation;
    if (auth === 'unknown') return 'failed';
    if (auth === 'out') {
      let r: ReturnType<typeof onBrowser>;
      try {
        r = onBrowser();
      } catch {
        return 'failed';
      }
      if (r === 'failed' || r === 'saved') return r;
      applyEntry(gen, r.lessonId, r.entry, r.startedAt);
      return 'saved';
    }
    let w: WriteOutcome;
    try {
      w = await onServer();
    } catch {
      return 'failed';
    }
    if (!w.ok) return afterServerWrite(gen, w);
    const saved = checkBody(w.body);
    if (saved === 'failed' || saved === 'saved') return saved;
    applyEntry(gen, saved.lessonId, saved.entry, saved.startedAt);
    return 'saved';
  }

  /**
   * 레슨을 봤어요 + 이 방문의 판정값(내용 변경 표시 기준). 저장하지 못했으면 visit은 null이에요.
   * 같은 visitId로 다시 불러도(재시도·응답 유실) 저장소가 첫 판정값을 돌려줘요.
   */
  async function markSeenVisit(lessonId: string, visitId: string): Promise<SeenVisitResult> {
    let visit: VisitBaseline | null = null;
    const result = await record(
      () => {
        const at = now();
        const before = browser().readProgress()[lessonId];
        const out = browser().markSeen(lessonId, visitId, at);
        // 브라우저 저장이 막혔거나 실패했으면 다시 읽어도 값이 없어요.
        const saved = browser().readProgress()[lessonId];
        if (!saved?.seenAt || Date.parse(saved.seenAt) < Date.parse(at)) return 'failed';
        visit = { previousSeenAt: out.previousSeenAt, doneBefore: !!before?.doneAt };
        return { lessonId, entry: saved, startedAt: browser().readStartedAt() };
      },
      async () => {
        const w = await server.markSeen(lessonId, visitId);
        if (w.ok && isObj(w.body.progress)) {
          visit = { previousSeenAt: cleanTime(w.body.previousSeenAt), doneBefore: !!cleanTime(w.body.progress.doneAt) };
        }
        return w;
      },
      (body) => savedEntry(body, lessonId, 'seenAt'),
    );
    return { result, visit: result === 'saved' ? visit : null };
  }

  /**
   * 진도 처음부터 다시(로그인 상태에서만). owner는 화면에 보인 진도의 주인(meProgressState의 owner)이에요.
   * ServerStore가 대기 중 쓰기를 먼저 버리고 owner의 티켓으로 POST /api/me/progress/reset을 보내요.
   * 200이고 본문의 새 progressEpoch(0 이상의 정수)를 확인하면 clearLearnerBrowserData()로 브라우저의
   * 진도·퀴즈·startedAt·방문·import-pending을 지우고 새 epoch로 다시 읽어요.
   * 실패(시간 초과·새 epoch를 확인하지 못함 포함)하면 브라우저 기록과 화면 값은 그대로 둬요.
   * 시간 초과면 서버에서는 이미 지워졌을 수 있지만 다시 눌러도 안전해요(다시 지우고 새 epoch를 받음).
   * 알려진 한계: lib/learner-store.ts는 본문 progressEpoch가 number이면 메모리 세션 epoch를 먼저 바꾸므로, 이상한 숫자(-1·1.5)로
   *   'failed'가 된 뒤 다음 load() 전까지의 쓰기는 서버에서 400이 될 수 있고, load()가 세션을 새로 읽어 풀어 줘요.
   */
  async function resetProgress(owner: SessionOwner): Promise<ResetResult> {
    let r: WriteOutcome;
    try {
      r = await server.resetProgress(owner);
    } catch {
      return 'failed';
    }
    if (!r.ok) {
      if (r.reason === 'account') {
        forget();
        void load();
        return r.status === 401 ? 'logged-out' : 'account-changed';
      }
      return 'failed';
    }
    if (!isEpoch(r.body.progressEpoch)) return 'failed'; // 200이어도 새 epoch를 모르면 지워졌다고 보지 않아요
    clearLearnerBrowserData(storage);
    generation++; // 초기화 전에 시작한 요청의 응답은 화면에 반영하지 않아요
    epoch = null;
    inflight = null;
    set({ status: 'loading', auth: snap.auth, progress: {}, startedAt: null });
    void load();
    return 'reset';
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
    load,
    resetProgress,
    /** 레슨을 봤어요(방문 id와 함께, 레슨당 방문마다 한 번). */
    markSeen(lessonId: string, visitId: string): Promise<RecordResult> {
      return markSeenVisit(lessonId, visitId).then((r) => r.result);
    },
    markSeenVisit,
    /** 레슨을 끝까지 봤어요('다 봤어요' 버튼 또는 입력 뒤 끝 표시). */
    markDone(lessonId: string): Promise<RecordResult> {
      return record(
        () => {
          browser().markDone(lessonId, now());
          const saved = browser().readProgress()[lessonId];
          if (!saved?.doneAt) return 'failed';
          return { lessonId, entry: saved };
        },
        () => server.markDone(lessonId),
        (body) => savedEntry(body, lessonId, 'doneAt'),
      );
    },
    /** 퀴즈 결과(같은 clientId는 한 번만 — 재시도해도 같은 id로 보내요). */
    addQuiz(result: QuizResult): Promise<RecordResult> {
      return record(
        () => {
          if (!browser().addQuiz(result)) return 'failed';
          return browser().readQuiz().some((q) => q.clientId === result.clientId) ? 'saved' : 'failed';
        },
        () => server.addQuiz(result),
        // 같은 clientId 재시도면 added가 false예요. 저장된 것은 맞으니 ok만 봐요.
        (body) => (body.ok === true ? 'saved' : 'failed'),
      );
    },
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;

let shared: ProgressStore | null = null;

/** 브라우저에서 하나만 쓰는 저장소(홈·목차·레슨이 같이 구독). */
export function sharedProgressStore(): ProgressStore {
  if (!shared) shared = createProgressStore();
  return shared;
}
