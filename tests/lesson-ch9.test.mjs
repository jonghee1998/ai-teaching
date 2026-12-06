// 9장 레슨(9-1~9-4, 자동화·멀티 에이전트)을 형식 3으로 다시 쓴 결과 검사.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 구독 하나로 되는 방법(서브에이전트·새 대화 검수)이 먼저, 여러 AI를 섞는 오케스트레이터는 9-3 '조금 더'에만 있어요.
// - 사례(이 사이트를 만드는 방식)는 실명·실데이터 없이, 지어낸 모델·요금제 이름 없이 써요.
// - 실습은 선택: 바로 써먹는 9-1~9-3에만 있고, 판단 레슨 9-4에는 없어요.
// - 2026-12-06 개편: 예약 실행·서브에이전트·검수 분리를 처음 듣는 사람 기준으로 풀고, 5~7장 용어(에이전트 6-4·하네스 6-5·PR 5-8/7-2·세션 7-4·Actions 5-9)를 레슨 번호로 가리켜 잇는다.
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
    const four = blocksOf(lessonOf(id), 'list').find((b) => b.items.some((it) => it.head === '할 일'));
    assert.ok(four, `${id}: 네 가지 목록`);
    const heads = four.items.map((it) => it.head);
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

test('도식은 흐름이 있는 9-1(예약이 도는 흐름)·9-2(일을 떼어 맡기기)·9-3(단계)에만 있고, 모든 수준에 보인다', () => {
  for (const id of ['9-1', '9-2', '9-3']) {
    const s = lessonOf(id).sections.find((x) => x.diagram);
    assert.ok(s, `${id}: 도식 있는 소제목`);
    assert.equal(s.levels, undefined, `${id}: 도식은 모든 수준에 보여요`);
    assert.equal(s.diagram.kind, 'flow', id);
    assert.ok(s.diagram.nodes.length <= 5, `${id}: 노드 5개 이하(모바일)`);
    assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), `${id}: 도식 자리 블록`);
  }
  const labels = lessonOf('9-2').sections.find((x) => x.diagram).diagram.nodes.map((n) => n.label);
  assert.ok(labels.indexOf('메인 에이전트') < labels.indexOf('서브에이전트'), labels.join(' → '));
  assert.equal(lessonOf('9-4').sections.filter((y) => y.diagram).length, 0, '9-4');
});

// 2026-12-06 9장 개편: 예약 실행·서브에이전트·검수 분리를 처음 듣는 사람 기준으로 풀고, 5~7장 용어를 레슨 번호로 가리켜 잇는다.
const beginnerText = (id) => JSON.stringify(v3Sections(lessonOf(id), 'beginner').map((x) => x.section));

test('9-1: 예약을 만나는 세 곳(AI 앱·코딩 에이전트·Actions)과 세션(7-4)·실행 기록을 초보 본문에서 푼다', () => {
  const l = lessonOf('9-1');
  const where = blocksOf(l, 'list').find((b) => b.items.some((it) => /Actions/.test(it.head)));
  assert.ok(where, '예약을 만나는 곳 목록');
  assert.equal(where.items.length, 3);
  const text = beginnerText('9-1');
  for (const re of [/7-1/, /7-3/, /7-4/, /5-9/, /세션/, /실행 기록/]) assert.match(text, re);
  assert.match(l.why.join(' '), /6-4/);
  assert.ok(blocksOf(l, 'callout').some((c) => c.tone === 'caution' && /되돌리기 어려운/.test(c.text)), '되돌리기 어려운 일은 예약에 넣지 않음');
});

test('9-2: 큰 일에서 당부를 잊는 까닭(2-2 컨텍스트 창)부터, 서브에이전트를 하네스(6-5)와 잇는다', () => {
  const seen = v3Sections(lessonOf('9-2'), 'beginner').map((x) => x.section);
  assert.match(JSON.stringify(seen[0]), /2-2/);
  assert.match(JSON.stringify(seen[0]), /이걸 모르면/);
  assert.match(JSON.stringify(seen[1]), /6-5/);
  assert.ok(seen[1].diagram, '서브에이전트를 설명하는 소제목에 도식');
});

test('9-3: 만든 쪽의 확인은 검수가 아니고, PR(5-8·7-2)·자동 검사(Actions 5-9)와 잇는다', () => {
  const l = lessonOf('9-3');
  assert.match(l.why.join(' '), /7-2/);
  const text = beginnerText('9-3');
  for (const re of [/PR/, /5-8/, /7-2/, /5-9/, /7-4/, /새 대화/]) assert.match(text, re);
  assert.ok(l.mistakes.some((m) => /확인했어요/.test(m.title)));
});

test('9-4: 사람 확인을 6-6 승인 요청과, 되돌리기를 7-5와 잇는다', () => {
  const text = beginnerText('9-4');
  assert.match(text, /6-6/);
  assert.match(text, /7-5/);
  assert.ok(lessonOf('9-4').terms.includes('approval-prompt'));
});

test('9장 용어: 앞 장 용어(에이전트·하네스·PR·세션·Actions)를 레슨 terms에 건다', () => {
  assert.ok(['agent', 'session', 'github-actions'].every((t) => lessonOf('9-1').terms.includes(t)));
  assert.ok(['agent', 'harness', 'context-window'].every((t) => lessonOf('9-2').terms.includes(t)));
  assert.ok(['pull-request', 'github-actions', 'test'].every((t) => lessonOf('9-3').terms.includes(t)));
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

test('9장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH9) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('9장 updates: 2026-12-06 개편은 9-1~9-3 major + summary(제목·진도 유지), 9-4 minor', () => {
  for (const id of ['9-1', '9-2', '9-3']) {
    const l = lessonOf(id);
    const major = l.updates.filter((u) => u.level === 'major' && u.date === '2026-12-06');
    assert.equal(major.length, 1, id);
    assert.match(major[0].note, /9장 개편\(진도 유지\)/, id);
    assert.ok(major[0].summary.some((s) => s.includes(l.title)), `${id}: summary에 제목`);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), id);
  }
  assert.deepEqual(lessonOf('9-4').updates.filter((u) => u.date === '2026-12-06').map((u) => u.level), ['minor']);
});

test("9장 학습자 화면에 '해 보기'가 없다(칸 이름은 '실습')", () => {
  for (const l of CH9) {
    assert.doesNotMatch(JSON.stringify({ ...l, updates: undefined }), /해 ?보기/, `${l.id}: 본문`);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.doesNotMatch(html, /해 ?보기/, `${l.id} ${lv}: 화면`);
    }
  }
});

test('9장은 해요체이고, 지어낸 모델·제품 이름·실데이터를 쓰지 않는다', () => {
  for (const l of CH9) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /(합니다|습니다|입니다|됩니다)[.?]/, `${l.id}: 해요체`);
    assert.doesNotMatch(text, /GPT-\d|Claude|Gemini|ChatGPT|Codex|Opus|Sonnet|Haiku|Flash|Pro\b|Plus\b/, `${l.id}: 특정 모델·제품·요금제 이름`);
    // GitHub(5장에서 배운 서비스)와 Actions는 이름을 써도 되지만, 이 사이트를 만드는 실제 저장소 이름은 쓰지 않아요.
    assert.doesNotMatch(text, /ai-orchestrator|github\.com/i, `${l.id}: 사례는 실명 없이`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]|https?:\/\//i, `${l.id}: 연락처·실제 주소`);
  }
});
