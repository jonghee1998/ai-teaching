import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { AI_IDS, LEVELS } from '../lib/curriculum.ts';
import { canDo, practiceAis } from '../lib/providers.ts';
import {
  parseLevel,
  parseAiQuery,
  formatAiQuery,
  levelView,
  practiceView,
  lessonNeighbors,
  LEVEL_OPTIONS,
  UNSURE_LEVEL,
  AI_OPTIONS,
} from '../lib/lesson-view.ts';

const root = new URL('../content/', import.meta.url);
const readJson = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const PROVIDERS = readJson('providers.json');
const CURRICULUM = readJson('curriculum.json');

const LESSONS = [];
for (const dir of readdirSync(new URL('lessons/', root))) {
  for (const f of readdirSync(new URL(`lessons/${dir}/`, root))) {
    if (f.endsWith('.json')) LESSONS.push(readJson(`lessons/${dir}/${f}`));
  }
}

test('content: 1~3모듈 레슨 13개, 커리큘럼 모듈 10개', () => {
  assert.equal(LESSONS.filter((l) => /^[123]-/.test(l.id)).length, 13);
  assert.equal(CURRICULUM.length, 10);
});

test('levelView: 모든 레슨 × 4수준에서 lede·body가 수준끼리 서로 다르다', () => {
  const problems = [];
  for (const lesson of LESSONS) {
    const views = LEVELS.map((lv) => [lv, levelView(lesson, lv)]);
    for (const [lv, v] of views) {
      const c = lesson.byLevel[lv];
      assert.equal(v.lede, c.explain[0]);
      assert.deepEqual(v.body, c.explain.slice(1));
      assert.equal(v.misconception, c.misconception);
      assert.equal(v.quiz, c.quiz);
      assert.equal(v.practice, c.practice);
      assert.ok(v.lede.trim().length > 0, `${lesson.id} ${lv}: lede가 비어 있음`);
    }
    for (let i = 0; i < views.length; i++) {
      for (let j = i + 1; j < views.length; j++) {
        const [a, va] = views[i];
        const [b, vb] = views[j];
        if (va.lede === vb.lede) problems.push(`${lesson.id}: ${a}·${b} lede 같음`);
        if (JSON.stringify(va.body) === JSON.stringify(vb.body)) problems.push(`${lesson.id}: ${a}·${b} body 같음`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test('parseLevel: 아는 값은 그대로, 없거나 모르는 값은 beginner0', () => {
  for (const lv of LEVELS) assert.equal(parseLevel(lv), lv);
  for (const x of [undefined, null, '', 'expert', 'BEGINNER', 3, ['beginner']]) assert.equal(parseLevel(x), 'beginner0');
});

test('parseAiQuery: 정상 입력', () => {
  assert.deepEqual(parseAiQuery('chatgpt:free,claude:pro', PROVIDERS), {
    ais: [
      { ai: 'chatgpt', plan: 'free' },
      { ai: 'claude', plan: 'pro' },
    ],
  });
  assert.deepEqual(parseAiQuery('none', PROVIDERS), { ais: [{ ai: 'none' }] });
  assert.deepEqual(parseAiQuery('gemini:unknown', PROVIDERS), { ais: [{ ai: 'gemini', plan: 'unknown' }] });
});

test('parseAiQuery: 잘못된 입력은 null', () => {
  for (const s of [
    undefined,
    null,
    '',
    'none,chatgpt:free', // none과 다른 AI 같이
    'chatgpt:free,none',
    'chatgpt:gold', // 없는 요금제
    'claude:ai-pro', // 다른 AI의 요금제
    'chatgpt:free,chatgpt:plus', // 중복
    'none,none',
    'chatgpt', // 요금제 없음
    'none:free', // none에 요금제
    'copilot:free', // 모르는 AI
    'chatgpt:free:x',
    'chatgpt:free,',
  ]) {
    assert.equal(parseAiQuery(s, PROVIDERS), null, `null이어야 함: ${String(s)}`);
  }
});

test('formatAiQuery ↔ parseAiQuery 왕복', () => {
  for (const s of ['chatgpt:free,claude:pro', 'none', 'gemini:ai-pro', 'claude:max,gemini:free,chatgpt:plus']) {
    const p = parseAiQuery(s, PROVIDERS);
    assert.ok(p, s);
    assert.equal(formatAiQuery(p), s);
    assert.deepEqual(parseAiQuery(formatAiQuery(p), PROVIDERS), p);
  }
});

test('practiceView: profile이 null이면 빈 목록', () => {
  for (const lesson of LESSONS) {
    assert.deepEqual(practiceView(lesson.byLevel.beginner0.practice, null, PROVIDERS), []);
  }
});

test('practiceView: practiceAis 순서·canDo 결과와 일치(실제 레슨)', () => {
  const queries = ['chatgpt:free,claude:pro', 'claude:free,gemini:ai-pro,chatgpt:unknown', 'none', 'gemini:free'];
  for (const lesson of LESSONS) {
    for (const lv of LEVELS) {
      const practice = lesson.byLevel[lv].practice;
      for (const q of queries) {
        const profile = parseAiQuery(q, PROVIDERS);
        const items = practiceView(practice, profile, PROVIDERS);
        assert.deepEqual(
          items.map((x) => x.ai),
          practiceAis(profile, PROVIDERS),
        );
        for (const it of items) {
          const ok = canDo(profile, practice, it.ai, PROVIDERS);
          assert.equal(it.canDo, ok);
          assert.equal(it.block, practice.byAi[it.ai]);
          if (ok) assert.ok(!('freeAlt' in it), `${lesson.id} ${lv} ${it.ai}: 되는 실습에 freeAlt`);
          else assert.equal(it.freeAlt, practice.freeAlt);
        }
      }
    }
  }
});

test('practiceView: 무료 요금제 + minPlan paid면 freeAlt 포함, 유료면 없음', () => {
  const base = LESSONS[0].byLevel.beginner0.practice;
  const paid = { ...JSON.parse(JSON.stringify(base)), minPlan: 'paid', freeAlt: '가짜 무료 대안' };
  const items = practiceView(paid, parseAiQuery('claude:pro,chatgpt:free', PROVIDERS), PROVIDERS);
  assert.deepEqual(
    items.map((x) => [x.ai, x.canDo, x.freeAlt]),
    [
      ['claude', true, undefined],
      ['chatgpt', false, '가짜 무료 대안'],
    ],
  );
  assert.ok(!('freeAlt' in items[0]));
  const none = practiceView(paid, parseAiQuery('none', PROVIDERS), PROVIDERS);
  assert.deepEqual(
    none.map((x) => [x.ai, x.canDo, x.freeAlt]),
    [['none', false, '가짜 무료 대안']],
  );
});

test('lessonNeighbors: 이전·다음 id', () => {
  const ids = ['1-1', '1-2', '1-3'];
  assert.deepEqual(lessonNeighbors(ids, '1-1'), { prev: null, next: '1-2' });
  assert.deepEqual(lessonNeighbors(ids, '1-2'), { prev: '1-1', next: '1-3' });
  assert.deepEqual(lessonNeighbors(ids, '1-3'), { prev: '1-2', next: null });
  assert.deepEqual(lessonNeighbors(ids, '9-9'), { prev: null, next: null });
});

test('설문 선택지: 수준 4개·AI 4개·잘 모르겠어요', () => {
  assert.equal(LEVEL_OPTIONS.length, 4);
  assert.deepEqual(
    LEVEL_OPTIONS.map((o) => o.value),
    [...LEVELS],
  );
  for (const o of LEVEL_OPTIONS) {
    assert.ok(o.label.trim() && o.who.trim(), `${o.value} 문구 비어 있음`);
  }
  assert.equal(new Set(LEVEL_OPTIONS.map((o) => o.label)).size, 4);
  assert.equal(UNSURE_LEVEL.value, 'beginner0');
  assert.equal(UNSURE_LEVEL.label, '잘 모르겠어요');
  assert.equal(AI_OPTIONS.length, 4);
  assert.deepEqual(
    AI_OPTIONS.map((o) => o.value),
    [...AI_IDS],
  );
  assert.deepEqual(
    AI_OPTIONS.map((o) => o.label),
    ['ChatGPT', 'Claude', 'Gemini', '안 써봄'],
  );
});
