// 새 작성 기준(docs/CONTENT_GUIDE.md '분량'·'유치함 금지') 기계 검사. 순수 TypeScript(파일 읽기 없음).
// 새 형식(format 2) 레슨에만 적용해요. 옛 형식(2~10장)은 개편 때 이 검사 대상으로 옮겨요.

import { LESSON_FORMAT_V2, LEVELS } from './curriculum.ts';

/** explain 문단 수 상한 */
export const EXPLAIN_MAX_PARAGRAPHS = 4;
/** explain 문단당 문장 수 상한 */
export const PARAGRAPH_MAX_SENTENCES = 2;
/** 느낌표 상한(prompt·material 제외 학습자용 문장 전체) */
export const EXCLAMATION_MAX = 0;
/** '~해 볼까요?' 같은 권유 의문문 상한(수준마다) */
export const SUGGESTION_MAX = 1;

/** 유치한 비유 단어. 비유가 필요하면 어른이 실제로 겪는 상황(회사 공유 폴더, 은행 앱 등)으로 들어요. */
export const BANNED_METAPHORS: readonly string[] = [
  '서랍장',
  '장난감',
  '동화',
  '요정',
  '마법',
  '레고',
  '소꿉',
  '보물상자',
  '로봇 친구',
  '꼬마',
];

/** 감탄·과한 칭찬·격려 표현 */
export const BANNED_PRAISE: readonly string[] = [
  '짜잔',
  '우와',
  '와우',
  '대단해요',
  '멋져요',
  '훌륭해요',
  '최고예요',
  '참 잘했어요',
  '잘했어요',
  '축하해요',
  '신나는',
];

const EMOJI = /\p{Extended_Pictographic}/u;
const SUGGESTION = /볼까요\?/g;

/** 문단을 문장으로 나눠요(. ? ! 뒤 공백 기준). 따옴표 안 마침표처럼 공백이 없으면 나누지 않아요. */
export function splitSentences(paragraph: string): string[] {
  return paragraph
    .trim()
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

/** [경로, 문자열] 목록. skipKeys에 든 키 아래는 건너뜀 */
function strings(node: unknown, path: string, skipKeys: readonly string[], out: [string, string][]): void {
  if (typeof node === 'string') out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((v, i) => strings(v, `${path}[${i}]`, skipKeys, out));
  else if (isObj(node))
    for (const [k, v] of Object.entries(node)) {
      if (skipKeys.includes(k)) continue;
      strings(v, path ? `${path}.${k}` : k, skipKeys, out);
    }
}

/** 레슨의 학습자용 문자열(id·terms·updates·아이콘 이름 제외) */
function learnerStrings(lesson: Obj, skipKeys: readonly string[]): [string, string][] {
  const out: [string, string][] = [];
  const skip = ['id', 'terms', 'updates', 'icon', 'kind', 'minPlan', 'load', 'via', ...skipKeys];
  strings(lesson, '', skip, out);
  return out;
}

/** 새 형식 레슨인가 */
export function isV2Lesson(x: unknown): boolean {
  return isObj(x) && x.format === LESSON_FORMAT_V2;
}

/**
 * 새 형식 레슨의 분량·금지 표현 문제 목록(빈 배열 = 통과). 옛 형식이면 검사하지 않고 빈 배열.
 * 검사: explain 문단 수·문단당 문장 수, 이모지, '!' 개수, 금지 비유·칭찬 표현, '볼까요?' 남발.
 */
export function lessonStyleProblems(x: unknown): string[] {
  if (!isV2Lesson(x)) return [];
  const lesson = x as Obj;
  const at = typeof lesson.id === 'string' ? lesson.id : '?';
  const out: string[] = [];
  const byLevel = isObj(lesson.byLevel) ? lesson.byLevel : {};

  for (const lv of LEVELS) {
    const c = byLevel[lv];
    if (!isObj(c)) continue;
    const explain = Array.isArray(c.explain) ? c.explain.filter((p): p is string => typeof p === 'string') : [];
    if (explain.length > EXPLAIN_MAX_PARAGRAPHS)
      out.push(`${lv}.explain: 문단 ${explain.length}개(최대 ${EXPLAIN_MAX_PARAGRAPHS}개)`);
    explain.forEach((p, i) => {
      const n = splitSentences(p).length;
      if (n > PARAGRAPH_MAX_SENTENCES) out.push(`${lv}.explain[${i}]: 문장 ${n}개(문단당 최대 ${PARAGRAPH_MAX_SENTENCES}개)`);
    });
    const levelText = learnerStrings(c, ['prompt'])
      .map(([, s]) => s)
      .join('\n');
    const suggestions = levelText.match(SUGGESTION)?.length ?? 0;
    if (suggestions > SUGGESTION_MAX) out.push(`${lv}: '볼까요?' ${suggestions}번(최대 ${SUGGESTION_MAX}번)`);
  }

  // 이모지·금지 표현: 프롬프트·예시 자료까지 전부
  for (const [path, s] of learnerStrings(lesson, [])) {
    if (EMOJI.test(s)) out.push(`${path}: 이모지`);
    for (const w of [...BANNED_METAPHORS, ...BANNED_PRAISE]) if (s.includes(w)) out.push(`${path}: 금지 표현 '${w}'`);
  }

  // 느낌표: 프롬프트·예시 자료(지어낸 자료 원문)는 빼고 셈
  const bangs = learnerStrings(lesson, ['prompt', 'material']).flatMap(([path, s]) =>
    [...s].filter((ch) => ch === '!' || ch === '！').map(() => path),
  );
  if (bangs.length > EXCLAMATION_MAX)
    out.push(`'!' ${bangs.length}개(최대 ${EXCLAMATION_MAX}개): ${[...new Set(bangs)].join(', ')}`);

  return out.map((e) => `[${at}] ${e}`);
}
