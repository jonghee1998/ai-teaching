// 6장 레슨(6-1~6-6, AI에게 손 달아주기)을 형식 3으로 다시 쓴 결과 검사.
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 채팅 AI가 도구를 쓰는 구조(모델 → 앱 → 도구·외부 서비스)는 6-1에 흐름 도식과 번호 단계로 둬요.
// - 커넥터·스킬·플러그인의 AI별 이름·위치는 6-2·6-3 실습의 AI별 차이 블록에만, 확실하지 않은 곳은 TODO(확인 필요)로 둬요.
// - 실습은 선택: 바로 써먹는 6-1~6-4에만 있고, 개념 레슨 6-5(하네스)·6-6(샌드박스)에는 없어요.
// - 2026-12-06 다듬기(run #189 Step 1): 처음 듣는 사람 기준으로 앞 레슨 번호를 정확히 잇고,
//   6-2(커넥터·MCP)·6-5(하네스, 7장 코딩 에이전트와 연결)·6-6(샌드박스·승인)은 다시 써서 updates에 major를 더해요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/6/${id}.json`));
const IDS = ['6-1', '6-2', '6-3', '6-4', '6-5', '6-6'];
const CH6 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const TODO = 'TODO(확인 필요)';
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('6장 여섯 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH6.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 6]),
  );
  for (const l of CH6) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('6장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH6) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
  // 비교는 표로: 도구별 흔적(6-1), 권한 세 단계(6-2), 스킬·커넥터·플러그인(6-3), 하네스 네 부품(6-5), 승인 버튼(6-6)
  for (const id of ['6-1', '6-2', '6-3', '6-5', '6-6']) assert.equal(blocksOf(lessonOf(id), 'table').length, 1, `${id}: 비교 표 하나`);
  assert.deepEqual(
    blocksOf(lessonOf('6-5'), 'table')[0].rows.map((r) => r[0]),
    ['도구', '지시문', '맥락 관리', '권한과 승인'],
  );
  // 순서가 있는 일은 번호 단계로: 도구 요청 순서(6-1), 설치 전 확인(6-3), 소중한 파일 맡기기(6-6)
  for (const id of ['6-1', '6-3', '6-6']) assert.equal(blocksOf(lessonOf(id), 'steps').length, 1, `${id}: 번호 단계 하나`);
});

test('6-1: 모델 → 앱 → 도구·외부 서비스 구조를 흐름 도식으로 보여 주고, 도식은 구조가 있는 6-1·6-4에만 있다', () => {
  const s = lessonOf('6-1').sections.find((x) => x.diagram);
  assert.ok(s, '도식 있는 소제목');
  assert.equal(s.levels, undefined, '도식은 모든 수준에 보여요');
  assert.equal(s.diagram.kind, 'flow');
  const labels = s.diagram.nodes.map((n) => n.label);
  for (const want of ['모델', 'AI 앱', '외부 서비스']) assert.ok(labels.includes(want), want);
  assert.ok(labels.indexOf('모델') < labels.indexOf('AI 앱') && labels.indexOf('AI 앱') < labels.indexOf('외부 서비스'), labels.join(' → '));
  assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), '도식 자리 블록');
  // 에이전트의 되풀이(6-4)는 cycle 도식
  assert.equal(lessonOf('6-4').sections.find((x) => x.diagram).diagram.kind, 'cycle');
  for (const x of CH6.filter((y) => !['6-1', '6-4'].includes(y.id))) assert.equal(x.sections.filter((y) => y.diagram).length, 0, x.id);
});

test('실습은 선택: 6-1~6-4에는 2~3단계로 있고, 개념 레슨 6-5·6-6에는 없다', () => {
  for (const id of ['6-1', '6-2', '6-3', '6-4']) {
    const p = lessonOf(id).practice;
    assert.ok(p, `${id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, id);
    assert.ok(p.prompt.trim() && p.check.trim(), id);
    assert.equal(p.minPlan, 'free', id);
  }
  for (const id of ['6-5', '6-6']) {
    assert.equal(lessonOf(id).practice, undefined, id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: lessonOf(id), level: lv }));
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${id} ${lv}`);
      assert.ok(!html.includes('practice-title'), `${id} ${lv}: 실습 칸 없음`);
    }
  }
});

test('6-2·6-3: 커넥터·스킬·플러그인의 AI별 이름·위치는 실습 차이 블록에만, 확실하지 않은 곳은 TODO(확인 필요)', () => {
  for (const id of ['6-2', '6-3']) {
    const l = lessonOf(id);
    const { byAi } = l.practice;
    assert.deepEqual(Object.keys(byAi).sort(), ['chatgpt', 'claude', 'gemini'], id);
    for (const [ai, b] of Object.entries(byAi)) {
      assert.ok(b.note.includes(TODO), `${id} ${ai}: 메뉴 위치·요금제는 확인 필요`);
      assert.equal(b.steps, undefined, `${id} ${ai}: 공통 단계를 AI마다 복사하지 않아요`);
    }
    // 본문 소제목은 AI 이름·메뉴 이름 없이 일반적으로 써요.
    assert.doesNotMatch(JSON.stringify(l.sections), /ChatGPT|Claude|Gemini|TODO/, id);
  }
  // 6-2 연결 기능은 무료 제공이 확실하지 않아 무료 대안(계정 보안 설정의 연결 앱 점검)을 둬요.
  const p2 = lessonOf('6-2').practice;
  for (const b of Object.values(p2.byAi)) assert.equal(b.paidOnly, true);
  assert.ok(p2.freeAlt.includes('무료'));
  // 6-3 실습은 연습용 가짜 스킬 설명서로 숨은 지시를 찾아요(실제 주소 없음).
  const p3 = lessonOf('6-3').practice;
  assert.match(p3.prompt, /연습용 가짜 스킬/);
  assert.match(p3.prompt, /\(바깥 주소\)/);
  assert.doesNotMatch(p3.prompt, /https?:\/\//);
});

test('6장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 조금 더 소제목은 보통·숙련자만(있으면 하나)', () => {
  // 2026-12-06 다듬기: 6-2·6-5·6-6은 초보 본문을 소제목 4개로 꼼꼼히 풀어서 '조금 더' 자리가 없어요(수준마다 4개 상한).
  const WITH_MORE = ['6-1', '6-3', '6-4'];
  for (const l of CH6) {
    const n = Object.fromEntries(LEVELS.map((lv) => [lv, v3Sections(l, lv).length]));
    for (const lv of LEVELS) assert.ok(n[lv] >= 2 && n[lv] <= 4, `${l.id} ${lv}: 소제목 ${n[lv]}개`);
    assert.equal(n.beginner0, n.beginner, l.id);
    const more = l.sections.filter((s) => s.levels);
    assert.equal(more.length, WITH_MORE.includes(l.id) ? 1 : 0, `${l.id}: 조금 더 소제목 수`);
    assert.equal(n.intermediate, n.beginner + more.length, l.id);
    assert.equal(n.advanced, n.intermediate, l.id);
    for (const m of more) {
      assert.deepEqual(m.levels, ['intermediate', 'advanced'], l.id);
      assert.match(m.title, /^조금 더: /, l.id);
    }
    assert.ok(v3Sections(l, 'beginner0').some((s) => s.section.terms?.length), `${l.id}: 왕초보 용어 풀이 있음`);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
});

test('6장 하네스·샌드박스는 권한·안전으로 설명한다: 규칙 글과 권한 설정의 차이, 승인 버튼의 차이', () => {
  const harness = JSON.stringify(lessonOf('6-5').sections);
  assert.match(harness, /권한 설정/);
  assert.match(harness, /지시문/);
  assert.ok(blocksOf(lessonOf('6-5'), 'callout').some((c) => c.tone === 'caution'), '6-5: 꼭 막을 일은 권한으로(주의)');
  const sandbox = lessonOf('6-6');
  assert.deepEqual(
    blocksOf(sandbox, 'table')[0].rows.map((r) => r[0]),
    ['예(이번만)', '예, 다시 묻지 않기', '아니요'],
  );
  assert.match(sandbox.why.join(' '), /내 계정의 권한/);
});

test('6장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 6장 용어는 6모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH6) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['tool-use', 'prompt-injection', 'mcp', 'connector', 'permission', 'least-privilege', 'plugin', 'skill', 'agent', 'harness', 'sandbox', 'approval-prompt'])
    assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 6, id);
});

test('6장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH6) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('6장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH6) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

test('6장은 해요체이고, 지어낸 모델 이름·실데이터를 쓰지 않는다', () => {
  for (const l of CH6) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /(합니다|습니다|입니다|됩니다)[.?]/, `${l.id}: 해요체`);
    assert.doesNotMatch(text, /GPT-\d|Claude \d|Gemini \d|Opus|Sonnet|Haiku|Flash|Pro\b|Plus\b/, `${l.id}: 특정 모델·요금제 이름`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]|https?:\/\//i, `${l.id}: 연락처·실제 주소`);
  }
});

// ---- 2026-12-06 다듬기(처음 듣는 사람 기준) ----
const bodyText = (l) => JSON.stringify({ ...l, updates: undefined });
const sectionText = (s) => JSON.stringify(s.paragraphs);

test('6장 학습자 글에는 칸 이름 \'해 보기\'가 없고, 레슨 화면에도 없다', () => {
  for (const l of CH6) {
    assert.doesNotMatch(JSON.stringify(l), /해 보기/, l.id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(!html.includes('해 보기'), `${l.id} ${lv}`);
    }
  }
});

test('6장이 가리키는 레슨 번호(예: 5-10, 7-4)는 실제로 있는 레슨이고, 1~7장 안이다', () => {
  for (const l of CH6) {
    const refs = new Set(bodyText(l).match(/(?<![\d,.-])\d{1,2}-\d{1,2}(?![\d-])/g) ?? []);
    for (const ref of refs) {
      const [m] = ref.split('-').map(Number);
      assert.ok(m >= 1 && m <= 7, `${l.id}: ${ref}`);
      assert.doesNotThrow(() => read(`content/lessons/${m}/${ref}.json`), `${l.id}: ${ref} 레슨 없음`);
    }
  }
});

test('6-1: 모델과 AI 앱을 나눠 설명하고, AI 앱을 용어사전에 둔다', () => {
  const l = lessonOf('6-1');
  const s = l.sections.find((x) => x.diagram);
  assert.match(sectionText(s), /AI 앱이라고 불러요/);
  assert.match(sectionText(s), /1-3/);
  assert.ok(s.terms.some((t) => t.word === 'AI 앱'));
  assert.ok(l.terms.includes('ai-app'));
});

test('6-2: 커넥터 → MCP → 권한 → 만든 곳 순서로 개념을 하나씩, 앞 레슨(6-1 도구·5-10 API)에 잇는다', () => {
  const l = lessonOf('6-2');
  const titles = l.sections.map((s) => s.title);
  assert.equal(titles.length, 4);
  assert.match(titles[0], /커넥터/);
  assert.match(titles[1], /^MCP/);
  assert.match(titles[2], /권한/);
  assert.match(titles[3], /만든 곳/);
  const first = sectionText(l.sections[0]);
  for (const ref of ['6-1', '5-10', 'API']) assert.ok(first.includes(ref), `커넥터 소제목: ${ref}`);
  // 커넥터가 일하는 순서는 번호 단계로, 만나는 곳(설정·대화 중·허락 화면)은 목록으로
  assert.ok(l.sections[0].paragraphs.some((b) => b.type === 'steps'));
  const meet = l.sections[0].paragraphs.find((b) => b.type === 'list');
  assert.deepEqual(meet.items.map((i) => i.head), ['설정 화면', '대화 중 안내', '허락 화면']);
  // MCP: 없으면/있으면/내가 만나는 곳
  const mcp = l.sections[1].paragraphs.find((b) => b.type === 'list');
  assert.deepEqual(mcp.items.map((i) => i.head), ['MCP가 없으면', 'MCP가 있으면', '내가 만나는 곳']);
  // 메일 속 숨은 문장 + 보내기 권한 위험은 모든 수준에 보이는 주의 한 줄
  const caution = blocksOf(l, 'callout').filter((c) => c.tone === 'caution');
  assert.ok(caution.some((c) => /숨겨/.test(c.text) && /보내기 권한/.test(c.text)), '숨은 문장 주의');
  assert.equal(l.sections.filter((s) => s.levels).length, 0);
  for (const id of ['api', 'ai-app']) assert.ok(l.terms.includes(id), id);
});

test('6-5: 하네스를 앞 장 조각(6-1·6-2·6-4)으로 소개하고, 네 부품마다 없으면 생기는 일과 7장에서 만나는 곳을 둔다', () => {
  const l = lessonOf('6-5');
  const intro = l.sections[0];
  const pieces = intro.paragraphs.find((b) => b.type === 'list');
  for (const ref of ['6-1', '6-2', '6-4']) assert.ok(JSON.stringify(pieces).includes(ref), ref);
  const table = blocksOf(l, 'table')[0];
  assert.deepEqual(table.head, ['부품', '하는 일', '없으면', '7장에서 만나는 곳']);
  for (const r of table.rows) assert.ok(r.every((c) => c.trim()), r[0]);
  // 7장 코딩 에이전트와 잇기: 규칙 파일(7-4)·권한(7-6)·코딩 에이전트(7-1)·클라우드(7-3)
  const body = bodyText(l);
  for (const ref of ['7-1', '7-3', '7-4', '7-6', '코딩 에이전트', '규칙 파일']) assert.ok(body.includes(ref), ref);
  const last = l.sections.at(-1);
  assert.match(last.title, /7장/);
  assert.equal(last.paragraphs.filter((b) => b.type === 'steps').length, 1, '코딩 에이전트를 처음 켤 때 만나는 순서');
  // 맥락 관리는 2-2 컨텍스트 창에 기대어 설명해요
  assert.match(body, /2-2에서 본 컨텍스트 창/);
  for (const id of ['instructions', 'context-management', 'coding-agent', 'rules-file']) assert.ok(l.terms.includes(id), id);
});

test('6-6: 내 계정으로 일한다 → 승인 요청 읽기 → 다시 묻지 않기 → 샌드박스 순서, 5-4 터미널과 7장에 잇는다', () => {
  const l = lessonOf('6-6');
  const titles = l.sections.map((s) => s.title);
  assert.equal(titles.length, 4);
  assert.match(titles[0], /내 계정/);
  assert.match(titles[1], /승인 요청/);
  assert.match(titles[2], /다시 묻지 않기/);
  assert.match(titles[3], /샌드박스/);
  const body = bodyText(l);
  for (const ref of ['5-4', '6-5', '7-3', '코딩 에이전트']) assert.ok(body.includes(ref), ref);
  // 샌드박스가 없으면 생기는 일과, 샌드박스가 못 막는 것(주의)
  const sandbox = sectionText(l.sections[3]);
  assert.match(sandbox, /샌드박스가 없으면/);
  assert.ok(l.sections[3].paragraphs.some((b) => b.type === 'callout' && b.tone === 'caution'));
  assert.equal(l.sections.filter((s) => s.levels).length, 0);
});

test('6장 새 용어(AI 앱·지시문·맥락 관리·실행 파일·자동 명령)는 6모듈 용어사전에 있고, 쓰는 레슨 terms에 있다', () => {
  const need = { 'ai-app': ['6-1', '6-2', '6-5'], instructions: ['6-5'], 'context-management': ['6-5'], executable: ['6-3'], hook: ['6-3'] };
  for (const [id, lessons] of Object.entries(need)) {
    const g = GLOSSARY.find((t) => t.id === id);
    assert.ok(g, id);
    assert.equal(g.module, 6, id);
    for (const lid of lessons) assert.ok(lessonOf(lid).terms.includes(id), `${lid}: ${id}`);
  }
});

test('6장 updates(2026-12-06): 다시 쓴 6-2·6-5·6-6은 major+summary(진도 유지), 조금 고친 6-1·6-3·6-4는 minor', () => {
  for (const id of ['6-2', '6-5', '6-6']) {
    const last = lessonOf(id).updates.at(-1);
    assert.equal(last.date, '2026-12-06', id);
    assert.equal(last.level, 'major', id);
    assert.ok(last.summary.length >= 1 && last.summary.length <= 3, id);
    assert.ok(last.summary.some((s) => s.includes('끝낸 진도는 그대로예요')), id);
  }
  for (const id of ['6-1', '6-3', '6-4']) {
    const last = lessonOf(id).updates.at(-1);
    assert.deepEqual([last.date, last.level], ['2026-12-06', 'minor'], id);
    assert.equal(last.summary, undefined, id);
  }
});
