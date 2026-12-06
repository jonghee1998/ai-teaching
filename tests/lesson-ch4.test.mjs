// 4장 레슨(4-1~4-6, 일상에 쓰기)을 형식 3으로 다시 쓴 결과 검사.
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 장 지침: 레슨마다 실제 일(요약, 엑셀 수식, 출처 검색, 그림 만들기, 음성 대화, 프롬프트 틀)을 실습으로 둬요.
// - 그림을 만들지 않는 AI(Claude)는 AI별 차이 블록에 무료 대안(ChatGPT·Gemini 무료 요금제)을 적고 TODO(확인 필요)로 남겨요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/4/${id}.json`));
const IDS = ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6'];
const CH4 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];

test('4장 여섯 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH4.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 4]),
  );
  for (const l of CH4) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('4장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH4) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
  // 비교는 표로: 할 일 나누기(4-2), 검색한 답과 기억한 답(4-3), 그림에 정할 것(4-4), 받아쓰기와 음성 대화(4-5)
  for (const id of ['4-2', '4-3', '4-4', '4-5']) {
    const tables = lessonOf(id).sections.flatMap((s) => s.paragraphs.filter((b) => b.type === 'table'));
    assert.equal(tables.length, 1, `${id}: 비교 표 하나`);
  }
  // 도식은 쓰지 않아요(순서는 번호 단계로 충분)
  for (const l of CH4) assert.equal(l.sections.filter((s) => s.diagram).length, 0, l.id);
});

test('장 지침: 레슨마다 실제 일을 실습으로 둔다(2~3단계·무료로 끝까지)', () => {
  const want = { '4-1': /요약/, '4-2': /수식/, '4-3': /출처/, '4-4': /그림/, '4-5': /말로/, '4-6': /\[자료\]/ };
  for (const l of CH4) {
    const p = l.practice;
    assert.ok(p, `${l.id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, l.id);
    assert.ok(p.prompt.trim() && p.check.trim(), l.id);
    assert.equal(p.minPlan, 'free', l.id);
    assert.match(p.prompt, want[l.id], l.id);
  }
  // 음성 대화 버튼이 없으면 받아쓰기로 이어 갈 수 있어요
  assert.match(lessonOf('4-5').practice.steps[0], /받아쓰기/);
});

test('그림 만들기(4-4): Claude 차이 블록에 무료 대안과 TODO(확인 필요), 다른 레슨은 AI별 차이 블록 없음', () => {
  const by = lessonOf('4-4').practice.byAi;
  assert.deepEqual(Object.keys(by), ['claude']);
  assert.match(by.claude.note, /ChatGPT나 Gemini의 무료 요금제/);
  assert.match(by.claude.note, /TODO\(확인 필요\)/);
  for (const l of CH4.filter((x) => x.id !== '4-4')) assert.equal(l.practice.byAi, undefined, l.id);
});

test('4장 실습 칸은 모든 수준에서 실수 다음에 그려진다', () => {
  for (const l of CH4)
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(html.includes('class="v3-toc"') && !html.includes(T3.learn) && !html.includes(T3.why), `${l.id} ${lv}`);
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${l.id} ${lv}`);
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
});

test('4장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH4) {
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

test('4장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 음성 대화는 4모듈 용어', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH4)
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  assert.equal(GLOSSARY.find((t) => t.id === 'voice-mode')?.module, 4);
  assert.ok(lessonOf('4-5').terms.includes('voice-mode'));
});

test('4장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH4) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('4장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH4) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('4장은 지어낸 모델 이름·버튼 이름·요금 수치를 쓰지 않는다', () => {
  for (const l of CH4) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /GPT-\d|Claude \d|Gemini \d|Opus|Sonnet|Haiku|Flash|DALL|Imagen|Gemini Live|Advanced Voice/, `${l.id}: 특정 모델·기능 이름`);
    assert.doesNotMatch(text, /하루 \d+장|\d+분까지|\$\d/, `${l.id}: 지어낸 한도·요금`);
  }
});

test('4-2 실습 메모의 점심 합계는 확인할 것에 적은 값(2만 5,500원)과 같다', () => {
  const p = lessonOf('4-2').practice;
  const memo = p.prompt.split('\n')[1];
  const lunch = memo
    .split(' / ')
    .filter((x) => x.includes('점심'))
    .map((x) => Number(x.split(' ').at(-1).replace(',', '')));
  assert.equal(lunch.reduce((a, b) => a + b, 0), 25500);
  assert.match(p.check, /2만 5,500원/);
});
