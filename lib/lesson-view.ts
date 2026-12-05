// 레슨 화면에서 쓰는 쿼리 해석·보기 계산. 순수 TypeScript(JSX·파일 읽기 없음).
// ?level=beginner0|beginner|intermediate|advanced, ?ai=chatgpt:free,claude:pro 또는 ai=none
// 실습 판정 규칙: docs/LESSON_FORMAT.md '화면 판정 규칙'

import {
  AI_IDS,
  isPracticeV2,
  LEVELS,
  type AiBlock,
  type AiId,
  type Lesson,
  type Level,
  type Practice,
  type QuizItem,
} from './curriculum.ts';
import { canDo, practiceAis, validateProfile, type Profile, type ProfileEntry } from './providers.ts';
import { UI_TEXT } from './ui-text.ts';

export const DEFAULT_LEVEL: Level = 'beginner0';

// ---------- 쿼리 ----------
/** LEVELS 값이면 그대로, 없거나 모르는 값이면 'beginner0' */
export function parseLevel(x: unknown): Level {
  return typeof x === 'string' && (LEVELS as readonly string[]).includes(x) ? (x as Level) : DEFAULT_LEVEL;
}

/** 'chatgpt:free,claude:pro'·'none'을 Profile로. 형식이 틀리거나 validateProfile 오류가 있으면 null */
export function parseAiQuery(s: unknown, providers: unknown): Profile | null {
  if (typeof s !== 'string' || s.trim() === '') return null;
  const ais: unknown[] = [];
  for (const part of s.split(',')) {
    const bits = part.trim().split(':');
    if (bits.length === 1) ais.push({ ai: bits[0] });
    else if (bits.length === 2) ais.push({ ai: bits[0], plan: bits[1] });
    else return null;
  }
  const profile = { ais };
  return validateProfile(profile, providers).length === 0 ? (profile as Profile) : null;
}

/** Profile을 쿼리 문자열로(parseAiQuery의 반대) */
export function formatAiQuery(profile: Profile): string {
  return profile.ais.map((e: ProfileEntry) => (e.ai === 'none' ? 'none' : `${e.ai}:${e.plan}`)).join(',');
}

// ---------- 레슨 보기 ----------
export type LevelView = {
  /** 시안의 '핵심 한 문장' 자리(explain[0]) */
  lede: string;
  /** explain의 나머지 문단 */
  body: string[];
  misconception: string;
  quiz: QuizItem[];
  practice: Practice;
};

export function levelView(lesson: Lesson, level: Level): LevelView {
  const c = lesson.byLevel[level];
  return {
    lede: c.explain[0] ?? '',
    body: c.explain.slice(1),
    misconception: c.misconception,
    quiz: c.quiz,
    practice: c.practice,
  };
}

export type PracticeItem = {
  ai: AiId;
  block: AiBlock;
  canDo: boolean;
  /** canDo가 false일 때만 있음 */
  freeAlt?: string;
};

/** AI별 안내 블록. 새 형식은 차이 블록(없으면 빈 블록)을 AiBlock 모양으로 — 공통 단계·프롬프트는 화면이 따로 한 번 그려요. */
export function aiBlockOf(practice: Practice, ai: AiId): AiBlock {
  if (!isPracticeV2(practice)) return practice.byAi[ai];
  const d = practice.byAi?.[ai];
  const block: AiBlock = { steps: d?.steps ?? [] };
  if (d?.note !== undefined) block.note = d.note;
  if (d?.paidOnly !== undefined) block.paidOnly = d.paidOnly;
  if (d?.via !== undefined) block.via = d.via;
  return block;
}

/** practiceAis 순서대로 AI별 안내 블록과 판정. profile이 null(AI 미선택)이면 빈 목록 */
export function practiceView(practice: Practice, profile: Profile | null, providers: unknown): PracticeItem[] {
  if (!profile) return [];
  return practiceAis(profile, providers).map((ai) => {
    const ok = canDo(profile, practice, ai, providers);
    const item: PracticeItem = { ai, block: aiBlockOf(practice, ai), canDo: ok };
    if (!ok) item.freeAlt = practice.freeAlt;
    return item;
  });
}

/** 이전·다음 레슨 id. 없거나 목록에 없는 id면 null */
export function lessonNeighbors(ids: readonly string[], id: string): { prev: string | null; next: string | null } {
  const i = ids.indexOf(id);
  if (i < 0) return { prev: null, next: null };
  return { prev: i > 0 ? ids[i - 1] : null, next: i < ids.length - 1 ? ids[i + 1] : null };
}

// ---------- 설문 선택지 ----------
export type LevelOption = { value: Level; label: string; who: string };
export const LEVEL_OPTIONS: readonly LevelOption[] = LEVELS.map((value) => ({
  value,
  ...UI_TEXT.survey.levels[value],
}));

/** '잘 모르겠어요' 선택지. 고르면 수준 진단(lib/diagnosis.ts)으로 수준을 정해요. value는 진단 전 기본값(왕초보). */
export const UNSURE_LEVEL: LevelOption = { value: DEFAULT_LEVEL, ...UI_TEXT.survey.unsure };

export type AiOption = { value: AiId; label: string };
export const AI_OPTIONS: readonly AiOption[] = AI_IDS.map((value) => ({
  value,
  label: UI_TEXT.survey.ais[value],
}));
