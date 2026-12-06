// 8장 레슨(8-1~8-4, 직접 만들기)을 형식 3으로 다시 쓴 결과 검사.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 실습 중심 장: 만드는 순서는 번호 단계(steps)로 끊고, 네 레슨 모두 무료로 끝까지 가는 실습을 둬요.
// - 막히는 지점(오류 메시지 읽기·보이는 그대로 다시 묻기·캐시)은 본문 표와 자주 하는 실수로 다뤄요.
// - 도식은 구조·흐름이 있는 8-3(올리기 흐름)·8-4(고치고 다시 올리기 cycle)에만 있어요.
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
import { loadIconNames } from './helpers/icons.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const lessonOf = (id) => JSON.parse(read(`content/lessons/8/${id}.json`));
const IDS = ['8-1', '8-2', '8-3', '8-4'];
const CH8 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('8장 네 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH8.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 8]),
  );
  for (const l of CH8) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('8장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상, 비교는 표', () => {
  for (const l of CH8) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
    assert.ok(blocksOf(l, 'table').length >= 1, `${l.id}: 비교 표`);
  }
  // 파일 하나로 되는 일과 서버가 필요한 일(8-1)
  const sizes = blocksOf(lessonOf('8-1'), 'table')[0];
  assert.ok(sizes.rows.some((r) => r[1] === '돼요') && sizes.rows.some((r) => r[1] === '안 돼요'), '8-1: 되는 일·안 되는 일');
});

test('실습 중심: 만들기(8-2)·올리기(8-3)·고치고 다시 올리기(8-4) 순서는 본문 번호 단계로 끊는다', () => {
  for (const id of ['8-2', '8-3', '8-4']) {
    const steps = blocksOf(lessonOf(id), 'steps');
    assert.equal(steps.length, 1, `${id}: 번호 단계 하나`);
    assert.ok(steps[0].items.length >= 3, `${id}: 단계 3개 이상`);
  }
  // 8-2: .html로 저장해 브라우저로 열기. 첫 화면 이름 index.html을 처음부터 써요.
  const save = blocksOf(lessonOf('8-2'), 'steps')[0].items.join(' ');
  assert.match(save, /index\.html/);
  assert.match(save, /모든 파일/);
  // 8-3: 올리기 → 주소 받기 → 다른 기기로 확인 → 오류 메시지
  const upload = blocksOf(lessonOf('8-3'), 'steps')[0].items;
  assert.deepEqual(
    upload.map((s) => s.split(':')[0]),
    ['올리기', '주소 받기', '확인하기', '오류 메시지가 뜨면'],
  );
});

test('막히는 지점: 보이는 그대로 다시 묻기(8-2 표), 오류 메시지·404(8-3), 캐시(8-4)를 자주 하는 실수로 다룬다', () => {
  const ask = blocksOf(lessonOf('8-2'), 'table')[0];
  assert.deepEqual(ask.head, ['이렇게 물으면', '이렇게 바꿔요']);
  assert.ok(lessonOf('8-2').mistakes.some((m) => /다시 물어요/.test(m.title)), '8-2: 다시 묻기 실수');
  assert.ok(lessonOf('8-2').mistakes.some((m) => /\.html\.txt/.test(m.title)), '8-2: .txt 저장 실수');
  assert.ok(lessonOf('8-3').mistakes.some((m) => /오류 화면/.test(m.title) && /404/.test(m.body)), '8-3: 오류 화면 실수');
  assert.ok(lessonOf('8-4').mistakes.some((m) => /캐시/.test(m.body)), '8-4: 캐시 실수');
});

test('도식은 구조·흐름이 있는 8-3(올리기 flow)·8-4(고치고 다시 올리기 cycle)에만, 모든 수준에 보인다', () => {
  const up = lessonOf('8-3').sections.find((s) => s.diagram);
  assert.equal(up.diagram.kind, 'flow');
  assert.equal(up.levels, undefined);
  const labels = up.diagram.nodes.map((n) => n.label);
  assert.deepEqual(labels, ['내 컴퓨터의 파일', '호스팅에 올리기', '주소 받기', '다른 기기로 확인']);
  const fix = lessonOf('8-4').sections.find((s) => s.diagram);
  assert.equal(fix.diagram.kind, 'cycle');
  assert.equal(fix.levels, undefined);
  for (const id of ['8-1', '8-2']) assert.equal(lessonOf(id).sections.filter((s) => s.diagram).length, 0, id);
});

test('실습: 네 레슨 모두 무료로 끝까지(2~3단계, minPlan free, AI별 차이 블록 없음)', () => {
  for (const l of CH8) {
    const p = l.practice;
    assert.ok(p, `${l.id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, l.id);
    assert.ok(p.prompt.trim() && p.check.trim(), l.id);
    assert.equal(p.minPlan, 'free', l.id);
    assert.equal(p.byAi, undefined, `${l.id}: 일반 대화만 써서 AI별 차이가 없어요`);
  }
  // 8-3: 호스팅 요금·조건은 지어내지 않고 공식 안내에서 직접 확인, 결제 정보 요구면 멈춤
  const p3 = lessonOf('8-3');
  assert.match(p3.practice.steps.join(' '), /공식 안내/);
  assert.match(JSON.stringify(blocksOf(p3, 'callout')), /결제 정보.*멈춰요/);
  // 8-2 연습 자료는 지어낸 모임이에요.
  assert.match(lessonOf('8-2').practice.prompt, /가짜 도서관/);
});

test('8장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH8) {
    const n = Object.fromEntries(LEVELS.map((lv) => [lv, v3Sections(l, lv).length]));
    for (const lv of LEVELS) assert.ok(n[lv] >= 2 && n[lv] <= 4, `${l.id} ${lv}: 소제목 ${n[lv]}개`);
    assert.equal(n.beginner0, n.beginner, l.id);
    assert.equal(n.intermediate, n.beginner + 1, l.id);
    assert.equal(n.advanced, n.intermediate, l.id);
    const more = l.sections.filter((s) => s.levels);
    assert.equal(more.length, 1, `${l.id}: 조금 더 소제목 하나`);
    assert.deepEqual(more[0].levels, ['intermediate', 'advanced'], l.id);
    assert.match(more[0].title, /^조금 더: /, l.id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
});

test('8장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 오류 메시지는 8모듈 새 용어', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH8) {
    assert.ok(l.sections.some((s) => s.terms?.length), `${l.id}: 왕초보 용어 풀이 있음`);
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['static-page', 'css', 'url', 'domain', 'version', 'cache', 'error-message'])
    assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 8, id);
  // HTML·자바스크립트는 5장(5-1 코드란 무엇인가요)에서 처음 풀어요(2026-12-06 5장 개편).
  for (const id of ['html', 'javascript']) assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 5, id);
  assert.ok(lessonOf('8-3').terms.includes('error-message'));
});

test('8장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH8) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
      assert.match(q.why, /그럴듯하지만/, `${l.id} ${q.q}: 그럴듯한 오답이 왜 틀렸는지`);
    }
  }
});

test('8장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH8) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('8장은 해요체이고, 서비스·모델 이름과 실데이터를 쓰지 않는다', () => {
  for (const l of CH8) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /(합니다|습니다|입니다|됩니다)[.?]/, `${l.id}: 해요체`);
    assert.doesNotMatch(text, /ChatGPT|Claude|Gemini|GPT-\d|Opus|Sonnet|Haiku|Flash|Pro\b|Plus\b/, `${l.id}: AI·모델·요금제 이름`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]|https?:\/\//i, `${l.id}: 연락처·실제 주소`);
  }
});
