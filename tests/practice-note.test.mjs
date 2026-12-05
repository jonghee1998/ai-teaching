import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { practiceNeedsNote, practiceNoteReasons, sharedPracticeUnverified } from '../lib/practice-note.ts';
import { aiPlanUnverified } from '../lib/lesson-page.ts';
import { parseAiQuery } from '../lib/lesson-view.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import { expectedPracticeBlocks } from '../scripts/screens/checks.mjs';

const read = (p) => JSON.parse(readFileSync(new URL('../content/' + p, import.meta.url), 'utf8'));
const providers = read('providers.json');
const T = 'TODO(확인 필요)';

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
  const go = parseAiQuery('chatgpt:go', providers);
  assert.deepEqual(practiceNoteReasons(block, aiPlanUnverified(go, providers, 'chatgpt')), ['plan']);
  assert.equal(practiceNeedsNote(block, aiPlanUnverified(go, providers, 'chatgpt')), true);
  const free = parseAiQuery('chatgpt:free', providers);
  assert.deepEqual(practiceNoteReasons(block, aiPlanUnverified(free, providers, 'chatgpt')), []);
  assert.equal(practiceNeedsNote(block, aiPlanUnverified(free, providers, 'chatgpt')), false);
});

test('expectedPracticeBlocks: 확인 안 된 요금제 제목은 plan 이유를 더한다', () => {
  const lesson = read('lessons/1/1-1.json');
  const blocks = expectedPracticeBlocks(lesson, 'beginner', 'chatgpt:go', providers);
  assert.equal(blocks[0].title, 'ChatGPT Go');
  assert.ok(blocks[0].reasons.split(' ').includes('plan'));
  const free = expectedPracticeBlocks(lesson, 'beginner', 'chatgpt:free', providers);
  assert.ok(!(free[0].reasons ?? '').includes('plan'));
});

test('3-5 chatgpt 블록: 기능·한도 TODO만 있는 단계도 content', () => {
  const lesson = read('lessons/3/3-5.json');
  const found = [];
  for (const lv of ['beginner0', 'beginner', 'intermediate', 'advanced']) {
    const b = lesson.byLevel[lv].practice.byAi.chatgpt;
    if (b.steps.some((s) => s.includes('무료 요금제에서 고를 수 있는지') || s.includes('한도를 세는 방식'))) {
      found.push(lv);
      assert.equal(practiceNeedsNote({ block: b }, false), true);
      const blocks = expectedPracticeBlocks(lesson, lv, 'chatgpt:free', providers);
      assert.equal(blocks[0].noteCount, 1);
      assert.equal(blocks[0].reasons, 'content');
    }
  }
  assert.ok(found.length > 0);
});

test('ai=none: via 글자 포함, 블록은 하나', () => {
  const lesson = read('lessons/1/1-1.json');
  const blocks = expectedPracticeBlocks(lesson, 'beginner0', 'none', providers);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].ai, 'none');
  assert.ok(blocks[0].via && blocks[0].via.endsWith(UI_TEXT.lesson.via));
  assert.ok(!blocks[0].title.includes('TODO'));
});

test('여러 AI는 practiceAis 순서이고 via 없음, ai가 틀리면 빈 목록', () => {
  const lesson = read('lessons/1/1-3.json');
  const blocks = expectedPracticeBlocks(lesson, 'beginner', 'chatgpt:free,claude:free,gemini:free', providers);
  assert.deepEqual(blocks.map((b) => b.ai), ['chatgpt', 'claude', 'gemini']);
  assert.ok(blocks.every((b) => b.via === null && (b.noteCount === 0 || b.noteCount === 1)));
  assert.deepEqual(expectedPracticeBlocks(lesson, 'beginner', 'zzz', providers), []);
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
  const body = readFileSync(new URL('../app/learn/[lesson]/LessonBody.tsx', import.meta.url), 'utf8');
  const common = body.slice(body.indexOf('function CommonSteps'), body.indexOf('function PracticeSection'));
  assert.ok(common.includes('sharedPracticeUnverified(steps, prompt)'), 'CommonSteps가 원본 문자열로 TODO를 확인');
  assert.ok(common.indexOf('sharedPracticeUnverified') < common.indexOf('steps.map(u)'), 'TODO 확인이 표시 지우기보다 먼저');
  assert.match(common, /pr-unverified[\s\S]*t\.unverifiedNote/);
});
