// 3장 레슨(3-1~3-5, 대화 잘하기)을 형식 3으로 다시 쓴 결과 검사.
// - 다섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 좋은 요청의 구성(목적·맥락·형식·예시)은 3-1에 점 목록과 도식으로, 나쁜 요청 → 좋은 요청은 비교 표로 둬요.
// - 해 보기는 선택: 바로 써먹는 3-1~3-4에만 있고, 개념 레슨 3-5(사용량)에는 없어요.
// - 메모리·프로젝트의 AI별 이름·위치는 3-4 해 보기의 AI별 차이 블록에만, 확실하지 않은 곳은 TODO(확인 필요)로 둬요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/3/${id}.json`));
const IDS = ['3-1', '3-2', '3-3', '3-4', '3-5'];
const CH3 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const TODO = 'TODO(확인 필요)';
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('3장 다섯 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH3.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 3]),
  );
  for (const l of CH3) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('3장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상, 비교 표는 레슨마다 하나', () => {
  for (const l of CH3) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
    assert.equal(blocksOf(l, 'table').length, 1, `${l.id}: 비교 표 하나`);
  }
  // 나쁜 요청 → 좋은 요청 비교 표(3-1 요청, 3-2 고쳐 묻기)
  for (const id of ['3-1', '3-2']) {
    const [table] = blocksOf(lessonOf(id), 'table');
    assert.ok(table.head.some((c) => c.startsWith('나쁜')) && table.head.some((c) => c.startsWith('좋은')), `${id}: ${table.head}`);
    assert.ok(table.rows.length >= 3, `${id}: 비교 줄 3개 이상`);
  }
  // 순서가 있는 일은 번호 단계로: 자료와 부탁 나눠 주기(3-3), 한도에 걸렸을 때(3-5)
  for (const id of ['3-3', '3-5']) assert.equal(blocksOf(lessonOf(id), 'steps').length, 1, `${id}: 번호 단계 하나`);
});

test('3-1: 좋은 요청의 네 가지(목적·맥락·형식·예시)를 굵은 머리말 목록과 흐름 도식으로 보여 준다', () => {
  const l = lessonOf('3-1');
  const s = l.sections.find((x) => x.diagram);
  assert.ok(s, '도식 있는 소제목');
  assert.equal(s.levels, undefined, '도식은 모든 수준에 보여요(화면 검사는 숙련자 3-1에서 도식을 확인)');
  const [list] = s.paragraphs.filter((b) => b.type === 'list');
  assert.deepEqual(
    list.items.map((i) => i.head),
    ['목적', '맥락', '형식', '예시'],
  );
  assert.equal(s.diagram.kind, 'flow');
  assert.deepEqual(
    s.diagram.nodes.map((n) => n.label),
    ['목적', '맥락', '형식', '예시'],
  );
  assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), '도식 자리 블록');
  // 다른 레슨은 구조·흐름 도식이 필요 없어 두지 않아요.
  for (const x of CH3.filter((y) => y.id !== '3-1')) assert.equal(x.sections.filter((y) => y.diagram).length, 0, x.id);
});

test('해 보기는 선택: 3-1~3-4에는 2~3단계로 있고, 개념 레슨 3-5에는 없다', () => {
  for (const id of ['3-1', '3-2', '3-3', '3-4']) {
    const p = lessonOf(id).practice;
    assert.ok(p, `${id}: 해 보기 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, id);
    assert.ok(p.prompt.trim() && p.check.trim(), id);
    assert.equal(p.minPlan, 'free', id);
  }
  assert.equal(lessonOf('3-5').practice, undefined);
  for (const lv of LEVELS) {
    const html = renderToStaticMarkup(h(LessonV3View, { lesson: lessonOf('3-5'), level: lv }));
    assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), lv);
    assert.ok(!html.includes('practice-title'), `3-5 ${lv}: 해 보기 칸 없음`);
  }
});

test('3-4: 메모리·프로젝트의 AI별 이름·위치는 차이 블록에, 확실하지 않은 곳은 TODO(확인 필요)와 무료 대안', () => {
  const l = lessonOf('3-4');
  const { byAi, freeAlt } = l.practice;
  assert.deepEqual(Object.keys(byAi).sort(), ['chatgpt', 'claude', 'gemini']);
  for (const [ai, b] of Object.entries(byAi)) {
    assert.ok(b.note.includes(TODO), `${ai}: 메뉴 위치·무료 여부는 확인 필요`);
    assert.equal(b.paidOnly, true, `${ai}: 무료 제공이 확실하지 않아 무료 대안을 보여 줘요`);
    assert.equal(b.steps, undefined, `${ai}: 공통 단계를 AI마다 복사하지 않아요`);
  }
  assert.ok(freeAlt.includes('메모장'), '기능이 없을 때 규칙 메모를 붙이는 무료 대안');
  // 본문 소제목은 AI 이름 없이 닿는 범위(메모리·프로젝트·내 소개 메모)를 비교해요.
  const [table] = blocksOf(l, 'table');
  assert.deepEqual(
    table.rows.map((r) => r[0]),
    ['메모리', '프로젝트', '내 소개 메모 붙이기'],
  );
  assert.doesNotMatch(JSON.stringify(l.sections), /ChatGPT|Claude|Gemini|TODO/);
});

test('3장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH3) {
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
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
  // 조금 더: 역할 지정(3-1)
  assert.match(lessonOf('3-1').sections.find((s) => s.levels).title, /역할/);
});

test('3장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 3장 용어는 3모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH3) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['prompt', 'context', 'few-shot', 'output-format', 'role', 'follow-up', 'sycophancy', 'memory', 'project', 'attachment', 'usage-limit'])
    assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 3, id);
});

test('3장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH3) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('3장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내, 3-3~3-5 added는 그대로', () => {
  for (const l of CH3) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
  for (const id of ['3-3', '3-4', '3-5']) assert.ok(lessonOf(id).updates.some((u) => u.level === 'added' && u.date === '2026-12-04'), id);
});

test('3장은 지어낸 수치·모델 이름·실데이터를 쓰지 않는다', () => {
  for (const l of CH3) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /\d[\d,]*\s*(토큰|tokens?|회|번까지)\b/i, `${l.id}: 한도·토큰 수치`);
    assert.doesNotMatch(text, /GPT-\d|Claude \d|Gemini \d|Opus|Sonnet|Haiku|o\d-|Flash|Pro\b|Plus\b/, `${l.id}: 특정 모델·요금제 이름`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]/i, `${l.id}: 연락처`);
  }
});
