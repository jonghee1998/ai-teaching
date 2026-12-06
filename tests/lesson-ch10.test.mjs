// 10장 레슨(10-1~10-4, 졸업 프로젝트)을 형식 3으로 다시 쓴 결과 검사.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 장 흐름(문제 고르기 → 쪼개기 → AI에 맡기기 → 검증 → 정리)은 10-1에 번호 단계로 둬요.
// - 실습 중심: 네 레슨 모두 실습이 있고, 하나의 내 프로젝트로 이어져요(일반 대화만, 무료).
// - 자기 점검 체크리스트는 10-4에 점 목록으로 둬요.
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
const lessonOf = (id) => JSON.parse(read(`content/lessons/10/${id}.json`));
const IDS = ['10-1', '10-2', '10-3', '10-4'];
const CH10 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const NON_PARAGRAPH = ['list', 'steps', 'table', 'callout'];
const blocksOf = (l, type) => l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && b.type === type));

test('10장 네 레슨은 형식 3이고 스키마·분량·금지 표현·구조 검사를 통과한다(id·순서 그대로)', () => {
  assert.deepEqual(
    CH10.map((l) => [l.id, l.module]),
    IDS.map((id) => [id, 10]),
  );
  for (const l of CH10) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    assert.deepEqual(v3StructureProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('10장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH10) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
});

test('10-1: 장 흐름(문제 고르기 → 쪼개기 → AI에 맡기기 → 검증 → 정리)을 번호 단계로 보여 준다', () => {
  const steps = blocksOf(lessonOf('10-1'), 'steps');
  assert.equal(steps.length, 1);
  const heads = steps[0].items.map((s) => s.split(':')[0]);
  assert.deepEqual(heads, ['문제 고르기', '쪼개기', 'AI에 맡기기', '검증하기', '정리하기']);
  // 후보를 거르는 세 물음은 표로
  assert.equal(blocksOf(lessonOf('10-1'), 'table')[0].rows.length, 3);
  // 순서가 있는 일은 번호 단계로: 단계 쪼개기(10-2), 한 단계씩 맡기기(10-3)
  for (const id of ['10-2', '10-3']) assert.equal(blocksOf(lessonOf(id), 'steps').length, 1, `${id}: 번호 단계 하나`);
  // 시험 예시 세 개(평범·까다로움·이상함)는 표로
  assert.deepEqual(
    blocksOf(lessonOf('10-3'), 'table')[0].rows.map((r) => r[0]),
    ['평범한 것', '까다로운 것', '이상한 것'],
  );
});

test('10-4: 자기 점검 체크리스트를 점 목록으로 두고, 정리할 것은 목록, 돌아보기는 숫자 표로', () => {
  const l = lessonOf('10-4');
  const lists = blocksOf(l, 'list');
  const checklist = lists.find((b) => b.items.every((it) => typeof it === 'string'));
  assert.ok(checklist, '자기 점검 목록');
  assert.ok(checklist.items.length >= 4, '점검 항목 4개 이상');
  assert.ok(checklist.items.some((it) => it.includes('완료 기준')));
  assert.ok(checklist.items.some((it) => it.includes('다시 돌려')));
  assert.ok(checklist.items.some((it) => it.includes('개인 정보')));
  assert.ok(lists.some((b) => b.items.some((it) => typeof it === 'object' && it.head === '마지막 프롬프트')), '한 파일에 모을 것');
  assert.ok(blocksOf(l, 'table')[0].rows.some((r) => /\d+분/.test(r[1])), '돌아보기는 숫자로');
});

test('10장은 실습 중심: 네 레슨 모두 실습이 2~3단계로 있고, 일반 대화만 써서 무료·AI별 차이 블록 없음', () => {
  for (const l of CH10) {
    const p = l.practice;
    assert.ok(p, `${l.id}: 실습 있음`);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, l.id);
    assert.ok(p.prompt.trim() && p.check.trim(), l.id);
    assert.equal(p.minPlan, 'free', l.id);
    assert.equal(p.byAi, undefined, `${l.id}: 일반 대화만 써서 AI별 차이 없음`);
  }
  // 하나의 내 프로젝트로 이어져요: 10-2는 10-1의 문제 한 줄, 10-3은 10-2의 단계·기준을 받아요.
  assert.match(lessonOf('10-2').practice.steps[0], /10-1/);
  assert.match(lessonOf('10-3').practice.steps[0], /10-2/);
  // 시험 예시는 지어낸 이름으로
  assert.match(lessonOf('10-3').practice.prompt, /회원1, 회원2/);
});

test('10장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH10) {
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

test('10장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 10장 용어는 10모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH10) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['problem-statement', 'scope', 'milestone', 'regression-check', 'retrospective'])
    assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 10, id);
});

test('10장 체크: 레슨마다 3문제(상황 판단 포함), 보기 3개, 해설에 오답 이유까지', () => {
  for (const l of CH10) {
    assert.equal(l.quiz.length, 3, `${l.id}: 예전과 같은 3문제(퀴즈 수 상한 그대로)`);
    assert.ok(l.quiz.some((q) => q.kind === 'situation'), l.id);
    for (const q of l.quiz) {
      assert.equal(q.choices.length, 3, `${l.id} ${q.q}`);
      assert.ok(q.why.length >= 80, `${l.id} ${q.q}: 해설에 오답 이유까지`);
    }
  }
});

test('10장 updates: 형식 3 개편(진도 유지) major 기록, summary에 진도 유지 안내', () => {
  for (const l of CH10) {
    const major = (l.updates ?? []).filter((u) => u.level === 'major' && u.note.includes('형식 3 개편(진도 유지)'));
    assert.equal(major.length, 1, l.id);
    assert.equal(major[0].date, '2026-12-05', l.id);
    assert.ok(major[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
  }
});

// 2026-12-06 10장 다듬기: 8장처럼 인터넷 공개(배포)는 필수가 아니고, 정리한 것은 GitHub 비공개 저장소에 올려 둬요.
const beginnerText = (l) => JSON.stringify(v3Sections(l, 'beginner').map((x) => x.section));

test('10장 다듬기: 배포는 필수가 아니고, 정리한 것은 GitHub 비공개 저장소에 올린다', () => {
  const b1 = beginnerText(lessonOf('10-1'));
  assert.match(b1, /배포\(5-12\)는 필수가 아니고/, '10-1: 배포는 선택');
  assert.match(b1, /8장처럼/, '10-1: 웹페이지라면 8장처럼 내 컴퓨터와 GitHub에서 열어요');
  assert.match(b1, /GitHub 비공개 저장소/, '10-1: 마지막에 저장소에 올린다는 안내');
  const l4 = lessonOf('10-4');
  const b4 = beginnerText(l4);
  assert.match(b4, /README\.md/);
  assert.match(b4, /배포\(5-12\)는 하지 않아도 돼요/, '10-4: 배포는 하지 않아도 돼요');
  const save = blocksOf(l4, 'steps')[0];
  assert.ok(save, '10-4: 올리는 순서는 번호 단계');
  assert.ok(save.items.some((s) => s.includes('커밋') && s.includes('push')), save.items.join(' / '));
  const checklist = blocksOf(l4, 'list').find((b) => b.items.every((it) => typeof it === 'string'));
  assert.ok(checklist.items.some((it) => it.includes('비공개 저장소에 push')), '자기 점검에 push 확인');
  assert.match(l4.practice.steps[0], /비공개 저장소에 push/);
  // '프로젝트 기능'(3-4)과 졸업 프로젝트를 구별해 줘요(조금 더)
  assert.match(JSON.stringify(lessonOf('10-1').sections.find((s) => s.levels)), /3-4의 프로젝트 기능/);
  // 배포를 해야 끝난다고 말하는 문장이 없어요
  for (const l of CH10) assert.doesNotMatch(JSON.stringify({ ...l, updates: undefined }), /배포(해야|를 해야|까지 해야)/, l.id);
});

test('10장 다듬기 updates(2026-12-06): 10-4는 major(summary에 진도 유지), 10-1~10-3은 minor', () => {
  const u4 = lessonOf('10-4').updates.filter((x) => x.date === '2026-12-06');
  assert.equal(u4.length, 1);
  assert.equal(u4[0].level, 'major');
  assert.ok(u4[0].summary.some((s) => s.includes('끝낸 진도는 그대로예요')));
  for (const id of ['10-1', '10-2', '10-3'])
    assert.deepEqual(
      lessonOf(id).updates.filter((x) => x.date === '2026-12-06').map((x) => x.level),
      ['minor'],
      id,
    );
});

test("10장 학습자 화면에는 '해 보기'가 없다", () => {
  for (const l of CH10) {
    assert.doesNotMatch(JSON.stringify({ ...l, updates: undefined }), /해 ?보기/, l.id);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.doesNotMatch(html, /해 ?보기/, `${l.id} ${lv}`);
    }
  }
});

test('10장은 해요체이고, 지어낸 모델 이름·실데이터를 쓰지 않는다', () => {
  for (const l of CH10) {
    const text = JSON.stringify({ ...l, updates: undefined });
    assert.doesNotMatch(text, /(합니다|습니다|입니다|됩니다)[.?]/, `${l.id}: 해요체`);
    assert.doesNotMatch(text, /ChatGPT|Claude|Gemini|GPT-\d|Opus|Sonnet|Haiku|Flash|Pro\b|Plus\b/, `${l.id}: 특정 AI·모델·요금제 이름`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]|https?:\/\//i, `${l.id}: 연락처·실제 주소`);
  }
});
