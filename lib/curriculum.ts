// 커리큘럼·레슨 파일 형식과 검사기. 순수 TypeScript(외부 의존성·파일 읽기 없음).
// 형식 설명: docs/LESSON_FORMAT.md

export type AiId = 'chatgpt' | 'claude' | 'gemini' | 'none';
export const AI_IDS: readonly AiId[] = ['chatgpt', 'claude', 'gemini', 'none'];

/** 실제로 가입해 쓸 수 있는 AI('안 써봄' 학습자의 via 후보) */
export type RealAiId = Exclude<AiId, 'none'>;
const REAL_AI_IDS: readonly RealAiId[] = ['chatgpt', 'claude', 'gemini'];

/** 왕초보·초보·보통·숙련자 */
export type Level = 'beginner0' | 'beginner' | 'intermediate' | 'advanced';
export const LEVELS: readonly Level[] = ['beginner0', 'beginner', 'intermediate', 'advanced'];

export type Module = { id: number; title: string; summary: string };

export type DiagramKind = 'compare' | 'flow' | 'layers' | 'cycle';
const DIAGRAM_KINDS: readonly DiagramKind[] = ['compare', 'flow', 'layers', 'cycle'];

export type DiagramNode = {
  icon: string;
  label: string;
  note?: string;
  row?: number;
  col: number;
  emphasis?: boolean;
};

export type Diagram = {
  kind: DiagramKind;
  caption: string;
  rows?: string[];
  nodes: DiagramNode[];
};

/** 옛 형식: AI마다 실습 전체(단계·프롬프트). 새 형식은 practiceView가 차이 블록을 이 모양으로 바꿔 넘겨요. */
export type AiBlock = {
  steps: string[];
  prompt?: string;
  /** 새 형식 차이 블록의 한 줄 설명(앱·기능 이름, 요금제 차이) */
  note?: string;
  paidOnly?: boolean;
  via?: RealAiId;
};

/** 새 형식(format 2): 그 AI에서만 다른 점. 공통 단계·프롬프트·확인할 것은 practice에 한 번만 써요. */
export type AiDiff = {
  note?: string;
  steps?: string[];
  paidOnly?: boolean;
  via?: RealAiId;
};

export type Plan = 'free' | 'paid';
export type Load = 'light' | 'medium' | 'heavy';

/** 옛 형식 실습(2~10장, 개편 때 없앰): common 필수, 네 AI 블록에 실습 전체를 씀 */
export type LegacyPractice = {
  common: string;
  check: string;
  selfCheck?: string[];
  material?: string;
  minPlan: Plan;
  load: Load;
  byAi: Record<AiId, AiBlock>;
  freeAlt?: string;
};

/** 새 형식 실습(format 2): 공통 steps·prompt·check는 한 번만, byAi는 AI별 차이만(선택) */
export type PracticeV2 = {
  /** 실습 소개 한 줄(선택) */
  common?: string;
  steps: string[];
  prompt?: string;
  check: string;
  selfCheck?: string[];
  material?: string;
  minPlan: Plan;
  load: Load;
  byAi?: Partial<Record<AiId, AiDiff>>;
  freeAlt?: string;
};

export type Practice = LegacyPractice | PracticeV2;

/** 새 형식 실습인가(공통 steps 배열이 practice 바로 아래에 있음) */
export function isPracticeV2(p: Practice): p is PracticeV2 {
  return Array.isArray((p as { steps?: unknown }).steps);
}

export type QuizKind = 'situation' | 'misconception' | 'apply';
const QUIZ_KINDS: readonly QuizKind[] = ['situation', 'misconception', 'apply'];

export type QuizItem = {
  kind: QuizKind;
  q: string;
  choices: string[];
  /** 0부터 시작하는 choices 인덱스 */
  answer: number;
  why: string;
};

export type LevelContent = {
  explain: string[];
  practice: Practice;
  quiz: QuizItem[];
  misconception: string;
};

export type UpdateLevel = 'minor' | 'added' | 'major';
const UPDATE_LEVELS: readonly UpdateLevel[] = ['minor', 'added', 'major'];

/** 새 작성 기준(docs/CONTENT_GUIDE.md) 레슨 표시. 없으면 옛 형식 */
export const LESSON_FORMAT_V2 = 2;

export type Lesson = {
  /** 2 = 새 형식(실습은 PracticeV2). 없으면 옛 형식 */
  format?: typeof LESSON_FORMAT_V2;
  id: string;
  module: number;
  title: string;
  summary: string[];
  diagram?: Diagram;
  byLevel: Record<Level, LevelContent>;
  terms: string[];
  updates?: { date: string; level: UpdateLevel; note: string; summary?: string[] }[];
};

/** major 변경의 summary(바뀐 점 요약) 줄 수 범위 */
export const UPDATE_SUMMARY_MAX = 3;

export const WHY_MIN_LENGTH = 40;
const BANNED_CHOICES = ['모두 정답', '정답 없음'];

// ---------- 작은 도우미 ----------
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isFilled = (x: unknown): x is string => isStr(x) && x.trim().length > 0;
const isStrArr = (x: unknown): x is string[] => Array.isArray(x) && x.every(isStr);
const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x);
const oneOf = <T extends string>(list: readonly T[], x: unknown): x is T =>
  isStr(x) && (list as readonly string[]).includes(x);

// ---------- 커리큘럼(모듈 목록) ----------
export function validateCurriculum(x: unknown): string[] {
  const errs: string[] = [];
  if (!Array.isArray(x)) return ['커리큘럼은 모듈 배열이어야 합니다'];
  if (x.length !== 10) errs.push(`모듈은 10개여야 합니다(지금 ${x.length}개)`);
  const seen = new Set<number>();
  x.forEach((m, i) => {
    const at = `모듈[${i}]`;
    if (!isObj(m)) {
      errs.push(`${at}: 객체가 아닙니다`);
      return;
    }
    if (!isInt(m.id) || m.id < 1 || m.id > 10) errs.push(`${at}: id는 1~10 정수여야 합니다`);
    else {
      if (seen.has(m.id)) errs.push(`${at}: id ${m.id} 중복`);
      seen.add(m.id);
      if (m.id !== i + 1) errs.push(`${at}: id는 1부터 연속이어야 합니다(기대 ${i + 1}, 실제 ${m.id})`);
    }
    if (!isFilled(m.title)) errs.push(`${at}: title이 비어 있습니다`);
    if (!isFilled(m.summary)) errs.push(`${at}: summary가 비어 있습니다`);
  });
  return errs;
}

// ---------- 레슨 ----------
export function validateLesson(
  x: unknown,
  glossaryIds: Set<string>,
  iconNames?: Set<string>,
): string[] {
  const errs: string[] = [];
  if (!isObj(x)) return ['레슨은 객체여야 합니다'];

  // id·module
  const idMatch = isStr(x.id) ? /^(\d+)-(\d+)$/.exec(x.id) : null;
  if (!idMatch) errs.push("id는 '모듈-번호' 형식(예 '1-1')이어야 합니다");
  if (!isInt(x.module) || x.module < 1 || x.module > 10) errs.push('module은 1~10 정수여야 합니다');
  else if (idMatch && Number(idMatch[1]) !== x.module)
    errs.push(`id '${String(x.id)}'의 앞 숫자가 module(${x.module})과 다릅니다`);
  const at = isStr(x.id) ? x.id : '?';

  if (x.format !== undefined && x.format !== LESSON_FORMAT_V2)
    errs.push(`format은 ${LESSON_FORMAT_V2}(새 형식)이거나 없어야(옛 형식) 합니다`);
  const v2 = x.format === LESSON_FORMAT_V2;

  if (!isFilled(x.title)) errs.push('title이 비어 있습니다');
  if (!isStrArr(x.summary) || x.summary.length !== 3 || !x.summary.every(isFilled))
    errs.push('summary는 비어 있지 않은 문자열 정확히 3줄이어야 합니다');

  if (x.diagram !== undefined) checkDiagram(x.diagram, iconNames, errs);

  // terms
  if (!isStrArr(x.terms)) errs.push('terms는 문자열 배열이어야 합니다');
  else
    for (const t of x.terms)
      if (!glossaryIds.has(t)) errs.push(`terms: 용어사전에 없는 용어 '${t}'`);

  // updates
  if (x.updates !== undefined) {
    if (!Array.isArray(x.updates)) errs.push('updates는 배열이어야 합니다');
    else
      x.updates.forEach((u, i) => {
        if (!isObj(u)) return void errs.push(`updates[${i}]: 객체가 아닙니다`);
        if (!isStr(u.date) || !/^\d{4}-\d{2}-\d{2}$/.test(u.date))
          errs.push(`updates[${i}].date는 'YYYY-MM-DD' 형식이어야 합니다`);
        if (!oneOf(UPDATE_LEVELS, u.level)) errs.push(`updates[${i}].level은 minor·added·major 중 하나여야 합니다`);
        if (!isFilled(u.note)) errs.push(`updates[${i}].note가 비어 있습니다`);
        if (u.level === 'major') {
          if (!isStrArr(u.summary) || u.summary.length < 1 || u.summary.length > UPDATE_SUMMARY_MAX || !u.summary.every(isFilled))
            errs.push(`updates[${i}].summary는 major일 때 비어 있지 않은 문자열 1~${UPDATE_SUMMARY_MAX}줄이어야 합니다`);
        } else if (u.summary !== undefined) errs.push(`updates[${i}].summary는 major에만 씁니다`);
      });
  }

  // byLevel
  if (!isObj(x.byLevel)) errs.push('byLevel이 없거나 객체가 아닙니다');
  else
    for (const lv of LEVELS) {
      const c = x.byLevel[lv];
      if (c === undefined) errs.push(`byLevel.${lv}: 수준 내용이 없습니다`);
      else checkLevel(c, lv, v2, errs);
    }

  return errs.map((e) => `[${at}] ${e}`);
}

function checkDiagram(d: unknown, iconNames: Set<string> | undefined, errs: string[]): void {
  if (!isObj(d)) return void errs.push('diagram은 객체여야 합니다');
  if (!oneOf(DIAGRAM_KINDS, d.kind)) errs.push('diagram.kind는 compare·flow·layers·cycle 중 하나여야 합니다');
  if (!isFilled(d.caption)) errs.push('diagram.caption이 비어 있습니다');
  if (d.rows !== undefined && !isStrArr(d.rows)) errs.push('diagram.rows는 문자열 배열이어야 합니다');
  if (!Array.isArray(d.nodes) || d.nodes.length === 0)
    return void errs.push('diagram.nodes는 비어 있지 않은 배열이어야 합니다');
  d.nodes.forEach((n, i) => {
    const p = `diagram.nodes[${i}]`;
    if (!isObj(n)) return void errs.push(`${p}: 객체가 아닙니다`);
    if (!isFilled(n.icon)) errs.push(`${p}.icon이 비어 있습니다`);
    else if (iconNames && !iconNames.has(n.icon)) errs.push(`${p}.icon: 없는 Phosphor 아이콘 '${n.icon}'`);
    if (!isFilled(n.label)) errs.push(`${p}.label이 비어 있습니다`);
    if (n.note !== undefined && !isStr(n.note)) errs.push(`${p}.note는 문자열이어야 합니다`);
    if (n.row !== undefined && (!isInt(n.row) || n.row < 0)) errs.push(`${p}.row는 0 이상 정수여야 합니다`);
    if (!isInt(n.col) || n.col < 0) errs.push(`${p}.col은 0 이상 정수여야 합니다`);
    if (n.emphasis !== undefined && typeof n.emphasis !== 'boolean') errs.push(`${p}.emphasis는 true/false여야 합니다`);
  });
}

function checkLevel(c: unknown, lv: Level, v2: boolean, errs: string[]): void {
  const p = `byLevel.${lv}`;
  if (!isObj(c)) return void errs.push(`${p}: 객체가 아닙니다`);
  if (!isStrArr(c.explain) || c.explain.length === 0 || !c.explain.every(isFilled))
    errs.push(`${p}.explain은 비어 있지 않은 문단 배열이어야 합니다`);
  if (!isFilled(c.misconception)) errs.push(`${p}.misconception이 비어 있습니다`);
  if (v2) checkPracticeV2(c.practice, lv, errs);
  else checkPractice(c.practice, lv, errs);
  checkQuiz(c.quiz, p, v2, errs);
}

/** 옛·새 형식 공통: check·selfCheck·material·minPlan·load·freeAlt 형식 */
function checkPracticeShared(pr: Obj, p: string, lv: Level, errs: string[]): void {
  if (!isFilled(pr.check)) errs.push(`${p}.check(결과에서 확인·비교할 것)가 비어 있습니다`);
  if (pr.selfCheck !== undefined && !isStrArr(pr.selfCheck)) errs.push(`${p}.selfCheck는 문자열 배열이어야 합니다`);
  if (lv === 'advanced') {
    const n = isStrArr(pr.selfCheck) ? pr.selfCheck.filter(isFilled).length : 0;
    if (n < 2) errs.push(`${p}.selfCheck: 숙련자 실습에는 스스로 판단 기준이 2개 이상 필요합니다`);
  }
  if (pr.material !== undefined && !isStr(pr.material)) errs.push(`${p}.material은 문자열이어야 합니다`);
  if (pr.minPlan !== 'free' && pr.minPlan !== 'paid') errs.push(`${p}.minPlan은 free·paid 중 하나여야 합니다`);
  if (pr.load !== 'light' && pr.load !== 'medium' && pr.load !== 'heavy')
    errs.push(`${p}.load는 light·medium·heavy 중 하나여야 합니다`);
  if (pr.freeAlt !== undefined && !isStr(pr.freeAlt)) errs.push(`${p}.freeAlt는 문자열이어야 합니다`);
}

/** none.via 값과, via AI 블록이 paidOnly일 때 none.paidOnly도 true인지 */
function checkNoneVia(byAi: Obj, b: Obj, bp: string, errs: string[]): void {
  if (!oneOf(REAL_AI_IDS, b.via))
    return void errs.push(`${bp}.via는 chatgpt·claude·gemini 중 하나여야 합니다('안 써봄' 학습자가 가입할 AI)`);
  const target = byAi[b.via];
  if (isObj(target) && target.paidOnly === true && b.paidOnly !== true)
    errs.push(`${bp}.paidOnly: via '${b.via}' 블록이 paidOnly이므로 none.paidOnly도 true여야 합니다`);
}

function checkPractice(pr: unknown, lv: Level, errs: string[]): void {
  const p = `byLevel.${lv}.practice`;
  if (!isObj(pr)) return void errs.push(`${p}: 객체가 아닙니다`);
  if (pr.steps !== undefined)
    errs.push(`${p}.steps: 공통 단계는 새 형식(format ${LESSON_FORMAT_V2}) 레슨에서만 씁니다`);
  if (!isFilled(pr.common)) errs.push(`${p}.common이 비어 있습니다`);
  checkPracticeShared(pr, p, lv, errs);

  let anyPaidOnly = false;
  if (!isObj(pr.byAi)) errs.push(`${p}.byAi가 없거나 객체가 아닙니다`);
  else {
    const byAi = pr.byAi;
    for (const ai of AI_IDS) {
      const b = byAi[ai];
      const bp = `${p}.byAi.${ai}`;
      if (!isObj(b)) {
        errs.push(`${bp}: AI별 블록이 없습니다`);
        continue;
      }
      if (!isStrArr(b.steps)) errs.push(`${bp}.steps는 문자열 배열이어야 합니다`);
      if (b.prompt !== undefined && !isStr(b.prompt)) errs.push(`${bp}.prompt는 문자열이어야 합니다`);
      if (b.paidOnly !== undefined && typeof b.paidOnly !== 'boolean') errs.push(`${bp}.paidOnly는 true/false여야 합니다`);
      if (b.paidOnly === true) anyPaidOnly = true;
      if (ai === 'none') checkNoneVia(byAi, b, bp, errs);
      else if (b.via !== undefined) {
        errs.push(`${bp}.via는 none 블록에서만 쓸 수 있습니다`);
      }
    }
  }

  if ((pr.minPlan === 'paid' || anyPaidOnly) && !isFilled(pr.freeAlt))
    errs.push(`${p}.freeAlt: 유료 실습(minPlan 'paid' 또는 paidOnly)에는 무료 대안이 필요합니다`);
}

/** 새 형식 실습: 공통 steps(필수)·prompt·check는 한 번만, byAi는 AI별 차이만(선택) */
function checkPracticeV2(pr: unknown, lv: Level, errs: string[]): void {
  const p = `byLevel.${lv}.practice`;
  if (!isObj(pr)) return void errs.push(`${p}: 객체가 아닙니다`);
  if (pr.common !== undefined && !isFilled(pr.common)) errs.push(`${p}.common은 쓰려면 비어 있지 않아야 합니다`);
  if (!isStrArr(pr.steps) || pr.steps.length === 0 || !pr.steps.every(isFilled))
    errs.push(`${p}.steps(공통 단계)는 비어 있지 않은 문자열 배열이어야 합니다`);
  if (pr.prompt !== undefined && !isFilled(pr.prompt)) errs.push(`${p}.prompt는 쓰려면 비어 있지 않아야 합니다`);
  checkPracticeShared(pr, p, lv, errs);

  let anyPaidOnly = false;
  if (pr.byAi !== undefined) {
    if (!isObj(pr.byAi)) errs.push(`${p}.byAi는 객체여야 합니다`);
    else {
      const byAi = pr.byAi;
      for (const key of Object.keys(byAi))
        if (!oneOf(AI_IDS, key)) errs.push(`${p}.byAi: 모르는 AI '${key}'`);
      for (const ai of AI_IDS) {
        const b = byAi[ai];
        if (b === undefined) continue;
        const bp = `${p}.byAi.${ai}`;
        if (!isObj(b)) {
          errs.push(`${bp}: 객체가 아닙니다`);
          continue;
        }
        for (const key of Object.keys(b))
          if (!['note', 'steps', 'paidOnly', 'via'].includes(key))
            errs.push(`${bp}.${key}: AI별 블록에는 그 AI에서만 다른 점(note·steps·paidOnly·via)만 씁니다(공통 prompt·check는 practice에 한 번)`);
        if (b.note !== undefined && !isFilled(b.note)) errs.push(`${bp}.note는 쓰려면 비어 있지 않아야 합니다`);
        if (b.steps !== undefined && (!isStrArr(b.steps) || b.steps.length === 0 || !b.steps.every(isFilled)))
          errs.push(`${bp}.steps는 쓰려면 비어 있지 않은 문자열 배열이어야 합니다`);
        if (b.paidOnly !== undefined && typeof b.paidOnly !== 'boolean') errs.push(`${bp}.paidOnly는 true/false여야 합니다`);
        if (b.paidOnly === true) anyPaidOnly = true;
        if (b.note === undefined && b.steps === undefined && b.paidOnly === undefined && b.via === undefined)
          errs.push(`${bp}: 다른 점이 없으면 블록을 두지 않습니다`);
        if (ai === 'none') {
          if (b.via !== undefined) checkNoneVia(byAi, b, bp, errs);
        } else if (b.via !== undefined) errs.push(`${bp}.via는 none 블록에서만 쓸 수 있습니다`);
      }
    }
  }

  if ((pr.minPlan === 'paid' || anyPaidOnly) && !isFilled(pr.freeAlt))
    errs.push(`${p}.freeAlt: 유료 실습(minPlan 'paid' 또는 paidOnly)에는 무료 대안이 필요합니다`);
}

/** 새 형식(format 2) 확인 문제 수 범위. 쉬운 레슨은 줄일 수 있지만 상황 판단(situation)은 꼭 둬요. */
export const QUIZ_V2_MIN = 1;
export const QUIZ_V2_MAX = 3;

function checkQuiz(quiz: unknown, lp: string, v2: boolean, errs: string[]): void {
  const p = `${lp}.quiz`;
  const range = v2 ? `${QUIZ_V2_MIN}~${QUIZ_V2_MAX}개` : '정확히 3개';
  if (!Array.isArray(quiz)) return void errs.push(`${p}는 배열이어야 합니다(${range})`);
  if (v2 ? quiz.length < QUIZ_V2_MIN || quiz.length > QUIZ_V2_MAX : quiz.length !== 3)
    errs.push(`${p}는 ${range}여야 합니다(지금 ${quiz.length}개)`);
  const kinds: unknown[] = [];
  quiz.forEach((q, i) => {
    const qp = `${p}[${i}]`;
    if (!isObj(q)) return void errs.push(`${qp}: 객체가 아닙니다`);
    kinds.push(q.kind);
    if (!oneOf(QUIZ_KINDS, q.kind)) errs.push(`${qp}.kind는 situation·misconception·apply 중 하나여야 합니다`);
    if (!isFilled(q.q)) errs.push(`${qp}.q가 비어 있습니다`);
    if (!isStrArr(q.choices)) errs.push(`${qp}.choices는 문자열 배열이어야 합니다`);
    else {
      const ch = q.choices;
      if (ch.length < 3 || ch.length > 4) errs.push(`${qp}: 보기는 3~4개여야 합니다(지금 ${ch.length}개)`);
      if (!ch.every(isFilled)) errs.push(`${qp}: 빈 보기가 있습니다`);
      const norm = ch.map((s) => s.trim());
      if (new Set(norm).size !== norm.length) errs.push(`${qp}: 중복 보기가 있습니다`);
      for (const ban of BANNED_CHOICES)
        if (norm.some((s) => s.replace(/\s/g, '').includes(ban.replace(/\s/g, ''))))
          errs.push(`${qp}: '${ban}' 보기는 쓸 수 없습니다`);
      if (!isInt(q.answer) || q.answer < 0 || q.answer >= ch.length)
        errs.push(`${qp}.answer는 0 이상 ${ch.length} 미만 정수여야 합니다(0부터 셈)`);
    }
    if (!isStr(q.why) || q.why.trim().length < WHY_MIN_LENGTH)
      errs.push(`${qp}.why는 ${WHY_MIN_LENGTH}자 이상이어야 합니다(정답 이유 + 매력적인 오답이 틀린 이유)`);
  });
  for (const k of QUIZ_KINDS) {
    const n = kinds.filter((x) => x === k).length;
    // 옛 형식: 세 종류 하나씩. 새 형식: 종류마다 많아야 1개, 상황 판단은 꼭 1개.
    if (v2 ? n > 1 || (k === 'situation' && n !== 1) : n !== 1)
      errs.push(`${p}: kind '${k}'는 ${v2 && k !== 'situation' ? '많아야 1개' : '정확히 1개'}여야 합니다(지금 ${n}개)`);
  }
}
