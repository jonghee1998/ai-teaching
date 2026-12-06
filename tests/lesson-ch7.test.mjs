// 7장 레슨(7-1~7-6, 코딩 에이전트 원리)을 형식 3으로 다시 쓴 결과 검사.
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 장 지침: 작동 순서(읽기→계획→수정→테스트→PR)는 7-2에 번호 단계와 도식으로, 클라우드 vs 로컬은 7-3에 비교 표로 둬요.
// - 제품·요금제별 차이는 7-3 실습의 AI별 차이 블록에만 두고, 요금제 포함 여부는 TODO(확인 필요)로 남겨요.
// - 실습은 선택: 바로 써먹는 7-2~7-5에만 있고, 개념 레슨 7-1과 안전 원칙 레슨 7-6에는 없어요.
// - 2026-12-06 다듬기(run #189 Step 2): 5장(터미널·실행·Git·GitHub)과 6장(도구·하네스·승인)의 레슨 번호를 정확히 잇고,
//   7-1(코딩 에이전트)·7-2(테스트·변경 내역·PR)는 다시 써서 updates에 major를, 7-3~7-6은 minor를 더해요.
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

test('실습은 선택: 7-2~7-5만 있고 2~3단계·무료로 끝까지, 7-1·7-6은 없다', () => {
  for (const l of CH7) {
    const p = l.practice;
    if (l.id === '7-1' || l.id === '7-6') {
      assert.equal(p, undefined, `${l.id}: 실습 없음`);
      continue;
    }
    assert.ok(p, `${l.id}: 실습 있음`);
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
    assert.equal(by[ai].paidOnly, undefined, `${ai}: 실습 자체는 무료로 돼요`);
  }
  for (const l of CH7.filter((x) => x.id !== '7-3')) assert.equal(l.practice?.byAi, undefined, l.id);
});

test('7장 실습 칸은 있는 레슨에만 그려지고, 용어 풀이는 왕초보만 본다', () => {
  for (const l of CH7)
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(html.includes(`id="learn-title">${T3.learn}<`), `${l.id} ${lv}`);
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${l.id} ${lv}`);
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
});

test('7장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 조금 더 소제목은 보통·숙련자만(있으면 하나)', () => {
  // 2026-12-06 다듬기: 7-1·7-2는 초보 본문을 소제목 4개로 꼼꼼히 풀어서 '조금 더' 자리가 없어요(수준마다 4개 상한).
  const WITH_MORE = ['7-3', '7-4', '7-5', '7-6'];
  for (const l of CH7) {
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

// ---- 2026-12-06 다듬기(처음 듣는 사람 기준, run #189 Step 2) ----
const bodyText = (l) => JSON.stringify({ ...l, updates: undefined });
const sectionText = (s) => JSON.stringify(s.paragraphs);

test('7장 학습자 글에는 칸 이름 \'해 보기\'가 없고, 레슨 화면에도 없다', () => {
  for (const l of CH7) {
    assert.doesNotMatch(JSON.stringify(l), /해 보기/, l.id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(!html.includes('해 보기'), `${l.id} ${lv}`);
    }
  }
});

test('7장이 가리키는 레슨 번호(예: 5-7, 6-5)는 실제로 있는 레슨이고, 1~7장 안이다', () => {
  for (const l of CH7) {
    const refs = new Set(bodyText(l).match(/(?<![\d,.-])\d{1,2}-\d{1,2}(?![\d-])/g) ?? []);
    for (const ref of refs) {
      const [m] = ref.split('-').map(Number);
      assert.ok(m >= 1 && m <= 7, `${l.id}: ${ref}`);
      assert.doesNotThrow(() => read(`content/lessons/${m}/${ref}.json`), `${l.id}: ${ref} 레슨 없음`);
    }
  }
});

test('7-1: 채팅 AI로 고칠 때 내 일(5-3·5-4·5-6), 도구·에이전트·하네스(6-1·6-4·6-5), 만나는 곳을 잇는다', () => {
  const l = lessonOf('7-1');
  const titles = l.sections.map((s) => s.title);
  assert.equal(titles.length, 4);
  assert.match(titles[2], /만나요/);
  const body = bodyText(l);
  for (const ref of ['5-3', '5-4', '5-5', '5-6', '6-1', '6-4', '6-5', '6-6', '7-3']) assert.ok(body.includes(ref), ref);
  // 채팅 AI로 고칠 때 내가 하는 일은 번호 단계로
  assert.ok(l.sections[0].paragraphs.some((b) => b.type === 'steps'));
  // 만나는 곳: 터미널·VS Code 확장·웹 화면
  const meet = l.sections[2].paragraphs.find((b) => b.type === 'list');
  assert.deepEqual(meet.items.map((i) => i.head), ['터미널', 'VS Code 확장', '웹 화면']);
  // 프로젝트 폴더를 처음 나오는 소제목에서 풀어요
  assert.ok(l.sections[1].terms.some((t) => t.word === '프로젝트 폴더'));
  assert.match(sectionText(l.sections[1]), /프로젝트 폴더는/);
  assert.equal(l.sections.filter((s) => s.levels).length, 0);
});

test('7-2: 다섯 단계 뒤에 테스트 → 변경 내역 → PR을 소제목 하나씩, 없으면·만나는 곳과 함께 푼다', () => {
  const l = lessonOf('7-2');
  const titles = l.sections.map((s) => s.title);
  assert.equal(titles.length, 4);
  assert.match(titles[1], /^테스트/);
  assert.match(titles[2], /^변경 내역/);
  assert.match(titles[3], /^PR/);
  assert.deepEqual(l.sections.slice(1).map((s) => s.terms?.[0]?.word), ['테스트', '변경 내역', 'PR(풀 리퀘스트)']);
  for (const s of l.sections.slice(1)) {
    const list = s.paragraphs.find((b) => b.type === 'list');
    const heads = list.items.map((i) => i.head);
    assert.ok(heads.some((x) => /없으면$/.test(x)), `${s.title}: 없으면`);
    assert.ok(heads.includes('내가 만나는 곳'), `${s.title}: 내가 만나는 곳`);
  }
  // PR은 '저장 지점(커밋) 묶음을 검토받으려고 올리는 요청'으로, 5-7·5-8·5-9에 잇는다
  const pr = sectionText(l.sections[3]);
  assert.match(titles[3], /저장 지점 묶음을 검토받으려고 올리는 요청/);
  for (const ref of ['5-7', '5-8', '5-9', '커밋', '브랜치', 'push']) assert.ok(pr.includes(ref), `PR: ${ref}`);
  // 코드를 인터넷에 올리는 건 필수가 아니에요: PR 없이 로컬에서 끝내는 길도 적는다
  assert.match(pr, /내 컴퓨터에만 둔다면/);
  // 변경 내역은 5-7에서 본 화면으로 잇는다
  assert.match(sectionText(l.sections[2]), /5-7/);
  assert.equal(l.sections.filter((s) => s.levels).length, 0);
});

test('7-3: 클라우드 vs 로컬을 1-3·1-4(서버·클라우드)·5-5(로컬)·5-9(GitHub의 컴퓨터)와 잇고, 로컬만으로도 된다고 적는다', () => {
  const l = lessonOf('7-3');
  const first = sectionText(l.sections[0]);
  for (const ref of ['1-3', '1-4', '5-5', '5-9']) assert.ok(first.includes(ref), ref);
  assert.match(sectionText(l.sections[1]), /필수가 아니에요/);
  for (const id of ['server', 'cloud', 'local']) assert.ok(l.terms.includes(id), id);
});

test('7-4~7-6은 앞 레슨(2-2·6-5·5-7·5-10·5-12·6-6)에 기대어 이어진다', () => {
  const need = { '7-4': ['2-2', '6-5', '7-1', '7-2'], '7-5': ['5-7', '7-2'], '7-6': ['5-10', '5-12', '6-5', '6-6'] };
  for (const [id, refs] of Object.entries(need)) {
    const body = bodyText(lessonOf(id));
    for (const ref of refs) assert.ok(body.includes(ref), `${id}: ${ref}`);
  }
});

test('7장 새 용어(프로젝트 폴더·복원 지점)는 7모듈 용어사전에 있고, 쓰는 레슨 terms에 있다', () => {
  const need = { 'project-folder': ['7-1', '7-2', '7-4', '7-6'], checkpoint: ['7-5'] };
  for (const [id, lessons] of Object.entries(need)) {
    const g = GLOSSARY.find((t) => t.id === id);
    assert.ok(g, id);
    assert.equal(g.module, 7, id);
    for (const lid of lessons) assert.ok(lessonOf(lid).terms.includes(id), `${lid}: ${id}`);
  }
});

test('7장 updates(2026-12-06): 다시 쓴 7-1·7-2는 major+summary(진도 유지), 조금 고친 7-3~7-6은 minor', () => {
  for (const id of ['7-1', '7-2']) {
    const last = lessonOf(id).updates.at(-1);
    assert.equal(last.date, '2026-12-06', id);
    assert.equal(last.level, 'major', id);
    assert.ok(last.summary.length >= 1 && last.summary.length <= 3, id);
    assert.ok(last.summary.some((s) => s.includes('끝낸 진도는 그대로예요')), id);
  }
  for (const id of ['7-3', '7-4', '7-5', '7-6']) {
    const last = lessonOf(id).updates.at(-1);
    assert.deepEqual([last.date, last.level], ['2026-12-06', 'minor'], id);
    assert.equal(last.summary, undefined, id);
  }
});
