// 7장 레슨(7-1~7-6, 코딩 에이전트 원리)을 형식 3으로 다시 쓴 결과 검사.
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 장 지침: 작동 순서(읽기→계획→수정→테스트→PR)는 7-2에 번호 단계와 도식으로, 클라우드 vs 로컬은 7-3에 비교 표로 둬요.
// - 제품·요금제별 차이는 7-3 해 보기의 AI별 차이 블록에만 두고, 요금제 포함 여부는 TODO(확인 필요)로 남겨요.
// - 해 보기는 선택: 바로 써먹는 7-2~7-5에만 있고, 개념 레슨 7-1과 안전 원칙 레슨 7-6에는 없어요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonV3View } from '../app/learn/[lesson]/LessonV3View.ts';
import { LEVELS, isLessonV3, validateLesson } from '../lib/curriculum.ts';
import { glossaryIds } from '../lib/glossary.ts';
import { lessonStyleProblems, v3StructureProblems } from '../lib/lesson-style.ts';
import { v3Sections } from '../lib/lesson-view.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import { loadIconNames } from './helpers/icons.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const lessonOf = (id) => JSON.parse(read(`content/lessons/7/${id}.json`));
const IDS = ['7-1', '7-2', '7-3', '7-4', '7-5', '7-6'];
const CH7 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const TODO = 'TODO(확인 필요)';
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('7장 여섯 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH7.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 7]),
  );
  for (const l of CH7) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('7장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH7) {
    const kinds = new Set(NON_PARAGRAPH.filter((t) => blocksOf(l, t).length > 0));
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
});

test('장 지침: 작동 순서는 7-2에 번호 단계와 도식으로(읽기→계획→수정→테스트→PR)', () => {
  const l = lessonOf('7-2');
  const order = ['읽기', '계획', '수정', '테스트', 'PR'];
  const [steps] = blocksOf(l, 'steps');
  assert.deepEqual(
    steps.items.map((s) => s.split(':')[0]),
    order,
  );
  const withDiagram = l.sections.filter((s) => s.diagram);
  assert.equal(withDiagram.length, 1);
  assert.equal(withDiagram[0].diagram.kind, 'flow');
  assert.deepEqual(
    withDiagram[0].diagram.nodes.map((n) => n.label),
    order,
  );
  // 도식은 순서를 설명하는 그 소제목 안에만 있어요
  for (const x of CH7.filter((y) => y.id !== '7-2')) assert.equal(x.sections.filter((s) => s.diagram).length, 0, x.id);
});

test('장 지침: 클라우드 vs 로컬은 7-3 비교 표로 둔다', () => {
  const [table, ...rest] = blocksOf(lessonOf('7-3'), 'table');
  assert.equal(rest.length, 0);
  assert.deepEqual(table.head.slice(1), ['로컬 실행', '클라우드 실행']);
  assert.ok(table.rows.length >= 3);
});

test('해 보기는 선택: 7-2~7-5만 있고 2~3단계·무료로 끝까지, 7-1·7-6은 없다', () => {
  for (const l of CH7) {
    const p = l.practice;
    if (l.id === '7-1' || l.id === '7-6') {
      assert.equal(p, undefined, `${l.id}: 해 보기 없음`);
      continue;
    }
    assert.ok(p, `${l.id}: 해 보기 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, l.id);
    assert.ok(p.prompt.trim() && p.check.trim(), l.id);
    assert.equal(p.minPlan, 'free', l.id);
  }
});

test('제품·요금제 차이는 7-3 AI별 차이 블록에만, 요금제 포함 여부는 TODO(확인 필요)', () => {
  const by = lessonOf('7-3').practice.byAi;
  assert.deepEqual(Object.keys(by).sort(), ['chatgpt', 'claude', 'gemini', 'none']);
  assert.match(by.chatgpt.note, /Codex/);
  assert.match(by.claude.note, /Claude Code/);
  for (const ai of ['chatgpt', 'claude', 'gemini']) {
    assert.ok(by[ai].note.includes(TODO), ai);
    assert.equal(by[ai].paidOnly, undefined, `${ai}: 해 보기 자체는 무료로 돼요`);
  }
  for (const l of CH7.filter((x) => x.id !== '7-3')) assert.equal(l.practice?.byAi, undefined, l.id);
});

test('7장 해 보기 칸은 있는 레슨에만 그려지고, 용어 풀이는 왕초보만 본다', () => {
  for (const l of CH7)
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(html.includes(`id="learn-title">${T3.learn}<`), `${l.id} ${lv}`);
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${l.id} ${lv}`);
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
});

test('7장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH7) {
    const n = Object.fromEntries(LEVELS.map((lv) => [lv, v3Sections(l, lv).length]));
    for (const lv of LEVELS) assert.ok(n[lv] >= 2 && n[lv] <= 4, `${l.id} ${lv}: 소제목 ${n[lv]}개`);
    assert.equal(n.beginner0, n.beginner, l.id);
    assert.equal(n.intermediate, n.beginner + 1, l.id);
    assert.equal(n.advanced, n.intermediate, l.id);
    const more = l.sections.filter((s) => s.levels);
    assert.equal(more.length, 1, `${l.id}: 조금 더 소제목 하나`);
    assert.deepEqual(more[0].levels, ['intermediate', 'advanced'], l.id);
    assert.match(more[0].title, /^조금 더: /, l.id);
    assert.ok(v3Sections(l, 'beginner0').some((s) => s.section.terms?.length), `${l.id}: 왕초보 용어 풀이 있음`);
  }
});

test('7장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH7)
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
});

test('7장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH7) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
      assert.match(q.why, /그럴듯/, `${l.id} ${q.q}: 매력적인 오답이 왜 틀린지`);
    }
  }
});

test('7장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH7) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('7장은 지어낸 모델 이름·요금 수치를 쓰지 않는다', () => {
  for (const l of CH7) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /GPT-\d|Claude \d|Gemini \d|Opus|Sonnet|Haiku|Flash/, `${l.id}: 특정 모델 이름`);
    assert.doesNotMatch(text, /\$\d|\d+원|월 \d/, `${l.id}: 지어낸 요금`);
  }
});
