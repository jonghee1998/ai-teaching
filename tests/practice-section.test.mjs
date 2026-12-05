// 레슨 '실습' 칸을 실제로 렌더해(PracticeSectionView, LessonBody가 쓰는 그대로) 순서와 표시 횟수를 확인해요.
// - 새 형식: AI별 준비(가입 등) → 공통 단계 → 공통 프롬프트 → 확인할 것, 공통 실습은 AI 수와 관계없이 한 번
// - 공통 단계·프롬프트의 TODO(확인 필요)는 원문 표시를 숨기고 공통 안내를 한 번만
// - 옛 형식: AI 블록마다 자기 프롬프트, 공통 칸 없음
// 문장은 모두 지어낸 픽스처예요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PracticeSectionView } from '../app/learn/[lesson]/PracticeSectionView.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import { bareV2, goodV2 } from './helpers/lesson-v2.mjs';

const PROVIDERS = JSON.parse(readFileSync(new URL('../content/providers.json', import.meta.url), 'utf8'));
const T = 'TODO(확인 필요)';
const t = UI_TEXT.lesson;

/** 복사 상자 대신 표지를 남겨 위치를 찾기 쉽게 해요 */
const copy = (text, label, kind = 'prompt') => createElement('pre', { 'data-copy': kind, 'data-label': label }, text);
const render = (practice, profile) =>
  renderToStaticMarkup(
    createElement(PracticeSectionView, {
      practice,
      profile,
      providers: PROVIDERS,
      copy,
      noAiLink: createElement('a', { href: '/start' }, t.noAiLink),
    }),
  );
const count = (html, s) => html.split(s).length - 1;
/** 각 표지가 html에 한 번씩 있고 주어진 순서대로 나오는지 */
function assertOrder(html, marks) {
  const at = marks.map((m) => {
    assert.equal(count(html, m), 1, `'${m}'가 한 번이 아님:\n${html}`);
    return html.indexOf(m);
  });
  for (let i = 1; i < at.length; i++) assert.ok(at[i - 1] < at[i], `'${marks[i - 1]}' 다음에 '${marks[i]}'가 와야 해요:\n${html}`);
}

test('새 형식 + AI 안 써봄: 가입 단계 → 공통 단계 → 프롬프트 → 확인할 것, 공통 실습은 한 번', () => {
  const p = goodV2().byLevel.beginner.practice;
  const html = render(p, { ais: [{ ai: 'none' }] });
  assertOrder(html, [
    'class="pr-ai"',
    '가짜 가입 단계',
    'class="pr-common"',
    p.steps[0],
    p.steps[1],
    `data-copy="prompt" data-label="${t.promptLabel}"`,
    p.prompt,
    'class="pr-check"',
    p.check,
  ]);
  // AI 블록에는 프롬프트 복사 상자가 없어요(공통에서 한 번만)
  assert.equal(count(html, 'data-copy="prompt"'), 1);
  assert.equal(count(html, 'pr-unverified'), 0);
});

test('새 형식 + 여러 AI: AI 블록은 AI마다, 공통 단계·프롬프트는 모든 AI 블록 뒤에 한 번만', () => {
  const p = goodV2().byLevel.beginner.practice;
  p.byAi.claude = { note: 'Claude에서는 기능 이름이 달라요.' };
  const html = render(p, { ais: [{ ai: 'chatgpt', plan: 'free' }, { ai: 'claude', plan: 'free' }, { ai: 'gemini', plan: 'free' }] });
  assert.equal(count(html, 'class="pr-ai"'), 3);
  assert.equal(count(html, 'class="pr-common"'), 1);
  assert.equal(count(html, p.prompt), 1);
  assert.equal(count(html, p.steps[0]), 1);
  assert.ok(html.lastIndexOf('class="pr-ai"') < html.indexOf('class="pr-common"'), '모든 AI 블록이 공통 실습보다 먼저');
  assert.ok(html.indexOf('Claude에서는 기능 이름이 달라요.') < html.indexOf(p.steps[0]));
});

test('공통 단계와 프롬프트에 모두 TODO가 있으면 원문 표시는 숨기고 공통 안내는 한 번만', () => {
  const p = goodV2().byLevel.beginner.practice;
  p.steps = [`파일 올리기 메뉴를 열어요 (${T})`, '답을 레슨 설명과 비교해요.'];
  p.prompt = `세 줄로 줄여 줘 ${T}`;
  for (const profile of [{ ais: [{ ai: 'none' }] }, { ais: [{ ai: 'chatgpt', plan: 'free' }, { ai: 'claude', plan: 'free' }] }, null]) {
    const html = render(p, profile);
    assert.ok(!html.includes('TODO'), `원문 표시가 보임:\n${html}`);
    const common = html.slice(html.indexOf('class="pr-common"'), html.indexOf('class="pr-check"'));
    assert.equal(count(common, 'pr-unverified'), 1, '공통 칸 안내는 한 번');
    assert.equal(count(common, t.unverifiedNote), 1);
    // AI 블록은 공통 문자열을 보지 않으므로 공통 TODO 때문에 안내를 또 붙이지 않아요
    assert.equal(count(html, 'data-unverified="content"'), 1);
  }
});

test('AI를 안 골랐으면 AI 고르기 안내 뒤에 공통 실습을 한 번 보여 줘요', () => {
  const p = goodV2().byLevel.beginner.practice;
  const html = render(p, null);
  assertOrder(html, ['class="pr-empty"', 'class="pr-common"', p.prompt, 'class="pr-check"']);
  assert.equal(count(html, 'class="pr-ai"'), 0);
});

test('도식·AI별 블록이 없는 새 형식: AI 제목만 있는 블록 뒤 공통 실습 한 번', () => {
  const p = bareV2().byLevel.advanced.practice;
  const html = render(p, { ais: [{ ai: 'gemini', plan: 'free' }] });
  assertOrder(html, ['class="pr-ai"', 'class="pr-common"', p.prompt, 'class="pr-check"', p.selfCheck[0]]);
  assert.ok(!html.includes('<ol class="steps"></ol>'));
});

test('옛 형식(실제 레슨): AI 블록마다 자기 프롬프트가 있고 공통 칸은 없어요', () => {
  const lesson = JSON.parse(readFileSync(new URL('../content/lessons/2/2-1.json', import.meta.url), 'utf8'));
  assert.equal(lesson.format, undefined);
  const p = lesson.byLevel.beginner.practice;
  const html = render(p, { ais: [{ ai: 'chatgpt', plan: 'free' }, { ai: 'claude', plan: 'free' }] });
  assert.equal(count(html, 'class="pr-common"'), 0);
  assert.equal(count(html, 'class="pr-ai"'), 2);
  assert.equal(count(html, 'data-copy="prompt"'), 2);
  assert.ok(html.indexOf('class="pr-ai"') < html.indexOf('class="pr-check"'));
});

test('LessonBody는 실습 칸을 PracticeSectionView로 그려요', () => {
  const src = readFileSync(new URL('../app/learn/[lesson]/LessonBody.tsx', import.meta.url), 'utf8');
  assert.match(src, /<PracticeSectionView\b/);
  assert.doesNotMatch(src, /function (AiPractice|CommonSteps)\b/, '실습 그림은 한 곳(PracticeSectionView)에만');
});
