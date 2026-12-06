// 9장 레슨(9-1~9-4, 자동화·멀티 에이전트)을 형식 3으로 다시 쓴 결과 검사.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 구독 하나로 되는 방법(서브에이전트·새 대화 검수)이 먼저, 여러 AI를 섞는 오케스트레이터는 9-3 '조금 더'에만 있어요.
// - 사례(이 사이트를 만드는 방식)는 실명·실데이터 없이, 지어낸 모델·요금제 이름 없이 써요.
// - 실습은 선택: 바로 써먹는 9-1~9-3에만 있고, 판단 레슨 9-4에는 없어요.
// - 2026-12-06 다듬기: 예약 실행·서브에이전트·검수 분리를 처음 듣는 사람 기준으로 풀고, 앞 장 용어(6-4 에이전트·6-5 하네스·7-2 PR·5-9 Actions)를 레슨 번호로 가리켜요.
//   학습자 화면에 '해 보기'는 없어요(칸 이름은 '실습').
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/9/${id}.json`));
const IDS = ['9-1', '9-2', '9-3', '9-4'];
const CH9 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
/** 학습자에게 보이는 레슨 글(변경 기록 updates는 예전 제목을 그대로 남겨서 빼요) */
const bodyText = (l) => JSON.stringify({ ...l, updates: undefined });
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('9장 네 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH9.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 9]),
  );
  for (const l of CH9) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('9장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상, 비교는 표로', () => {
  for (const l of CH9) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
  // 예약 지시문의 네 가지(9-1), 맡기는 글의 네 가지(9-2)는 점 목록
  for (const id of ['9-1', '9-2']) {
    const heads = blocksOf(lessonOf(id), 'list').find((b) => b.items.some((it) => it.head === '할 일')).items.map((it) => it.head);
    assert.equal(heads.length, 4, id);
    assert.ok(heads.includes('할 일') && heads.includes('자료'), `${id}: ${heads.join(',')}`);
  }
  // 맡기는 정도의 세 단계(9-4)는 표
  assert.deepEqual(
    blocksOf(lessonOf('9-4'), 'table')[0].rows.map((r) => r[0]),
    ['전부 직접', '초안은 AI, 내보내기는 사람', '전부 자동'],
  );
  // 검수를 맡기는 순서(9-3)는 번호 단계
  assert.equal(blocksOf(lessonOf('9-3'), 'steps').length, 1);
});

test('도식은 흐름이 있는 9-2(일을 떼어 맡기기)·9-3(단계)에만 있고, 모든 수준에 보인다', () => {
  for (const id of ['9-2', '9-3']) {
    const s = lessonOf(id).sections.find((x) => x.diagram);
    assert.ok(s, `${id}: 도식 있는 소제목`);
    assert.equal(s.levels, undefined, `${id}: 도식은 모든 수준에 보여요`);
    assert.equal(s.diagram.kind, 'flow', id);
    assert.ok(s.diagram.nodes.length <= 5, `${id}: 노드 5개 이하(모바일)`);
    assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), `${id}: 도식 자리 블록`);
  }
  const labels = lessonOf('9-2').sections.find((x) => x.diagram).diagram.nodes.map((n) => n.label);
  assert.ok(labels.indexOf('메인 에이전트') < labels.indexOf('서브에이전트'), labels.join(' → '));
  for (const id of ['9-1', '9-4']) assert.equal(lessonOf(id).sections.filter((y) => y.diagram).length, 0, id);
});

test('구독 하나로 되는 방법이 먼저: 오케스트레이터는 9-3 조금 더(보통·숙련자)에만 나온다', () => {
  for (const l of CH9) {
    for (const s of l.sections) {
      if (!JSON.stringify(s).includes('오케스트레이터')) continue;
      assert.equal(l.id, '9-3', `${l.id}: 오케스트레이터는 9-3에만`);
      assert.deepEqual(s.levels, ['intermediate', 'advanced'], '오케스트레이터는 조금 더 소제목');
    }
  }
  const more = lessonOf('9-3').sections.find((s) => s.levels);
  assert.match(more.title, /오케스트레이터/);
  assert.ok(more.paragraphs.some((b) => b.type === 'callout' && b.tone === 'caution' && b.text.includes('서브에이전트')), '먼저 한 구독 안에서');
  // 초보 본문(9-3)은 새 대화 검수로 한 구독 안에서 해요
  const beginner = JSON.stringify(v3Sections(lessonOf('9-3'), 'beginner').map((x) => x.section));
  assert.match(beginner, /새 대화/);
  assert.doesNotMatch(beginner, /오케스트레이터/);
});

test('실습은 선택: 9-1~9-3에는 2~3단계로 있고, 판단 레슨 9-4에는 없다', () => {
  for (const id of ['9-1', '9-2', '9-3']) {
    const p = lessonOf(id).practice;
    assert.ok(p, `${id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, id);
    assert.ok(p.prompt.trim() && p.check.trim(), id);
    assert.equal(p.minPlan, 'free', `${id}: 일반 대화만으로 해요`);
    assert.equal(p.byAi, undefined, `${id}: AI마다 다른 단계가 없어요`);
  }
  const l = lessonOf('9-4');
  assert.equal(l.practice, undefined);
  for (const lv of LEVELS) {
    const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
    assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), lv);
    assert.ok(!html.includes('practice-title'), `${lv}: 실습 칸 없음`);
  }
});

test('9장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH9) {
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

test('9장 용어: 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 9장 용어는 9모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH9) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['scheduled-run', 'run-log', 'automation', 'human-check', 'subagent', 'independent-review', 'ci', 'orchestrator'])
    assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 9, id);
});

test('9장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH9) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('9장 updates: 형식 3 개편 major는 그대로, 9-1~9-3은 2026-12-06 major + summary, 9-4는 minor(진도 유지)', () => {
  for (const l of CH9) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
  for (const id of ['9-1', '9-2', '9-3']) {
    const l = lessonOf(id);
    const m = l.updates.filter((u) => u.level === 'major' && u.date === '2026-12-06');
    assert.equal(m.length, 1, id);
    assert.match(m[0].note, /9장 다듬기\(진도 유지\)/, id);
    assert.ok(m[0].summary.some((x) => x.includes(l.title)), `${id}: summary에 제목`);
    assert.ok(m[0].summary.some((x) => x.includes('끝낸 진도는 그대로예요')), id);
  }
  assert.deepEqual(lessonOf('9-4').updates.filter((u) => u.date === '2026-12-06').map((u) => u.level), ['minor']);
});

test("9장 학습자 화면에 '해 보기'가 없다(칸 이름은 '실습')", () => {
  for (const l of CH9) {
    assert.doesNotMatch(bodyText(l), /해 ?보기/, `${l.id}: 본문`);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.doesNotMatch(html, /해 ?보기/, `${l.id} ${lv}: 화면`);
    }
  }
});

test('9장은 앞 장 용어를 레슨 번호로 가리키며 잇는다(초보 본문 기준)', () => {
  const beginner = (id) => JSON.stringify(v3Sections(lessonOf(id), 'beginner').map((x) => x.section));
  // 9-1 예약 실행: 6-4 에이전트, 5-9 Actions, 만나는 곳 목록
  assert.match(beginner('9-1'), /6-4의 에이전트/);
  assert.match(beginner('9-1'), /5-9에서 본 Actions/);
  assert.ok(blocksOf(lessonOf('9-1'), 'list').some((b) => b.items.some((it) => it.head === 'GitHub의 Actions')), '9-1: 만나는 곳');
  // 9-2 서브에이전트: 컨텍스트 창(2-2), 메인 에이전트, 하네스(6-5), 없을 때와 견주는 표
  for (const re of [/2-2에서 본 컨텍스트 창/, /메인 에이전트/, /6-5의 하네스/, /7-1의 코딩 에이전트/]) assert.match(beginner('9-2'), re);
  assert.ok(blocksOf(lessonOf('9-2'), 'table').some((t) => t.head.includes('혼자 다 할 때')), '9-2: 없을 때와 견주기');
  // 9-3 검수 분리: 7-2의 순서·테스트·PR, 5-9 Actions, 독립 검수
  for (const re of [/7-2에서 코딩 에이전트/, /7-2의 테스트/, /5-9의 Actions/, /독립 검수라고 해요/]) assert.match(beginner('9-3'), re);
  // 9-4 사람 확인: 6-6 승인 요청, 7-2 PR
  assert.match(beginner('9-4'), /6-6의 승인 요청/);
  assert.match(beginner('9-4'), /7-2에서 PR/);
  // 가리킨 앞 장 용어는 레슨 terms에도 있어요
  assert.ok(lessonOf('9-1').terms.includes('agent') && lessonOf('9-1').terms.includes('github-actions'));
  assert.ok(lessonOf('9-2').terms.includes('agent') && lessonOf('9-2').terms.includes('harness'));
  assert.ok(lessonOf('9-3').terms.includes('pull-request') && lessonOf('9-3').terms.includes('github-actions'));
  assert.ok(lessonOf('9-4').terms.includes('approval-prompt') && lessonOf('9-4').terms.includes('pull-request'));
});

test('9장은 해요체이고, 지어낸 모델·제품 이름·실데이터를 쓰지 않는다', () => {
  for (const l of CH9) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /(합니다|습니다|입니다|됩니다)[.?]/, `${l.id}: 해요체`);
    assert.doesNotMatch(text, /GPT-\d|Claude|Gemini|ChatGPT|Codex|Opus|Sonnet|Haiku|Flash|Pro\b|Plus\b/, `${l.id}: 특정 모델·제품·요금제 이름`);
    assert.doesNotMatch(text, /ai-orchestrator/i, `${l.id}: 사례는 실명 없이(GitHub 서비스 이름은 5장에서 배운 것이라 써요)`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]|https?:\/\//i, `${l.id}: 연락처·실제 주소`);
  }
});
