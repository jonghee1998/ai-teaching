// 레슨 진도·퀴즈 저장소(브라우저 전용, 서버 전용 파일을 import하지 않아요).
// - 로그인 여부와 계정 세션(loginId·세션 티켓·epoch)은 설정 저장소(lib/learner-settings-store.ts)와 같이 써요:
//   /api/auth/me로 먼저 확인하고(로그아웃이면 /api/me/* 401 없이 끝나요), 로그인이면 GET /api/me/progress.
// - 로그인 전에는 브라우저 저장('ait:progress'·'ait:visits'·'ait:quiz')에 써요. localStorage가 막혀도 빈 진도로 동작해요.
// - 로그인 상태의 쓰기는 epoch와 세션 티켓을 붙여 보내요(lib/learner-store.ts createServerStore).
//   401·409(account_mismatch·epoch_mismatch)면 대기 중 쓰기는 버려지고, 여기서 진도를 다시 읽어요.
// - 일시 실패(연결·5xx)는 '로그아웃'도 '빈 진도'도 아니에요:
//   인증 확인이 실패하면 loggedIn: null(모름), 진도 GET이 실패하면 readFailed: true로 두고(빈 진도를 확정하지 않음)
//   다음 화면 이동 때(useLearnerProgress가 마운트마다 refresh) 다시 읽어요. 나중에 로그인이 확인되면 그 뒤 쓰기는 계정으로 가요.
// - 성공한 진도도 화면 이동마다 다시 읽어요(보여 주던 값은 그대로 두고 뒤에서 확인). 로그인 뒤 이관이 늦게 끝나
//   이관 완료 신호(resumeImportAndRefresh)를 놓쳐도 다음 화면에서 계정 진도가 맞춰져요.
// - 읽는 도중 설정 저장소가 로그아웃·미확인·다른 계정(세션 티켓)을 보면 그 읽기는 버리고 새 기준으로 다시 읽어요.
//   늦게 온 이전 계정의 200이 화면·로그인 여부·세션 epoch를 바꾸지 않아요.
// - 브라우저 저장이 실패하면(접근 차단·용량 초과) 'failed'를 돌려줘서 '다 봤어요'를 다시 누를 수 있어요.
// 홈(이어서 하기·모듈 진도)·레슨 목차(완료 표시)·레슨 본문(seen·done·퀴즈)이 같은 저장소를 구독해요.

import { laterTime, earlierTime } from './learner-validate.ts';
import {
  browserStorage,
  createBrowserStore,
  readImportPending,
  resumePendingImport,
  type FetchLike,
  type ImportStatus,
  type KeyValueStorage,
  type Progress,
  type QuizResult,
  type WriteOutcome,
} from './learner-store.ts';
import { sharedSettingsStore, type SettingsStore } from './learner-settings-store.ts';

export type ProgressSnapshot = {
  status: 'idle' | 'loading' | 'ready';
  /** null: 아직 모름(또는 확인 실패 — 화면에는 브라우저 기록을 보여 주지만, 쓰기 전에는 인증을 다시 확인해요) */
  loggedIn: boolean | null;
  progress: Progress;
  /** true: 로그인 상태인데 진도 GET이 일시 실패했어요(progress는 확정값이 아니에요 — 다시 읽어야 해요). */
  readFailed: boolean;
};

export const INITIAL_PROGRESS: ProgressSnapshot = Object.freeze({
  status: 'idle',
  loggedIn: null,
  progress: Object.freeze({}) as Progress,
  readFailed: false,
});

/** 다시 읽어야 하는 상태인지: 로그인 여부를 모르거나(일시 실패) 계정 진도를 못 읽었을 때. */
export function needsRetry(s: ProgressSnapshot): boolean {
  return s.status === 'ready' && (s.loggedIn === null || s.readFailed);
}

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

/** 내 정보 진도 칸의 상태(components/MeProgress.tsx). */
export type MeProgressState = { status: 'loading' | 'ready' | 'failed'; progress: Progress };

const NO_PROGRESS: Progress = Object.freeze({}) as Progress;

/**
 * 공유 진도 저장소의 스냅숏을 내 정보 진도 칸 상태로 바꿔요(홈·목차와 같은 저장소를 구독해요).
 * 계정 진도를 확정해 읽었을 때만 'ready'예요. 로그인 여부를 모르거나(일시 실패)·진도 GET이 실패했거나·
 * 로그아웃이면 'failed'(다시 불러오기) — 브라우저 기록을 계정 진도 대신 보여 주지 않아요.
 */
export function meProgressState(s: ProgressSnapshot): MeProgressState {
  if (s.status !== 'ready') return { status: 'loading', progress: NO_PROGRESS };
  if (s.loggedIn === true && !s.readFailed) return { status: 'ready', progress: s.progress };
  return { status: 'failed', progress: NO_PROGRESS };
}

export function createProgressStore(deps: ProgressStoreDeps = {}) {
  const settings = deps.settings ?? sharedSettingsStore();
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  const fetchImpl = deps.fetch ?? defaultFetch;
  const browser = () => createBrowserStore(storage);
  const listeners = new Set<() => void>();
  let snap: ProgressSnapshot = { ...INITIAL_PROGRESS, progress: browser().readProgress() };
  let inflight: Promise<ProgressSnapshot> | null = null;
  // 읽기를 시작할 때마다 올려요. 끝난 읽기의 번호가 지금 번호와 다르면 그 결과는 버려요.
  let generation = 0;
  // 지금(가장 최근에 시작한) 읽기의 기준이 된 설정 저장소의 인증 판정(로그인 여부·계정 loginId+세션 티켓)과 그 읽기 번호.
  // 설정 저장소가 세션을 다시 읽어 이 값과 달라지면(로그아웃·미확인·다른 계정·첫 확인 실패 뒤 로그인 확인) 진도를 다시 맞춰요.
  type Basis = { loggedIn: boolean | null; account: string | null };
  let basis: Basis | null = null;
  let basisGen = -1;
  const accountOf = () => {
    const s = settings.server.session;
    return s ? `${s.loginId}\n${s.sessionTicket}` : null;
  };
  const basisOf = (loggedIn: boolean | null): Basis => ({ loggedIn, account: loggedIn === true ? accountOf() : null });
  const sameBasis = (a: Basis, b: Basis) => a.loggedIn === b.loggedIn && a.account === b.account;
  /** 설정 저장소의 지금 인증 판정(아직 한 번도 못 읽었으면 null). */
  const currentBasis = (): Basis | null => {
    const s = settings.getSnapshot();
    return s.status === 'ready' ? basisOf(s.loggedIn) : null;
  };
  // 읽는 도중 성공한 계정 쓰기(seen·done) 기록. 진도 GET이 POST 커밋 전 값을 읽고 POST 성공보다 늦게 도착하면,
  // 그 GET 결과가 이미 반영한 쓰기를 덮지 않게 같은 계정·같은 epoch의 쓰기만 다시 합쳐요.
  let writeSeq = 0;
  let recentWrites: Array<{ seq: number; account: string; epoch: number; lessonId: string; seenAt: string | null; doneAt: string | null }> = [];

  function set(next: ProgressSnapshot) {
    snap = next;
    for (const l of [...listeners]) l();
  }

  /** 설정 저장소의 인증 판정이 진도를 읽을 때와 달라졌는지 */
  function stale(): boolean {
    const now = currentBasis();
    return !!now && !!basis && !sameBasis(now, basis);
  }

  // 설정이 바뀌면(헤더·시트가 세션을 다시 읽음) 홈·목차·내 정보의 진도도 같은 계정 기준으로 맞춰요.
  // 읽는 중이어도(그 읽기가 이미 기준을 정했으면) 기준이 달라졌을 때 그 읽기를 버리고 새로 읽어요 —
  // 늦게 온 이전 계정의 응답이 화면에 다시 올라오지 않게. 아직 인증 확인 중인 읽기는 최신 판정을 그대로 써요.
  settings.subscribe(() => {
    if (inflight ? basisGen === generation && stale() : snap.status === 'ready' && stale()) void load({ restart: true });
  });

  async function doLoad(gen: number, fresh: boolean): Promise<ProgressSnapshot> {
    const apply = (next: ProgressSnapshot) => {
      if (gen === generation) set(next);
      return snap;
    };
    if (snap.status !== 'ready') set({ ...snap, status: 'loading' });
    const s0 = settings.getSnapshot();
    const s = !fresh && s0.status === 'ready' ? s0 : await settings.load();
    const session = settings.server.session;
    const prevBasis = basis;
    const readBasis = basisOf(s.loggedIn);
    if (gen === generation) {
      basis = readBasis;
      basisGen = gen;
    }
    if (s.loggedIn !== true || !session) {
      // 모름(null)이면 화면에는 브라우저 기록을 보여 주되 확정하지 않아요(needsRetry → 다음 화면에서 다시 확인).
      return apply({
        status: 'ready',
        loggedIn: s.loggedIn === true ? null : s.loggedIn,
        progress: browser().readProgress(),
        readFailed: false,
      });
    }
    // GET을 보내기 직전의 쓰기 번호·계정: 이 뒤에 성공한 쓰기는 GET 응답에 빠졌을 수 있어요.
    const sinceSeq = writeSeq;
    const readAccount = accountOf();
    const r = await fetchProgress(fetchImpl);
    // 그사이 더 새 읽기가 시작됐으면(설정이 바뀜·무효화) 이 응답은 화면에도 로그인 여부에도 세션 epoch에도 반영하지 않고,
    // 그 새 읽기 결과를 같이 기다려요.
    if (gen !== generation) return inflight ?? snap;
    // 반영 직전에 인증 기준을 다시 봐요: 설정 저장소가 그사이 로그아웃·미확인·다른 계정을 봤으면 이 응답은 버리고 새로 읽어요.
    const now = currentBasis();
    if (now && !sameBasis(now, readBasis)) return load({ restart: true });
    if (r.status === 401) return apply({ status: 'ready', loggedIn: false, progress: browser().readProgress(), readFailed: false });
    if (r.status !== 200) {
      // 일시 실패: 같은 계정으로 이미 읽은 진도가 있으면 그대로 두고, 없으면 빈 값이지만 readFailed로 표시해요(확정 아님).
      const same = snap.loggedIn === true && prevBasis?.account === accountOf();
      return apply({ status: 'ready', loggedIn: true, progress: same ? snap.progress : {}, readFailed: true });
    }
    // 그사이 초기화로 epoch가 바뀌었으면 세션의 epoch도 맞춰요(그전에 줄 선 진도·퀴즈 쓰기는 버려져요).
    if (r.epoch !== null && settings.server.session === session) session.progressEpoch = r.epoch;
    const progress = mergeWritesSince(r.progress, sinceSeq, readAccount, r.epoch ?? session.progressEpoch);
    return apply({ status: 'ready', loggedIn: true, progress, readFailed: false });
  }

  /**
   * GET 응답(base)에 GET을 보낸 뒤 성공한 쓰기만 합쳐요(seenAt은 늦은 값, doneAt은 이른 값).
   * 계정이 바뀌었거나(account) 초기화로 epoch가 달라진 쓰기는 합치지 않아요 — 지워진 기록을 되살리지 않게.
   */
  function mergeWritesSince(base: Progress, sinceSeq: number, account: string | null, epoch: number): Progress {
    const now = accountOf();
    const out: Progress = { ...base };
    if (account && account === now) {
      for (const w of recentWrites) {
        if (w.seq <= sinceSeq || w.account !== account || w.epoch !== epoch) continue;
        const cur = out[w.lessonId] ?? { seenAt: null, doneAt: null };
        out[w.lessonId] = { seenAt: laterTime(cur.seenAt, w.seenAt), doneAt: earlierTime(cur.doneAt, w.doneAt) };
      }
    }
    // 이 읽기보다 먼저 성공한 쓰기는 앞으로의 GET에 들어 있어요(계속 들고 있을 필요가 없어요).
    recentWrites = recentWrites.filter((w) => w.seq > sinceSeq);
    return out;
  }

  /** 계정 쓰기가 성공했어요: 화면에 반영하고, 읽는 중이면 그 읽기 결과에 다시 합치도록 기록해요. */
  function recordServerWrite(lessonId: string, entry: { seenAt: string | null; doneAt: string | null }, account: string | null, epoch: number | null) {
    if (inflight && account && epoch !== null) {
      recentWrites.push({ seq: ++writeSeq, account, epoch, lessonId, ...entry });
    }
    patch(lessonId, entry);
  }

  /**
   * fresh: 인증부터 다시 확인해요(설정 저장소 load). restart: 지금 설정 저장소의 판정으로 다시 읽어요.
   * 둘 다 그전에 시작한 읽기 결과는 버려요.
   */
  function load(opts: { fresh?: boolean; restart?: boolean } = {}): Promise<ProgressSnapshot> {
    const restart = !!(opts.fresh || opts.restart);
    if (!inflight || restart) {
      const gen = ++generation;
      const p: Promise<ProgressSnapshot> = doLoad(gen, !!opts.fresh)
        .catch(() => {
          if (gen === generation) set({ status: 'ready', loggedIn: null, progress: browser().readProgress(), readFailed: false });
          return snap;
        })
        .finally(() => {
          if (inflight === p) inflight = null;
        });
      inflight = p;
    }
    return inflight;
  }

  /**
   * 쓰기 전에 진도 기준을 설정 저장소의 최신 인증 판정과 맞춰요.
   * - 읽는 중이거나 아직 안 읽었으면 그 결과를 기다려요.
   * - 설정이 그사이 세션을 다시 읽어 판정이 달라졌으면 그 판정으로 다시 읽어요(계정이면 계정 진도).
   * - 인증이 미확인(null)이면 인증 확인부터 한 번 더 해요.
   * 돌려준 loggedIn이 true면 계정, false면 브라우저, null이면(여전히 미확인) 어디에도 쓰지 않아요.
   */
  async function ready(): Promise<ProgressSnapshot> {
    if (inflight) await inflight;
    if (snap.status !== 'ready') await load();
    if (stale()) await load({ restart: true });
    if (snap.loggedIn === null) await load({ fresh: true });
    return snap;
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
    /**
     * 화면이 마운트될 때(화면 이동마다) 불러요. 지난번이 일시 실패(needsRetry)면 인증부터 다시 확인하고,
     * 확정된 진도도 다시 읽어요(보여 주던 값은 그대로 두고 뒤에서 확인 — 이관 완료 신호를 놓쳐도 화면 이동으로 맞춰져요).
     * 이미 읽는 중이면 그 결과를 같이 기다려요(여러 컴포넌트가 불러도 요청은 한 번).
     */
    refresh(): Promise<ProgressSnapshot> {
      if (inflight) return inflight;
      if (needsRetry(snap)) return load({ fresh: true });
      return load();
    },
    /**
     * 확정된 진도라도 버리고 인증부터 다시 읽어요(그전에 시작한 읽기 결과는 버려요).
     * 로그인 뒤 남은 이관이 이 페이지에서 끝났을 때 불러요(resumeImportAndRefresh) — 이관 전에 읽은 계정 진도를 계속 쓰지 않게.
     */
    invalidate(): Promise<ProgressSnapshot> {
      return load({ fresh: true });
    },
    /** 레슨을 봤어요(방문 visitId와 함께). */
    async markSeen(lessonId: string, visitId: string): Promise<WriteResult> {
      const s = await ready();
      if (s.loggedIn === true) {
        // 줄 설 때의 계정·epoch(쓰기가 실제로 붙여 보내는 값)를 같이 기록해요.
        const account = accountOf();
        const epoch = settings.server.session?.progressEpoch ?? null;
        const out = await settings.server.markSeen(lessonId, visitId);
        const e = serverEntry(out);
        if (e) recordServerWrite(lessonId, e, account, epoch);
        return settle(out);
      }
      // 로그인 여부를 끝내 확인하지 못했으면 어디에도 쓰지 않아요(계정 기록이 브라우저로 새지 않게).
      if (s.loggedIn !== false) return 'failed';
      const o = browser().markSeen(lessonId, visitId);
      set({ ...snap, progress: browser().readProgress() });
      // 브라우저 저장이 막혔으면 실패예요(저장된 척하지 않아요).
      return o.saved ? 'browser' : 'failed';
    },
    /** 레슨을 끝냈어요. */
    async markDone(lessonId: string): Promise<WriteResult> {
      const s = await ready();
      if (s.loggedIn === true) {
        // 줄 설 때의 계정·epoch(쓰기가 실제로 붙여 보내는 값)를 같이 기록해요.
        const account = accountOf();
        const epoch = settings.server.session?.progressEpoch ?? null;
        const out = await settings.server.markDone(lessonId);
        const e = serverEntry(out);
        if (e) recordServerWrite(lessonId, e, account, epoch);
        return settle(out);
      }
      if (s.loggedIn !== false) return 'failed';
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
      if (s.loggedIn !== false) return 'failed';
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

export type ResumeRefreshDeps = {
  storage?: KeyValueStorage | null;
  /** 남은 이관 재시도(기본: resumePendingImport) */
  resume?: () => Promise<ImportStatus>;
  /** 이관이 끝난 뒤 다시 읽을 진도 저장소(기본: sharedProgressStore()) */
  progress?: Pick<ProgressStore, 'invalidate'>;
};

/**
 * 페이지를 열 때(components/ImportResume.tsx) 남은 이관을 다시 보내고, 끝나면 결과와 상관없이 진도를 다시 읽어요.
 * 로그인 뒤 이관이 3초 대기(finishAuth)를 넘기면 도착 화면(홈·목차·내 정보)이 이관 전 계정 진도를 먼저 읽을 수 있어서예요.
 * 'done'·'epoch-reset'만이 아니라 다른 탭이 마지막 묶음을 먼저 보내 'owner-changed'로 끝나거나 일부 묶음만 옮기고
 * 'retry-later'로 끝나도 서버 진도가 바뀌었을 수 있어요. 그래도 놓치면 다음 화면 이동의 refresh가 다시 읽어요.
 * 대기 스냅샷이 없으면 아무 요청도 보내지 않고 진도도 다시 읽지 않아요.
 */
export async function resumeImportAndRefresh(deps: ResumeRefreshDeps = {}): Promise<ImportStatus> {
  const storage = deps.storage === undefined ? browserStorage() : deps.storage;
  if (!readImportPending(storage)) return 'done';
  const progress = deps.progress ?? sharedProgressStore();
  let status: ImportStatus;
  try {
    status = await (deps.resume ?? (() => resumePendingImport({ storage })))();
  } catch {
    status = 'retry-later';
  }
  await progress.invalidate();
  return status;
}
