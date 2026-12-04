// 진도·퀴즈 화면 계산(순수 TypeScript, JSX·파일 읽기·브라우저 API 없음). npm test로 확인해요.
// - moduleProgress: 모듈별 'n/전체'(n = 본 레슨 수: seenAt이나 doneAt이 있는 레슨)와 끝낸 수
// - pickContinue: 홈의 '이어서 하기' 대상(가장 최근 seenAt 레슨, 안 봤으면 첫 레슨, 설정이 없으면 '시작하기')
// - doneGate: 레슨 '끝 표시'가 보여서 done을 기록해도 되는지(마운트 뒤 사용자 입력이 있은 다음, 보이게 바뀔 때만)
// - 퀴즈 상태: 고르면 바로 채점, 레슨·수준(key)이 바뀌면 초기화, 세 문제를 다 답했을 때만 한 번 저장

import { lessonKey, sortLessonIds } from './lesson-page.ts';
import type { Progress, ProgressEntry } from './learner-validate.ts';

// ---------- 모듈별 진도 ----------

export type ModuleCount = { seen: number; done: number; total: number };

const touched = (e: ProgressEntry | undefined) => !!e && (!!e.seenAt || !!e.doneAt);

/** 레슨 id 목록(콘텐츠에 있는 레슨)과 진도로 모듈마다 본 수·끝낸 수·전체 수. 목록에 없는 레슨 기록은 세지 않아요. */
export function moduleProgress(lessonIds: readonly string[], progress: Progress): Map<number, ModuleCount> {
  const out = new Map<number, ModuleCount>();
  for (const id of sortLessonIds(lessonIds)) {
    const mod = lessonKey(id)![0];
    const c = out.get(mod) ?? { seen: 0, done: 0, total: 0 };
    c.total += 1;
    const e = progress[id];
    if (touched(e)) c.seen += 1;
    if (e?.doneAt) c.done += 1;
    out.set(mod, c);
  }
  return out;
}

/** 'n/전체' 글자 */
export function progressText(c: ModuleCount): string {
  return `${c.seen}/${c.total}`;
}

// ---------- 이어서 하기 ----------

export type ContinueTarget =
  | { kind: 'start'; href: '/start' }
  | { kind: 'continue'; href: string; lessonId: string; fresh: boolean };

/**
 * 홈의 큰 버튼 대상.
 * - 저장된 수준·AI(설정)가 없으면 '시작하기'(/start).
 * - 설정이 있고 본 레슨이 있으면 seenAt이 가장 늦은 레슨(같으면 앞 레슨). seenAt 없이 doneAt만 있으면 doneAt으로 비교.
 * - 아무 레슨도 안 봤으면 첫 레슨(fresh: true).
 */
export function pickContinue(input: { hasSettings: boolean; progress: Progress; lessonIds: readonly string[] }): ContinueTarget {
  if (!input.hasSettings) return { kind: 'start', href: '/start' };
  const ids = sortLessonIds(input.lessonIds);
  let best: { id: string; t: number } | null = null;
  for (const id of ids) {
    const e = input.progress[id];
    if (!touched(e)) continue;
    const t = Date.parse((e!.seenAt ?? e!.doneAt) as string);
    if (!Number.isFinite(t)) continue;
    if (!best || t > best.t) best = { id, t };
  }
  if (best) return { kind: 'continue', href: `/learn/${best.id}`, lessonId: best.id, fresh: false };
  const first = ids[0];
  if (!first) return { kind: 'start', href: '/start' };
  return { kind: 'continue', href: `/learn/${first}`, lessonId: first, fresh: true };
}

// ---------- done 판정 ----------

/**
 * 레슨 끝 표시로 done을 기록할지 정하는 상태.
 * - input: 마운트 뒤 사용자 입력(휠·터치·키·마우스 누름)이 있었는지. scroll 이벤트만으로는 입력이 아니에요
 *   (뒤로 가기 스크롤 복원도 scroll 이벤트를 내요).
 * - visible: 끝 표시가 지금 보이는지.
 * done은 '입력이 있은 다음' 끝 표시가 '안 보임 → 보임'으로 바뀔 때만 한 번. 첫 렌더에 이미 보이거나(짧은 화면)
 * 복원 스크롤로 보인 것은 세지 않아요(그럴 땐 '다 봤어요' 버튼으로 기록).
 */
export type DoneGate = { input: boolean; visible: boolean; fired: boolean };
export type DoneEvent = { type: 'input' } | { type: 'visible'; visible: boolean };

export const INITIAL_DONE_GATE: DoneGate = Object.freeze({ input: false, visible: false, fired: false });

export function stepDoneGate(s: DoneGate, ev: DoneEvent): { state: DoneGate; fire: boolean } {
  if (ev.type === 'input') return { state: s.input ? s : { ...s, input: true }, fire: false };
  const fire = ev.visible && !s.visible && s.input && !s.fired;
  return { state: { input: s.input, visible: ev.visible, fired: s.fired || fire }, fire };
}

/** 사용자 입력으로 보는 이벤트(scroll은 빼요) */
export const USER_INPUT_EVENTS = Object.freeze(['wheel', 'touchstart', 'touchmove', 'keydown', 'mousedown'] as const);

// ---------- 퀴즈 ----------

export type QuizState = { key: string; answers: (number | null)[] };

/** 레슨·수준마다 다른 key. 이 값이 바뀌면 답 상태를 처음으로 돌려요. */
export const quizKey = (lessonId: string, level: string) => `${lessonId}:${level}`;

export function initialQuiz(key: string, count: number): QuizState {
  return { key, answers: Array.from({ length: count }, () => null) };
}

/** 지금 key와 문제 수에 맞는 상태(다르면 초기화한 새 상태) */
export function syncQuiz(s: QuizState, key: string, count: number): QuizState {
  return s.key === key && s.answers.length === count ? s : initialQuiz(key, count);
}

/** 답 고르기. 이미 답한 문제·범위 밖 번호는 그대로(한 번 고르면 바로 채점되고 바뀌지 않아요). */
export function answerQuiz(s: QuizState, qi: number, ci: number): QuizState {
  if (qi < 0 || qi >= s.answers.length || s.answers[qi] !== null || !Number.isInteger(ci) || ci < 0) return s;
  const answers = s.answers.slice();
  answers[qi] = ci;
  return { key: s.key, answers };
}

export const quizComplete = (s: QuizState) => s.answers.length > 0 && s.answers.every((a) => a !== null);

/** 맞힌 수 */
export function quizScore(s: QuizState, correctIdx: readonly number[]): number {
  return s.answers.reduce<number>((n, a, i) => (a !== null && a === correctIdx[i] ? n + 1 : n), 0);
}

/**
 * 한 시도(key 하나)에 저장할지 정하는 기록. 컴포넌트는 이 값을 ref에 두고 재렌더·재시도에도 같은 clientId를 써요.
 * key가 바뀌면 새 시도(새 clientId). 저장은 다 답했고 아직 안 보냈을 때만 한 번.
 */
export type QuizAttempt = { key: string; clientId: string; sent: boolean };

export function attemptFor(a: QuizAttempt | null, key: string, newId: () => string): QuizAttempt {
  return a && a.key === key ? a : { key, clientId: newId(), sent: false };
}

export function shouldSaveQuiz(a: QuizAttempt, s: QuizState): boolean {
  return a.key === s.key && !a.sent && quizComplete(s);
}
