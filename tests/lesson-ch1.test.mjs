// 1장 레슨(1-1~1-4)을 형식 3으로 다시 쓴 결과 검사.
// - 1-1 초보(beginner) 본문은 확정 본보기(docs/content/LESSON_V3_EXEMPLAR.md)와 글자 그대로 같아요.
// - 네 레슨 모두 형식 3 스키마·분량·금지 표현 검사를 통과하고, 도식은 1-3에만 있어요.
// - 수준별 차이는 왕초보 용어 풀이와 보통·숙련자 '조금 더' 소제목뿐이에요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LessonV3View } from '../app/learn/[lesson]/LessonV3View.ts';
import { LEVELS, isLessonV3, validateLesson } from '../lib/curriculum.ts';
import { glossaryIds } from '../lib/glossary.ts';
import { lessonStyleProblems } from '../lib/lesson-style.ts';
import { v3Sections } from '../lib/lesson-view.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import { loadIconNames } from './helpers/icons.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const lessonOf = (id) => JSON.parse(read(`content/lessons/1/${id}.json`));
const IDS = ['1-1', '1-2', '1-3', '1-4'];
const CH1 = IDS.map(lessonOf);
const GLOSSARY = JSON.parse(read('content/glossary.json'));
const GLOSSARY_IDS = glossaryIds(GLOSSARY);
const ICONS = loadIconNames();
const T3 = UI_TEXT.lessonV3;

/** 소제목 블록을 본보기 마크다운 줄로: 문단·강조 한 줄은 그 글 한 줄, 점 목록은 '- ', 단계는 '1. ', 표는 '| … |', 도식 자리는 없음 */
function blockLines(b) {
  if (typeof b === 'string') return [b];
  if (b.type === 'p' || b.type === 'callout') return [b.text];
  if (b.type === 'list') return b.items.map((it) => (typeof it === 'string' ? `- ${it}` : `- **${it.head}** ${it.text}`));
  if (b.type === 'steps') return b.items.map((it, i) => `${i + 1}. ${it}`);
  if (b.type === 'table') return [b.head, ...b.rows].map((r) => `| ${r.join(' | ')} |`);
  return [];
}

/** 수준 하나에 보이는 본문을 확정 본보기와 같은 마크다운 모양으로 만들어요(실습은 공통 단계, 체크는 질문만). */
function asExemplar(lesson, level) {
  const out = [`**${T3.learn}**`, ...lesson.learn.map((s) => `- ${s}`), '', `**${T3.why}**`, ...lesson.why, ''];
  for (const { section } of v3Sections(lesson, level)) {
    out.push(`**${section.title}**`, ...section.paragraphs.flatMap(blockLines));
    for (const t of section.terms ?? []) out.push(`${t.word}: ${t.plain}`);
    out.push('');
  }
  out.push(`**${T3.mistakes}**`, ...lesson.mistakes.map((m) => `- **${m.title}** ${m.body}`), '');
  out.push(`**${T3.practice}**`, ...lesson.practice.steps.map((s, i) => `${i + 1}. ${s}`), '');
  out.push(`**${T3.quiz}**`, ...lesson.quiz.map((q) => `- ${q.q}`));
  return out.join('\n');
}

/** 확정 문서의 1-1 본보기 블록(알게 되는 것 ~ 체크 질문 끝) */
function exemplarBlock() {
  const doc = read('docs/content/LESSON_V3_EXEMPLAR.md');
  const from = doc.indexOf(`**${T3.learn}**`, doc.indexOf('## 확정 본보기: 1-1'));
  const endMark = '가장 먼저 의심할 것은?';
  const end = doc.indexOf(endMark, from);
  assert.ok(from > 0 && end > from, '본보기 블록을 못 찾음');
  return doc.slice(from, end + endMark.length);
}

/**
 * 본보기 줄과 파일 줄을 글자 그대로 맞춰 봐요. 허용하는 차이는 하나뿐이에요:
 * 본보기의 4문장 문단 한 줄을 파일은 문단 둘로 나눠 두므로, 연속한 본문 문단 줄을 공백 하나로 이어 붙여 본보기 줄과 같으면 돼요.
 * 문장 안 공백·문장부호·빈 줄·목록 기호는 그대로 비교해요(공백을 모으지 않아요).
 * 같지 않으면 처음 어긋난 본보기 줄을 돌려줘요(같으면 null).
 */
function exemplarMismatch(exemplar, file) {
  const want = exemplar.split('\n');
  const got = file.split('\n');
  const prose = (x) => x !== '' && !/^(\*\*|- |\d+\. )/.test(x);
  let j = 0;
  for (const line of want) {
    if (j >= got.length) return line;
    let joined = got[j++];
    while (joined !== line && prose(line) && prose(joined) && j < got.length && prose(got[j]) && line.startsWith(`${joined} `)) {
      joined = `${joined} ${got[j++]}`;
    }
    if (joined !== line) return line;
  }
  return j === got.length ? null : `(파일에 남은 줄) ${got[j]}`;
}

test('본보기 비교는 문단 나누기만 허용하고 공백·문장부호 차이는 잡는다', () => {
  const ex = '**제목**\n가요. 나요.\n\n- 목록';
  assert.equal(exemplarMismatch(ex, '**제목**\n가요.\n나요.\n\n- 목록'), null);
  assert.equal(exemplarMismatch(ex, ex), null);
  assert.notEqual(exemplarMismatch(ex, '**제목**\n가요.  나요.\n\n- 목록'), null, '문장 안 공백 두 칸');
  assert.notEqual(exemplarMismatch(ex, '**제목**\n가요, 나요.\n\n- 목록'), null, '문장부호');
  assert.notEqual(exemplarMismatch(ex, '**제목**\n가요. 나요.\n- 목록'), null, '빈 줄 빠짐');
  assert.notEqual(exemplarMismatch(ex, '**제목**\n가요. 나요.\n\n- 목록\n- 더'), null, '줄이 더 있음');
  assert.notEqual(exemplarMismatch(ex, '**제목** 가요. 나요.\n\n- 목록'), null, '제목 줄은 잇지 않아요');
});

test('1-1 초보 본문은 확정 본보기와 글자 그대로 같다', () => {
  const l = lessonOf('1-1');
  assert.equal(l.title, 'AI에게 파일 주기');
  assert.equal(exemplarMismatch(exemplarBlock(), asExemplar(l, 'beginner')), null);
});

test('1-1 수준별 차이: 왕초보는 서버·PDF 풀이 한 줄씩, 보통·숙련자는 조금 더 소제목 하나, 본문은 같다', () => {
  const l = lessonOf('1-1');
  const words = v3Sections(l, 'beginner0').flatMap((s) => (s.section.terms ?? []).map((t) => t.word));
  assert.deepEqual(words, ['서버', 'PDF']);
  // 왕초보 본문 = 초보 본문 + 용어 풀이 줄
  const b0 = asExemplar(l, 'beginner0').split('\n');
  const b = asExemplar(l, 'beginner').split('\n');
  assert.deepEqual(
    b0.filter((x) => !/^(서버|PDF): /.test(x)),
    b,
  );
  for (const lv of ['intermediate', 'advanced']) {
    const titles = v3Sections(l, lv).map((s) => s.section.title);
    assert.equal(titles.length, 3, lv);
    assert.match(titles[2], /^조금 더: /);
  }
  // 체크: 본보기 질문 두 개, 문제마다 정답 하나 + 그럴듯한 오답 둘, 해설 있음
  assert.equal(l.quiz.length, 2);
  for (const q of l.quiz) {
    assert.equal(q.choices.length, 3, q.q);
    assert.ok(q.why.length >= 60, `${q.q}: 해설에 오답 이유까지`);
  }
});

test('1장 네 레슨은 형식 3이고 스키마·분량·금지 표현 검사를 통과한다', () => {
  assert.deepEqual(
    CH1.map((l) => [l.id, l.title]),
    [
      ['1-1', 'AI에게 파일 주기'],
      ['1-2', '내 대화는 어디에 저장되나요'],
      ['1-3', 'AI는 어디서 돌아가나요'],
      ['1-4', '클라우드와 올려도 되는 것'],
    ],
  );
  for (const l of CH1) {
    assert.equal(l.format, 3, l.id);
    assert.ok(isLessonV3(l), l.id);
    assert.deepEqual(validateLesson(l, GLOSSARY_IDS, ICONS), [], l.id);
    assert.deepEqual(lessonStyleProblems(l), [], l.id);
    for (const key of ['summary', 'byLevel', 'diagram']) assert.equal(l[key], undefined, `${l.id}: ${key} 없음`);
  }
});

test('도식은 1-3에만, 그것도 소제목 안에 하나(요청 → 서버 → 응답 흐름)', () => {
  for (const l of CH1) {
    const n = l.sections.filter((s) => s.diagram).length;
    assert.equal(n, l.id === '1-3' ? 1 : 0, `${l.id}: 도식 ${n}개`);
  }
  const d = lessonOf('1-3').sections.find((s) => s.diagram).diagram;
  assert.equal(d.kind, 'flow');
  assert.deepEqual(
    d.nodes.map((n) => n.label),
    ['내 폰·컴퓨터', '요청', '서버', '응답'],
  );
});

test('1장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이, 보통·숙련자만 조금 더 소제목 하나', () => {
  for (const l of CH1) {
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

test('1장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH1) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  for (const id of ['pdf', 'account', 'backup']) assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 1, id);
});

test('1장 실습: 내 AI로 하는 실제 일(2~3단계·확인할 것), 억지 실습 없음, 유료 기능 없음', () => {
  for (const l of CH1) {
    const p = l.practice;
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, l.id);
    assert.ok(p.check.trim().length > 0, l.id);
    assert.equal(p.minPlan, 'free', l.id);
    const text = JSON.stringify(p);
    for (const ban of ['비행기 모드', '와이파이를 끄', '인터넷 선']) assert.ok(!text.includes(ban), `${l.id}: 억지 실습 '${ban}'`);
  }
  // '안 써봄' 가입 안내는 1장 첫 실습(1-1)에만
  assert.equal(lessonOf('1-1').practice.byAi?.none?.via, 'chatgpt');
  for (const id of ['1-2', '1-3', '1-4']) assert.equal(lessonOf(id).practice.byAi?.none, undefined, id);
});

test('1장 네 레슨은 모든 수준에서 형식 3 화면으로 그려지고 lede·3줄 요약이 없다', () => {
  for (const l of CH1) {
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.ok(html.includes('class="v3-toc"') && !html.includes(T3.learn) && !html.includes(T3.why), `${l.id} ${lv}`);
      assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), `${l.id} ${lv}`);
      for (const cls of ['class="lede"', 'class="sum"', 'class="note"']) assert.ok(!html.includes(cls), `${l.id} ${lv}: ${cls}`);
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
});
