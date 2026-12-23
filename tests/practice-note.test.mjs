import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { practiceNeedsNote, practiceNoteReasons, sharedPracticeUnverified } from '../lib/practice-note.ts';
import { aiPlanUnverified } from '../lib/lesson-page.ts';
import { parseAiQuery } from '../lib/lesson-view.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import { expectedPracticeBlocks, goPlanPendingExpected, planPendingExpected } from '../scripts/screens/checks.mjs';

const read = (p) => JSON.parse(readFileSync(new URL('../content/' + p, import.meta.url), 'utf8'));
const providers = read('providers.json');
const T = 'TODO(확인 필요)';
// 고정 예시: 이름 TODO(a-todo)·모두 확인(a-ok)·이름은 확인됐고 설명에만 TODO(a-desc)
const FREE = [
  { id: 'free', label: '무료', paid: false, desc: '무료예요.' },
  { id: 'unknown', label: '잘 모르겠음', paid: false, desc: '무료로 봐요.' },
];
const FIXED = [
  {
    ai: 'chatgpt',
    plans: [
      ...FREE,
      { id: 'a-todo', label: `이름A ${T}`, paid: true, desc: '설명이에요.' },
      { id: 'a-ok', label: '이름B', paid: true, desc: '설명이에요.' },
      { id: 'a-desc', label: '이름C', paid: true, desc: `설명이에요. ${T}` },
    ],
  },
  { ai: 'claude', plans: FREE },
  { ai: 'gemini', plans: FREE },
  { ai: 'none', plans: [] },
];

test('TODO 없는 블록은 안내 이유 없음', () => {
  const item = { block: { steps: ['열어요.'], prompt: '안녕' } };
  assert.deepEqual(practiceNoteReasons(item, false), []);
  assert.equal(practiceNeedsNote(item, false), false);
});

test('단계·프롬프트·무료 대안의 TODO는 content, 제목 요금제는 plan', () => {
  assert.deepEqual(practiceNoteReasons({ block: { steps: ['열어요. (위치: ' + T + ')'] } }, false), ['content']);
  assert.deepEqual(practiceNoteReasons({ block: { steps: [], prompt: '쓰기 (' + T + ')' } }, false), ['content']);
  assert.deepEqual(practiceNoteReasons({ block: { steps: [] }, freeAlt: '대신 해요 ' + T }, false), ['content']);
  assert.deepEqual(practiceNoteReasons({ block: { steps: ['열어요.'] } }, true), ['plan']);
  assert.deepEqual(practiceNoteReasons({ block: { steps: [T] } }, true), ['content', 'plan']);
  assert.equal(practiceNeedsNote({ block: { steps: ['열어요.'] } }, true), true);
});

test('본문에 TODO 없이 제목 요금제만 확인 안 됨 → plan 한 번, 확인된 요금제면 없음', () => {
  const block = { block: { steps: ['열어요.'], prompt: '안녕' }, freeAlt: '대신 해요.' };
  const todo = parseAiQuery('chatgpt:a-todo', FIXED);
  assert.deepEqual(practiceNoteReasons(block, aiPlanUnverified(todo, FIXED, 'chatgpt')), ['plan']);
  assert.equal(practiceNeedsNote(block, aiPlanUnverified(todo, FIXED, 'chatgpt')), true);
  // 이름이 확인됐으면 설명에만 TODO가 있어도 plan 이유가 없어요
  for (const id of ['free', 'a-ok', 'a-desc']) {
    const prof = parseAiQuery(`chatgpt:${id}`, FIXED);
    assert.deepEqual(practiceNoteReasons(block, aiPlanUnverified(prof, FIXED, 'chatgpt')), [], id);
    assert.equal(practiceNeedsNote(block, aiPlanUnverified(prof, FIXED, 'chatgpt')), false, id);
  }
});

test('expectedPracticeBlocks: 이름이 확인 안 된 요금제 제목은 plan 이유를 더한다(고정 예시)', () => {
  const lesson = read('lessons/1/1-1.json');
  const blocks = expectedPracticeBlocks(lesson, 'beginner', 'chatgpt:a-todo', FIXED);
  assert.equal(blocks[0].title, 'ChatGPT 이름A');
  assert.ok(blocks[0].reasons.split(' ').includes('plan'));
  for (const id of ['free', 'a-ok', 'a-desc']) {
    const b = expectedPracticeBlocks(lesson, 'beginner', `chatgpt:${id}`, FIXED);
    assert.ok(!(b[0].reasons ?? '').includes('plan'), id);
  }
});

test('expectedPracticeBlocks: 실제 providers.json — plan 이유는 고른 요금제 이름의 TODO 여부와 같다', () => {
  const lesson = read('lessons/1/1-1.json');
  for (const pv of providers)
    for (const pl of pv.plans) {
      if (pv.ai !== 'chatgpt') continue;
      const b = expectedPracticeBlocks(lesson, 'beginner', `chatgpt:${pl.id}`, providers);
      assert.equal((b[0].reasons ?? '').split(' ').includes('plan'), pl.label.includes(T), pl.id);
      assert.ok(!b[0].title.includes('TODO'), pl.id);
    }
});

test('화면 검사 기대값(planPendingExpected·goPlanPendingExpected)은 이름(label)의 TODO만 본다', () => {
  const mk = (goLabel, goDesc) => [
    { ai: 'chatgpt', plans: [{ id: 'free', label: '무료', paid: false, desc: '무료예요.' }, { id: 'go', label: goLabel, paid: true, desc: goDesc }] },
    { ai: 'gemini', plans: [{ id: 'free', label: '무료', paid: false, desc: '무료예요.' }] },
  ];
  const cases = [
    [mk(`Go ${T}`, '설명이에요.'), true, true],
    [mk('Go', '설명이에요.'), false, false],
    [mk('Go', `설명이에요. ${T}`), false, false],
  ];
  for (const [p, want] of cases.map(([p, a]) => [p, a])) {
    assert.equal(planPendingExpected(p, 'chatgpt'), want);
    assert.equal(goPlanPendingExpected(p), want);
    assert.equal(planPendingExpected(p, 'gemini'), false);
    assert.equal(planPendingExpected(p, 'none'), false);
  }
  // 실제 파일도 같은 계산(TODO가 지워져도 통과)
  for (const ai of ['chatgpt', 'claude', 'gemini'])
    assert.equal(planPendingExpected(providers, ai), providers.find((p) => p.ai === ai).plans.some((pl) => pl.label.includes(T)));
});

test('3-4 AI별 차이 블록: 기능 이름·위치 TODO가 note에만 있어도 content (지워도 통과)', () => {
  // 메모리·프로젝트의 AI별 이름·위치·무료 여부는 실습 byAi.<AI>.note에 TODO로 남길 수 있어요.
  // 실제 파일이 지금 TODO를 가졌는지(has)에 따라 기대값을 계산하므로 TODO가 지워져도 통과해요.
  const lesson = read('lessons/3/3-4.json');
  const levels = ['beginner0', 'beginner', 'intermediate', 'advanced'];
  for (const ai of ['chatgpt', 'claude', 'gemini']) {
    const b = lesson.practice.byAi[ai];
    const has = b.note.includes(T);
    assert.equal(practiceNeedsNote({ block: { steps: [], note: b.note } }, false), has, ai);
    for (const lv of levels) {
      const blocks = expectedPracticeBlocks(lesson, lv, `${ai}:free`, providers);
      assert.equal(blocks[0].noteCount, has ? 1 : 0, `${ai} ${lv}`);
      assert.equal((blocks[0].reasons ?? '').split(' ').includes('content'), has, `${ai} ${lv}`);
    }
    // note에서 TODO를 지운 사본
    const copy = structuredClone(lesson);
    copy.practice.byAi[ai].note = b.note.split(T).join('');
    const needs = practiceNeedsNote({ block: { steps: [], note: copy.practice.byAi[ai].note } }, false);
    assert.equal(needs, false, `${ai}: TODO 지운 note는 안내 필요 없음`);
    for (const lv of levels) {
      const blocks = expectedPracticeBlocks(copy, lv, `${ai}:free`, providers);
      assert.equal((blocks[0].reasons ?? '').split(' ').includes('content'), false, `${ai} ${lv} 사본`);
      assert.equal(blocks[0].noteCount, 0, `${ai} ${lv} 사본`);
    }
  }
});

test('ai=none: via 글자 포함, 블록은 하나', () => {
  const lesson = read('lessons/1/1-1.json');
  const blocks = expectedPracticeBlocks(lesson, 'beginner0', 'none', providers);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].ai, 'none');
  assert.ok(blocks[0].via && blocks[0].via.endsWith(UI_TEXT.lesson.via));
  assert.ok(!blocks[0].title.includes('TODO'));
});

test('여러 AI는 탭(practiceAis 순서) + 고른 블록 하나이고 via 없음, ai가 틀리면 빈 목록', () => {
  const lesson = read('lessons/1/1-3.json');
  const q = 'chatgpt:free,claude:free,gemini:free';
  const blocks = expectedPracticeBlocks(lesson, 'beginner', q, providers);
  assert.deepEqual(blocks.map((b) => b.ai), ['chatgpt']);
  assert.deepEqual(blocks[0].tabs, ['ChatGPT', 'Claude', 'Gemini']);
  assert.deepEqual(expectedPracticeBlocks(lesson, 'beginner', q, providers, 'gemini').map((b) => b.ai), ['gemini']);
  assert.ok(blocks.every((b) => b.via === null && (b.noteCount === 0 || b.noteCount === 1)));
  assert.deepEqual(expectedPracticeBlocks(lesson, 'beginner', 'chatgpt:free', providers)[0].tabs, []);
  assert.deepEqual(expectedPracticeBlocks(lesson, 'beginner', 'zzz', providers), []);
});

test('expectedPracticeBlocks: 실습이 없는 형식 3 레슨(2-1 개념 레슨)은 블록 0개(화면 검사가 멈추지 않음)', () => {
  const lesson = read('lessons/2/2-1.json');
  assert.equal(lesson.practice, undefined);
  for (const q of ['chatgpt:free,claude:free,gemini:free', 'none'])
    for (const lv of ['beginner0', 'beginner', 'intermediate', 'advanced'])
      assert.deepEqual(expectedPracticeBlocks(lesson, lv, q, providers), [], `${lv} ${q}`);
});

test('안내 문구에 화면 이름·위치, 기능, 한도가 모두 있고 해요체', () => {
  const n = UI_TEXT.lesson.unverifiedNote;
  assert.ok(n.includes('화면 이름·위치') && n.includes('기능') && n.includes('한도'));
  assert.match(n, /요\.$/);
});

test('새 형식 공통 단계·프롬프트의 TODO는 지우기 전에 잡아 공통 칸에 안내를 한 번 붙인다', () => {
  assert.equal(sharedPracticeUnverified(['열어요.'], '세 줄로 줄여 줘.'), false);
  assert.equal(sharedPracticeUnverified([], undefined), false);
  assert.equal(sharedPracticeUnverified(['파일 올리기 (' + T + ')'], undefined), true);
  assert.equal(sharedPracticeUnverified(['열어요.'], '줄여 줘 ' + T), true);
  // AI별 차이 블록이 비면 AI 블록 안내는 붙지 않아요 → 공통 칸이 따로 확인해야 해요
  assert.deepEqual(practiceNoteReasons({ block: { steps: [] } }, false), []);
  // 실제 렌더 순서·표시 횟수는 tests/practice-section.test.mjs가 PracticeSectionView를 그려 확인해요.
});
