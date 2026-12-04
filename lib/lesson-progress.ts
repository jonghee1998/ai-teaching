// 레슨 진도·퀴즈 화면 판단(순수 TypeScript — DOM·저장소·JSX 없음). npm test가 직접 불러 검사해요.
// - 이어서 하기 대상 고르기(continueTarget), 모듈별 진도(moduleProgress)
// - 레슨을 봤다(seen)·끝냈다(done) 판정(visitFor, doneStep)
// - 확인 문제 시도(답 고르기·채점·초기화·한 번만 저장)

import type { Level, QuizItem } from './curriculum.ts';
import type { Progress, QuizResult } from './learner-validate.ts';

// ---------- 이어서 하기 · 모듈 진도 ----------

export type LessonRef = { id: string; module: number };

export type ContinueTarget =
  | { kind: 'start'; href: '/start' }
  | { kind: 'continue'; href: string; lessonId: string };

/**
 * 홈 첫 버튼이 갈 곳. 저장된 수준·AI가 없으면 '시작하기'(/start).
 * 있으면 가장 최근에 본(seenAt이 가장 늦은) 레슨, 아무 레슨도 안 봤으면 첫 레슨으로 '이어서 하기'.
 * lessonIds에 없는 레슨(지워진 레슨)은 고르지 않아요. 시각이 같으면 목록에서 앞선 레슨.
 */
export function continueTarget(hasSettings: boolean, progress: Progress, lessonIds: readonly string[]): ContinueTarget {
  if (!hasSettings || lessonIds.length === 0) return { kind: 'start', href: '/start' };
  let best: string | null = null;
  let bestAt = -Infinity;
  for (const id of lessonIds) {
    const at = Date.parse(progress[id]?.seenAt ?? '');
    if (Number.isFinite(at) && at > bestAt) {
      best = id;
      bestAt = at;
    }
  }
  const lessonId = best ?? lessonIds[0];
  return { kind: 'continue', href: `/learn/${lessonId}`, lessonId };
}

export type ModuleProgress = { module: number; seen: number; done: number; total: number };

/** 모듈마다 본 레슨 수(seenAt이나 doneAt이 있음)·끝낸 레슨 수·전체 레슨 수. 레슨이 있는 모듈만, 모듈 번호 순. */
export function moduleProgress(progress: Progress, lessons: readonly LessonRef[]): ModuleProgress[] {
  const by = new Map<number, ModuleProgress>();
  for (const l of lessons) {
    const m = by.get(l.module) ?? { module: l.module, seen: 0, done: 0, total: 0 };
    const e = progress[l.id];
    m.total += 1;
    if (e && (e.seenAt || e.doneAt)) m.seen += 1;
    if (e?.doneAt) m.done += 1;
    by.set(l.module, m);
  }
  return [...by.values()].sort((a, b) => a.module - b.module);
}

/** 화면에 보이는 모듈 진도 글자. 예: '2/4' */
export function progressText(seen: number, total: number): string {
  return `${seen}/${total}`;
}

/** 이 레슨을 끝냈는지(목차 완료 표시) */
export function isLessonDone(progress: Progress, lessonId: string): boolean {
  return Boolean(progress[lessonId]?.doneAt);
}

// ---------- seen · done 판정 ----------

export type Visit = { lessonId: string; visitId: string };

/** 실제 레슨이 마운트됐을 때의 방문. 같은 레슨이면 그 방문(visitId)을 그대로, 레슨이 바뀌면 새 방문. */
export function visitFor(prev: Visit | null, lessonId: string, newId: () => string): Visit {
  return prev && prev.lessonId === lessonId ? prev : { lessonId, visitId: newId() };
}

/** 마운트 직후 이 시간 안의 scroll은 브라우저·라우터의 스크롤 복원으로 봐요(사용자 입력 아님). */
export const RESTORE_GRACE_MS = 800;

export type DoneEvent =
  | { type: 'input' } // 휠·터치·키·포인터처럼 사람이 직접 한 입력
  | { type: 'scroll'; at: number } // scroll 이벤트(복원일 수도 있어요)
  | { type: 'end'; visible: boolean } // 레슨 끝 표시가 화면에 들어옴/나감
  | { type: 'button' }; // '다 봤어요' 버튼

export type DoneTracker = { mountedAt: number; userInput: boolean; endVisible: boolean; done: boolean };

export function startDoneTracker(mountedAt: number): DoneTracker {
  return { mountedAt, userInput: false, endVisible: false, done: false };
}

/**
 * done 판정 한 걸음. record가 true일 때 한 번만 기록해요.
 * - '다 봤어요' 버튼: 바로 기록.
 * - 끝 표시: 마운트 뒤 사용자 입력이 있은 다음에 보일 때만(첫 렌더·스크롤 복원·짧은 화면만으로는 기록 안 함).
 *   끝 표시가 이미 보이는 상태에서 입력이 생기면 그때 기록해요.
 */
export function doneStep(state: DoneTracker, event: DoneEvent): { state: DoneTracker; record: boolean } {
  if (state.done) return { state, record: false };
  const next = { ...state };
  if (event.type === 'button') {
    next.done = true;
    return { state: next, record: true };
  }
  if (event.type === 'input') next.userInput = true;
  else if (event.type === 'scroll') {
    if (event.at - state.mountedAt >= RESTORE_GRACE_MS) next.userInput = true;
  } else next.endVisible = event.visible;
  if (next.userInput && next.endVisible) {
    next.done = true;
    return { state: next, record: true };
  }
  return { state: next, record: false };
}

/**
 * done 기록이 실패했을 때(네트워크·서버 오류) 다시 기록할 수 있게 풀어 줘요.
 * 기록 중에는 done이 true라 중복 요청이 나가지 않고, 실패하면 버튼을 다시 누르거나
 * 끝 표시가 다시 화면에 들어올 때 재시도해요(endVisible을 내려서 스크롤마다 반복 요청하지 않아요).
 */
export function doneFailed(state: DoneTracker): DoneTracker {
  return { ...state, done: false, endVisible: false };
}

/** done 기록 결과 중 다시 시도해야 하는 것: 'failed'(일시 오류)만. 'dropped'(409·401로 버림)는 다시 보내지 않아요. */
export function shouldRetryDone(result: string): boolean {
  return result === 'failed';
}

// ---------- 확인 문제 ----------

/** 시도 묶음 열쇠: 레슨이나 수준이 바뀌면 새 시도예요. */
export function quizKey(lessonId: string, level: Level): string {
  return `${lessonId}:${level}`;
}

/** 시도 하나의 고정 값: 같은 열쇠면 같은 clientId(재렌더·재시도에도), 열쇠가 바뀌면 새 clientId. */
export type QuizAttemptId = { key: string; clientId: string };

export function attemptFor(prev: QuizAttemptId | null, key: string, newId: () => string): QuizAttemptId {
  return prev && prev.key === key ? prev : { key, clientId: newId() };
}

/**
 * 고른 답(문제 순서대로, 안 고르면 null). key가 지금 열쇠와 다르면 비어 있는 답으로 봐요(초기화).
 * 화면에서는 key로 시도의 clientId(attemptFor)를 써요: 수준 A→B→A로 돌아와도 새 시도라 예전 답이 되살아나지 않아요.
 */
export type QuizPicks = { key: string; picks: (number | null)[] };

export function picksFor(state: QuizPicks | null, key: string, count: number): (number | null)[] {
  if (state && state.key === key && state.picks.length === count) return state.picks;
  return Array.from({ length: count }, () => null);
}

/** 답 고르기: 이미 답한 문제·없는 문제·없는 보기는 그대로(한 번 고르면 바뀌지 않아요). */
export function pickAnswer(state: QuizPicks | null, key: string, quiz: readonly QuizItem[], qi: number, choice: number): QuizPicks {
  const picks = picksFor(state, key, quiz.length);
  const q = quiz[qi];
  if (!q || picks[qi] !== null || !Number.isInteger(choice) || choice < 0 || choice >= q.choices.length) {
    return { key, picks };
  }
  const next = [...picks];
  next[qi] = choice;
  return { key, picks: next };
}

export type QuizScore = { correct: number; answered: number; total: number };

export function scoreQuiz(picks: readonly (number | null)[], quiz: readonly QuizItem[]): QuizScore {
  let correct = 0;
  let answered = 0;
  quiz.forEach((q, i) => {
    const p = picks[i];
    if (p === null || p === undefined) return;
    answered += 1;
    if (p === q.answer) correct += 1;
  });
  return { correct, answered, total: quiz.length };
}

/** 모든 문제(세 문제)를 답했을 때만 저장 대상이에요. 문제가 없으면 저장하지 않아요. */
export function allAnswered(picks: readonly (number | null)[], quiz: readonly QuizItem[]): boolean {
  return quiz.length > 0 && picks.length === quiz.length && picks.every((p) => p !== null);
}

/** 저장할 퀴즈 결과(모두 답했을 때만, 아니면 null). */
export function quizResultOf(
  attempt: QuizAttemptId,
  lessonId: string,
  level: Level,
  picks: readonly (number | null)[],
  quiz: readonly QuizItem[],
  at: string,
): QuizResult | null {
  if (!allAnswered(picks, quiz)) return null;
  const s = scoreQuiz(picks, quiz);
  return { clientId: attempt.clientId, lessonId, level, correct: s.correct, total: s.total, at };
}

/**
 * 한 번만 저장하기: 보낸(또는 보내는 중인) clientId를 모아 두고, 같은 clientId는 다시 보내지 않아요.
 * 실패하면 release로 풀어서 같은 clientId·같은 결과로 다시 보낼 수 있어요.
 */
export function createOnceGate() {
  const sent = new Set<string>();
  return {
    take(clientId: string): boolean {
      if (sent.has(clientId)) return false;
      sent.add(clientId);
      return true;
    },
    release(clientId: string): void {
      sent.delete(clientId);
    },
    has(clientId: string): boolean {
      return sent.has(clientId);
    },
  };
}
