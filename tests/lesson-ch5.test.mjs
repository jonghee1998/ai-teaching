// 5장 레슨(5-1~5-6, 개발 세계 지도)을 형식 3으로 다시 쓴 결과 검사.
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 개념 사이 관계는 5-1의 도식 하나(코드 → 터미널 → Git·GitHub → 배포 → API·데이터베이스)로 보여 줘요.
// - 5-1은 여섯 개념을 '없으면' 칸이 있는 표로 정리해요(장 지침: '이게 없으면 무슨 일이 생기나').
// - 해 보기는 선택: 직접 쳐 봐야 익숙해지는 터미널(5-2)에만 있고, 나머지 개념 레슨에는 없어요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/5/${id}.json`));
const IDS = ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6'];
const CH5 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('5장 여섯 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH5.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 5]),
  );
  for (const l of CH5) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('5장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH5) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
  // 순서가 있는 일은 번호 단계로: 맡기기 전 커밋(5-3), 요청과 응답(5-4), 배포 순서(5-6)
  for (const id of ['5-3', '5-4', '5-6']) assert.equal(blocksOf(lessonOf(id), 'steps').length, 1, `${id}: 번호 단계 하나`);
  // 비교는 표로: Git과 GitHub(5-3), 엑셀 표와 데이터베이스(5-5)
  assert.deepEqual(blocksOf(lessonOf('5-3'), 'table')[0].head.slice(1), ['Git', 'GitHub']);
  assert.deepEqual(blocksOf(lessonOf('5-5'), 'table')[0].head.slice(1), ['엑셀 표', '데이터베이스']);
});

test('5-1: 여섯 개념을 없으면 칸이 있는 표로, 이어지는 순서를 도식 하나로 보여 준다(장 전체 도식은 이것 하나)', () => {
  const l = lessonOf('5-1');
  const [table] = blocksOf(l, 'table');
  assert.equal(table.head.at(-1), '없으면');
  assert.deepEqual(
    table.rows.map((r) => r[0]),
    ['코드', '터미널', 'Git·GitHub', 'API', '데이터베이스', '배포'],
  );
  const s = l.sections.find((x) => x.diagram);
  assert.ok(s, '도식 있는 소제목');
  assert.equal(s.levels, undefined, '도식은 모든 수준에 보여요');
  assert.equal(s.diagram.kind, 'flow');
  assert.deepEqual(
    s.diagram.nodes.map((n) => n.label),
    ['코드', '터미널', 'Git·GitHub', '배포', 'API·데이터베이스'],
  );
  assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), '도식 자리 블록');
  for (const x of CH5.filter((y) => y.id !== '5-1')) assert.equal(x.sections.filter((y) => y.diagram).length, 0, x.id);
});

test('해 보기는 선택: 터미널(5-2)에만 짧게 있고, 나머지 개념 레슨에는 없다', () => {
  const p = lessonOf('5-2').practice;
  assert.ok(p, '5-2 해 보기 있음');
  assert.ok(p.steps.length >= 2 && p.steps.length <= 3);
  assert.ok(p.prompt.trim() && p.check.trim());
  assert.equal(p.minPlan, 'free');
  assert.equal(p.byAi, undefined, 'AI마다 다른 점이 없어 차이 블록 없음');
  assert.match(p.steps.join(' '), /pwd/);
  assert.match(p.steps.join(' '), /내 이름/, '경로에 보이는 내 이름을 가리라는 안내');
  for (const id of IDS.filter((x) => x !== '5-2')) {
    assert.equal(lessonOf(id).practice, undefined, id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: lessonOf(id), level: lv }));
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${id} ${lv}`);
      assert.ok(!html.includes('practice-title'), `${id} ${lv}: 해 보기 칸 없음`);
    }
  }
});

test('5장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH5) {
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
});

test('5장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 5장 용어는 5모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH5) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  const ch5Ids = ['code', 'programming-language', 'library', 'terminal', 'command', 'git', 'commit', 'repository', 'github', 'api', 'api-key', 'environment-variable', 'database', 'sql', 'deploy', 'hosting', 'localhost'];
  for (const id of ch5Ids) assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 5, id);
  // 5-1 '조금 더'에 나오는 라이브러리는 이 장에서 새로 더한 용어예요.
  assert.ok(lessonOf('5-1').terms.includes('library'));
});

test('5장 체크: 레슨마다 3문제(상황 판단 포함, 종류 겹치지 않음), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH5) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.deepEqual(l.quiz.map((q) => q.kind).sort(), ['apply', 'misconception', 'situation'], l.id);
    const answers = new Set(l.quiz.map((q) => q.answer));
    assert.ok(answers.size >= 2, `${l.id}: 정답 위치가 한쪽에 몰리지 않아요`);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('5장 updates: 형식 3 개편(진도 유지) major 기록 하나, summary에 진도 유지 안내', () => {
  for (const l of CH5) {
    assert.deepEqual(
      l.updates.map((u) => [u.date, u.level]),
      [['2026-12-05', 'major']],
      l.id,
    );
    assert.ok(l.updates[0].note.includes('형식 3 개편(진도 유지)'), l.id);
    assert.ok(l.updates[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('5장은 키 같은 실데이터·특정 AI·모델 이름·연락처를 쓰지 않는다', () => {
  for (const l of CH5) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /sk-[A-Za-z0-9]{8,}|AKIA[0-9A-Z]{8,}|ghp_[A-Za-z0-9]{8,}/, `${l.id}: 키처럼 보이는 글자`);
    assert.doesNotMatch(text, /ChatGPT|Claude|Gemini|GPT-\d|Opus|Sonnet|Haiku/, `${l.id}: AI·모델 이름(장 본문은 AI와 상관없이 써요)`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]/i, `${l.id}: 연락처`);
  }
});
