// 2장 레슨(2-1~2-4, AI는 어떻게 동작하나)을 형식 3으로 다시 쓴 결과 검사.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 실습은 선택: 개념 레슨(2-1 다음 말 예측, 2-4 모델 고르기)에는 없고, 직접 해 봐야 감이 오는 2-2·2-3에만 있어요.
// - 도식은 흐름이 있는 2-1(입력 → 토큰 → 다음 토큰 고르기 → 되풀이)에만 있어요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/2/${id}.json`));
const IDS = ['2-1', '2-2', '2-3', '2-4'];
const CH2 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];

test('2장 네 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH2.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 2]),
  );
  for (const l of CH2) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('2장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상, 표는 2-1·2-2·2-4에 비교로', () => {
  for (const l of CH2) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
  for (const id of ['2-1', '2-2', '2-4']) {
    const tables = lessonOf(id).sections.flatMap((s) => s.paragraphs.filter((b) => b.type === 'table'));
    assert.equal(tables.length, 1, `${id}: 비교 표 하나`);
  }
  // 순서가 있는 일은 번호 단계로: 새 대화로 옮기기(2-2), 출처 확인하기(2-3)
  for (const id of ['2-2', '2-3']) {
    const steps = lessonOf(id).sections.flatMap((s) => s.paragraphs.filter((b) => b.type === 'steps'));
    assert.equal(steps.length, 1, `${id}: 번호 단계 하나`);
  }
});

test('실습은 선택: 개념 레슨 2-1·2-4에는 없고, 2-2(새 대화로 옮기기)·2-3(출처 확인)에만 짧게 있다', () => {
  for (const id of ['2-1', '2-4']) assert.equal(lessonOf(id).practice, undefined, `${id}: 개념 레슨이라 실습 없음`);
  for (const id of ['2-2', '2-3']) {
    const p = lessonOf(id).practice;
    assert.ok(p, `${id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, id);
    assert.ok(p.prompt.trim() && p.check.trim(), id);
    assert.equal(p.minPlan, 'free', id);
    assert.equal(p.byAi, undefined, `${id}: AI마다 다른 점이 없어 차이 블록 없음`);
  }
  assert.match(lessonOf('2-3').practice.prompt, /출처/);
  assert.match(lessonOf('2-2').practice.prompt, /새 대화/);
});

test('개념 레슨(실습 없음)은 모든 수준에서 실습 칸 없이 실수 다음 체크로 그려진다', () => {
  for (const id of ['2-1', '2-4']) {
    const l = lessonOf(id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(html.includes('class="v3-toc"') && !html.includes(T3.learn) && !html.includes(T3.why), `${id} ${lv}`);
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${id} ${lv}`);
      assert.ok(!html.includes('practice-title'), `${id} ${lv}: 실습 칸 없음`);
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
});

test('도식은 흐름이 있는 2-1에만, 첫 소제목 안에 하나(질문 → 토큰 → 다음 토큰 고르기 → 되풀이)', () => {
  for (const l of CH2) {
    const n = l.sections.filter((s) => s.diagram).length;
    assert.equal(n, l.id === '2-1' ? 1 : 0, `${l.id}: 도식 ${n}개`);
  }
  const s = lessonOf('2-1').sections[0];
  assert.equal(s.diagram.kind, 'flow');
  assert.deepEqual(
    s.diagram.nodes.map((n) => n.label),
    ['내 질문', '토큰으로 나누기', '다음 토큰 고르기', '붙이고 되풀이'],
  );
  assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), '도식 자리 블록');
});

test('2장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH2) {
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
  // 조금 더: temperature(2-1), 추론 모델의 원리(2-4)
  assert.match(JSON.stringify(lessonOf('2-1').sections.find((s) => s.levels)), /temperature/);
  assert.match(lessonOf('2-4').sections.find((s) => s.levels).title, /생각하는 모델/);
});

test('2장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, temperature는 2모듈 용어', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH2)
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  assert.equal(GLOSSARY.find((t) => t.id === 'temperature')?.module, 2);
  assert.ok(lessonOf('2-1').terms.includes('temperature'));
});

test('2장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH2) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('2장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH2) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('2장은 지어낸 수치·모델 이름을 쓰지 않는다(창 크기·토큰 수·특정 모델 이름 없음)', () => {
  for (const l of CH2) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /\d[\d,]*\s*(토큰|tokens?)\b/i, `${l.id}: 토큰 수치`);
    assert.doesNotMatch(text, /GPT-\d|Claude \d|Gemini \d|Opus|Sonnet|Haiku|o\d-|Flash|Pro\b/, `${l.id}: 특정 모델 이름`);
  }
});
