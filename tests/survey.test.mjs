import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { formatAiQuery, parseAiQuery, parseLevel } from '../lib/lesson-view.ts';
import { toggleAi, plansFor, planDisplayLabel, surveyProfile, surveyHref, FIRST_LESSON_ID } from '../lib/survey.ts';
import { firstLessonByModule, plainText } from '../lib/home.ts';

const root = new URL('../content/', import.meta.url);
const PROVIDERS = JSON.parse(readFileSync(new URL('providers.json', root), 'utf8'));

test('toggleAi: 여러 개 고르기, 순서는 AI_IDS 순서', () => {
  assert.deepEqual(toggleAi([], 'gemini'), ['gemini']);
  assert.deepEqual(toggleAi(['gemini'], 'chatgpt'), ['chatgpt', 'gemini']);
  assert.deepEqual(toggleAi(['chatgpt', 'gemini'], 'chatgpt'), ['gemini']);
});

test("toggleAi: '안 써봄'은 단독", () => {
  assert.deepEqual(toggleAi(['chatgpt', 'claude'], 'none'), ['none']);
  assert.deepEqual(toggleAi(['none'], 'claude'), ['claude']);
  assert.deepEqual(toggleAi(['none'], 'none'), []);
});

test('plansFor: providers.json 요금제, 안 써봄은 빈 목록', () => {
  assert.ok(plansFor(PROVIDERS, 'chatgpt').some((p) => p.id === 'free'));
  assert.deepEqual(plansFor(PROVIDERS, 'none'), []);
});

test("planDisplayLabel: 확인 안 된 요금제의 'TODO(확인 필요)' 표시를 화면에서도 남긴다", () => {
  assert.equal(planDisplayLabel('Go TODO(확인 필요)'), 'Go TODO(확인 필요)');
  assert.equal(planDisplayLabel('  Google AI Pro   TODO(확인 필요) '), 'Google AI Pro TODO(확인 필요)');
  assert.equal(planDisplayLabel('무료'), '무료');
  for (const p of PROVIDERS)
    for (const pl of p.plans)
      assert.equal(planDisplayLabel(pl.label).includes('TODO(확인 필요)'), pl.label.includes('TODO(확인 필요)'), pl.label);
});

test('StartSurvey: 요금제 이름은 planDisplayLabel(pl.label)로 그린다(표시를 지우는 코드 없음)', () => {
  const src = readFileSync(new URL('../app/start/StartSurvey.tsx', import.meta.url), 'utf8');
  assert.ok(src.includes('planDisplayLabel(pl.label)'));
  assert.ok(!/TODO\\\(확인 필요\\\)/.test(src), 'StartSurvey에서 TODO 표시를 지우는 정규식이 없어야 함');
});

test('surveyProfile: 요금제를 다 골라야 Profile, 아니면 null', () => {
  assert.equal(surveyProfile([], {}, PROVIDERS), null);
  assert.equal(surveyProfile(['chatgpt', 'claude'], { chatgpt: 'free' }, PROVIDERS), null);
  assert.equal(surveyProfile(['chatgpt'], { chatgpt: 'no-such-plan' }, PROVIDERS), null);
  assert.deepEqual(surveyProfile(['chatgpt', 'claude'], { chatgpt: 'free', claude: 'pro' }, PROVIDERS), {
    ais: [
      { ai: 'chatgpt', plan: 'free' },
      { ai: 'claude', plan: 'pro' },
    ],
  });
  assert.deepEqual(surveyProfile(['none'], { chatgpt: 'free' }, PROVIDERS), { ais: [{ ai: 'none' }] });
});

test('surveyHref: /learn/1-1 주소, ai 값은 formatAiQuery 결과이고 다시 해석된다', () => {
  const profile = surveyProfile(['chatgpt', 'gemini'], { chatgpt: 'plus', gemini: 'unknown' }, PROVIDERS);
  const href = surveyHref('beginner', profile);
  const url = new URL(href, 'http://localhost');
  assert.equal(url.pathname, `/learn/${FIRST_LESSON_ID}`);
  assert.equal(url.searchParams.get('level'), 'beginner');
  assert.equal(url.searchParams.get('ai'), formatAiQuery(profile));
  assert.equal(parseLevel(url.searchParams.get('level')), 'beginner');
  assert.deepEqual(parseAiQuery(url.searchParams.get('ai'), PROVIDERS), profile);

  const none = new URL(surveyHref('beginner0', { ais: [{ ai: 'none' }] }), 'http://localhost');
  assert.equal(none.searchParams.get('ai'), 'none');
});

test('설문 완료 주소는 surveyHref로만 만든다(문자열 직접 조합 없음)', () => {
  const src = readFileSync(new URL('../app/start/StartSurvey.tsx', import.meta.url), 'utf8');
  assert.match(src, /surveyHref\(/);
  assert.ok(!/['"`]\/learn\//.test(src), 'StartSurvey.tsx에 /learn/ 주소를 직접 쓰지 않아요');
  const lib = readFileSync(new URL('../lib/survey.ts', import.meta.url), 'utf8');
  assert.match(lib, /formatAiQuery\(profile\)/);
});

test('firstLessonByModule: 모듈마다 숫자 순서로 첫 레슨', () => {
  const m = firstLessonByModule(['1-10', '1-2', '1-1', '3-5', '3-2', 'x', '2-1']);
  assert.equal(m.get(1), '1-1');
  assert.equal(m.get(2), '2-1');
  assert.equal(m.get(3), '3-2');
  assert.equal(m.has(4), false);

  const ids = [];
  for (const dir of readdirSync(new URL('lessons/', root))) {
    for (const f of readdirSync(new URL(`lessons/${dir}/`, root))) if (f.endsWith('.json')) ids.push(f.slice(0, -5));
  }
  const real = firstLessonByModule(ids);
  assert.deepEqual([...real.keys()].sort(), [1, 2, 3]);
  assert.equal(real.get(1), FIRST_LESSON_ID);
});

test('plainText: ** 굵게 표시를 뺀다', () => {
  assert.equal(plainText('도구 사용, **플러그인** 설치'), '도구 사용, 플러그인 설치');
});
