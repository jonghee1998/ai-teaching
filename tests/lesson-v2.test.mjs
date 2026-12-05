// 새 형식(format 2) 레슨: 스키마(validateLesson)·분량과 금지 표현 검사(lib/lesson-style.ts)·화면 계산(aiBlockOf·canDo).
// 실제 레슨 중 새 형식에만 분량·금지 표현 검사를 적용하고, 옛 형식은 건너뛰는지도 확인해요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, isPracticeV2, validateLesson } from '../lib/curriculum.ts';
import {
  BANNED_METAPHORS,
  EXPLAIN_MAX_PARAGRAPHS,
  PARAGRAPH_MAX_SENTENCES,
  bannedWordsIn,
  isV2Lesson,
  lessonStyleProblems,
  splitSentences,
} from '../lib/lesson-style.ts';
import { aiBlockOf, practiceView } from '../lib/lesson-view.ts';
import { canDo } from '../lib/providers.ts';
import { glossaryIds } from '../lib/glossary.ts';
import { loadIconNames } from './helpers/icons.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GLOSSARY = new Set(['server']);
const ICONS = loadIconNames();
const PROVIDERS = JSON.parse(readFileSync(join(ROOT, 'content', 'providers.json'), 'utf8'));

const WHY_OK = '정답은 레슨에서 본 장면과 맞기 때문이에요. 가장 그럴듯한 오답은 내 기기 탓으로 보지만, 실제로는 멀리 있는 컴퓨터 쪽 사정이라 틀려요.';

// ---------- 정상 가짜 새 형식 레슨 ----------
function level(lv) {
  return {
    explain: ['회사 공유 폴더에서 파일을 못 찾은 적이 있을 거예요. 파일은 있는데 위치를 모를 뿐이에요.', '폴더는 파일을 묶어 두는 곳이에요.'],
    misconception: 'AI가 내 컴퓨터 파일을 알아서 본다고 생각하기 쉬워요. 실제로는 내가 골라 올려야 봐요.',
    practice: {
      steps: ['아래 프롬프트를 붙여 넣고 보내요.', '답을 레슨 설명과 비교해요.'],
      prompt: '컴퓨터의 파일과 폴더 차이를 세 줄로 설명해 줘.',
      check: '답에서 파일과 폴더의 차이가 레슨 설명과 같은지 봐요.',
      ...(lv === 'advanced' ? { selfCheck: ['차이를 한 문장으로 말할 수 있다', '예외를 하나 들 수 있다'] } : {}),
      minPlan: 'free',
      load: 'light',
      byAi: { none: { via: 'chatgpt', steps: ['가짜 가입 단계'] } },
    },
    quiz: [
      { kind: 'situation', q: '상황 문제?', choices: ['가', '나', '다'], answer: 0, why: WHY_OK },
      { kind: 'misconception', q: '오해 문제?', choices: ['가', '나', '다'], answer: 1, why: WHY_OK },
      { kind: 'apply', q: '적용 문제?', choices: ['가', '나', '다'], answer: 2, why: WHY_OK },
    ],
  };
}

function goodV2() {
  return {
    format: 2,
    id: '1-1',
    module: 1,
    title: '가짜 새 형식 레슨',
    summary: ['첫 줄이에요.', '둘째 줄이에요.', '셋째 줄이에요.'],
    byLevel: Object.fromEntries(LEVELS.map((lv) => [lv, level(lv)])),
    terms: ['server'],
  };
}

const errorsOf = (mutate) => {
  const l = goodV2();
  mutate(l);
  return validateLesson(l, GLOSSARY, ICONS);
};
const hasError = (errs, re) => assert.ok(errs.some((e) => re.test(e)), `기대 오류 ${re} 없음:\n${errs.join('\n')}`);

// ---------- 스키마 ----------
test('새 형식: 도식·common·material·byAi 없이도 통과한다', () => {
  const l = goodV2();
  for (const lv of LEVELS) delete l.byLevel[lv].practice.byAi;
  assert.deepEqual(validateLesson(l, GLOSSARY, ICONS), []);
  assert.deepEqual(validateLesson(goodV2(), GLOSSARY, ICONS), []);
});

test('새 형식: 공통 steps가 없거나 비면 오류', () => {
  hasError(errorsOf((l) => delete l.byLevel.beginner.practice.steps), /practice\.steps/);
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.steps = [])), /practice\.steps/);
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.steps = ['  '])), /practice\.steps/);
});

test('새 형식: check는 여전히 필수, 숙련자 selfCheck 2개 이상', () => {
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.check = '')), /check/);
  hasError(errorsOf((l) => delete l.byLevel.advanced.practice.selfCheck), /selfCheck/);
});

test('새 형식: AI별 블록에 prompt·check를 다시 쓰면 오류(공통은 한 번만)', () => {
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.chatgpt = { note: 'ChatGPT 앱', prompt: '복사' })), /byAi\.chatgpt\.prompt/);
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.claude = { check: '복사' })), /byAi\.claude\.check/);
});

test('새 형식: 차이가 없는 빈 블록·모르는 AI·none 밖 via는 오류', () => {
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.gemini = {})), /byAi\.gemini: 다른 점이 없으면/);
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.copilot = { note: 'x' })), /모르는 AI 'copilot'/);
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.claude = { via: 'gemini' })), /byAi\.claude\.via/);
});

test('새 형식: paidOnly 블록이 있으면 freeAlt 필요, via AI가 paidOnly면 none.paidOnly 필요', () => {
  hasError(errorsOf((l) => (l.byLevel.beginner.practice.byAi.claude = { paidOnly: true, note: '유료 기능' })), /freeAlt/);
  hasError(
    errorsOf((l) => {
      const p = l.byLevel.beginner.practice;
      p.byAi.chatgpt = { paidOnly: true };
      p.freeAlt = '무료 대안';
    }),
    /none\.paidOnly/,
  );
});

test('format 값은 2이거나 없어야 하고, 옛 형식 실습에 공통 steps를 쓰면 오류', () => {
  hasError(errorsOf((l) => (l.format = 3)), /format/);
  const legacy = goodV2();
  delete legacy.format;
  hasError(validateLesson(legacy, GLOSSARY, ICONS), /새 형식\(format 2\) 레슨에서만/);
});

test('isPracticeV2는 공통 steps가 있는 실습만 새 형식으로 본다', () => {
  assert.equal(isPracticeV2(goodV2().byLevel.beginner.practice), true);
  assert.equal(isPracticeV2({ common: 'x', check: 'y', minPlan: 'free', load: 'light', byAi: {} }), false);
});

// ---------- 화면 계산 ----------
test('aiBlockOf: 새 형식은 차이 블록만(공통 prompt는 넣지 않음), 없으면 빈 블록', () => {
  const p = goodV2().byLevel.beginner.practice;
  p.byAi.claude = { note: 'Claude에서는 이름이 달라요.' };
  assert.deepEqual(aiBlockOf(p, 'chatgpt'), { steps: [] });
  assert.deepEqual(aiBlockOf(p, 'claude'), { steps: [], note: 'Claude에서는 이름이 달라요.' });
  assert.deepEqual(aiBlockOf(p, 'none'), { steps: ['가짜 가입 단계'], via: 'chatgpt' });
});

test('canDo: 새 형식에서 none.via가 없으면 무료이고 paidOnly 블록이 없을 때만 true', () => {
  const p = goodV2().byLevel.beginner.practice;
  delete p.byAi;
  const none = { ais: [{ ai: 'none' }] };
  assert.equal(canDo(none, p, 'none', PROVIDERS), true);
  assert.equal(canDo(none, { ...p, byAi: { claude: { paidOnly: true } } }, 'none', PROVIDERS), false);
  assert.equal(canDo(none, { ...p, minPlan: 'paid' }, 'none', PROVIDERS), false);
  const free = { ais: [{ ai: 'claude', plan: 'free' }] };
  assert.equal(canDo(free, { ...p, byAi: { claude: { paidOnly: true } } }, 'claude', PROVIDERS), false);
  assert.equal(canDo(free, p, 'claude', PROVIDERS), true);
});

test('practiceView: 새 형식도 내 AI 순서대로 블록을 만든다', () => {
  const p = goodV2().byLevel.beginner.practice;
  const items = practiceView(p, { ais: [{ ai: 'gemini', plan: 'free' }, { ai: 'chatgpt', plan: 'free' }] }, PROVIDERS);
  assert.deepEqual(items.map((i) => i.ai), ['gemini', 'chatgpt']);
  assert.ok(items.every((i) => i.canDo && i.block.steps.length === 0));
});

// ---------- 분량·금지 표현 ----------
test('splitSentences: 마침표·물음표 뒤 공백으로 나누고, 따옴표 안은 나누지 않는다', () => {
  assert.deepEqual(splitSentences('첫 문장이에요. 둘째예요? 셋째요.'), ['첫 문장이에요.', '둘째예요?', '셋째요.']);
  assert.deepEqual(splitSentences("'저장.'이라고 써요."), ["'저장.'이라고 써요."]);
});

test('정상 가짜 새 형식 레슨은 분량·금지 표현 검사를 통과한다', () => {
  assert.deepEqual(lessonStyleProblems(goodV2()), []);
});

const styleOf = (mutate) => {
  const l = goodV2();
  mutate(l);
  return lessonStyleProblems(l);
};
const hasProblem = (probs, re) => assert.ok(probs.some((e) => re.test(e)), `기대 문제 ${re} 없음:\n${probs.join('\n')}`);

test(`문단이 ${EXPLAIN_MAX_PARAGRAPHS}개를 넘거나 문단에 문장이 ${PARAGRAPH_MAX_SENTENCES}개를 넘으면 잡는다`, () => {
  hasProblem(styleOf((l) => (l.byLevel.beginner.explain = ['가.', '나.', '다.', '라.', '마.'])), /beginner\.explain: 문단 5개/);
  hasProblem(styleOf((l) => (l.byLevel.intermediate.explain = ['하나예요. 둘이에요. 셋이에요.'])), /intermediate\.explain\[0\]: 문장 3개/);
});

test('이모지·느낌표·금지 비유·과한 칭찬·볼까요 남발을 잡는다', () => {
  hasProblem(styleOf((l) => (l.byLevel.beginner.misconception += ' 😊')), /misconception: 이모지/);
  hasProblem(styleOf((l) => (l.summary[0] = '정말 쉬워요!')), /'!' 1개/);
  hasProblem(styleOf((l) => (l.byLevel.beginner0.explain[1] = '컴퓨터는 서랍장이에요.')), /금지 표현 '서랍장'/);
  hasProblem(styleOf((l) => (l.byLevel.beginner0.practice.prompt = '서랍장에 비유해 줘.')), /prompt: 금지 표현 '서랍장'/);
  hasProblem(styleOf((l) => (l.byLevel.beginner.practice.check = '잘 됐다면 대단해요.')), /금지 표현 '대단해요'/);
  hasProblem(
    styleOf((l) => (l.byLevel.beginner.practice.steps = ['열어 볼까요?', '보내 볼까요?'])),
    /beginner: '볼까요\?' 2번/,
  );
});

test("금지 단어를 품은 다른 낱말(자동화·운동화 등)은 잡지 않고, 따로 쓴 '동화'는 잡는다", () => {
  assert.deepEqual(bannedWordsIn('반복 업무를 자동화해요.'), []);
  assert.deepEqual(bannedWordsIn('수동화된 절차와 운동화 재고 표'), []);
  assert.deepEqual(styleOf((l) => (l.byLevel.beginner0.explain[1] = '반복 업무를 자동화해요.')), []);
  assert.deepEqual(bannedWordsIn('동화 속 이야기처럼 들려요.'), ['동화']);
  // 예외 낱말과 금지 단어가 한 문장에 같이 있어도 금지 단어는 잡아요
  hasProblem(styleOf((l) => (l.byLevel.beginner0.explain[1] = '자동화는 동화 같아요.')), /금지 표현 '동화'/);
});

test('프롬프트·예시 자료 속 느낌표는 세지 않는다', () => {
  assert.deepEqual(
    styleOf((l) => {
      l.byLevel.beginner.practice.prompt = '급해! 세 줄로 줄여 줘.';
      l.byLevel.beginner.practice.material = '지어낸 공지: 오늘 회의 취소!';
    }),
    [],
  );
});

test('옛 형식 레슨은 검사하지 않는다(빈 결과)', () => {
  const l = goodV2();
  delete l.format;
  l.byLevel.beginner.explain = ['서랍장이에요!', '둘.', '셋.', '넷.', '다섯.'];
  assert.equal(isV2Lesson(l), false);
  assert.deepEqual(lessonStyleProblems(l), []);
  assert.ok(BANNED_METAPHORS.includes('서랍장'));
});

// ---------- 실제 레슨 ----------
function listJson(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listJson(p));
    else if (e.name.endsWith('.json')) out.push(p);
  }
  return out.sort();
}
const REAL = listJson(join(ROOT, 'content', 'lessons')).map((p) => JSON.parse(readFileSync(p, 'utf8')));
const REAL_GLOSSARY = glossaryIds(JSON.parse(readFileSync(join(ROOT, 'content', 'glossary.json'), 'utf8')));

test('실제 새 형식 레슨은 분량·금지 표현 검사를 통과한다(옛 형식은 대상 아님)', () => {
  const v2 = REAL.filter(isV2Lesson);
  assert.deepEqual(v2.flatMap(lessonStyleProblems), []);
  // 옛 형식은 검사 대상이 아니므로 언제나 빈 결과
  for (const l of REAL.filter((x) => !isV2Lesson(x))) assert.deepEqual(lessonStyleProblems(l), []);
});

test('새 형식은 1장부터 옮겨요: 2~10장 레슨은 아직 옛 형식이고 validateLesson을 그대로 통과한다', () => {
  const later = REAL.filter((l) => l.module >= 2);
  assert.ok(later.length > 0);
  for (const l of later) {
    assert.equal(l.format, undefined, `${l.id}: 2~10장은 개편 전까지 옛 형식`);
    assert.deepEqual(validateLesson(l, REAL_GLOSSARY, ICONS), []);
  }
});
