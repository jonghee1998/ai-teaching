// 5장 앞부분(5-1~5-6)을 '코드를 처음 보는 사람' 기준으로 다시 쓴 결과 검사(2026-12-06, run #181 Step 2).
// - 여섯 레슨 모두 형식 3 스키마·분량·금지 표현·구조(연속 문단·비문단 요소) 검사를 통과해요.
// - 순서: 5-1 코드 → 5-2 실행 → 5-3 VS Code → 5-4 터미널 → 5-5 실행 방법 비교 → 5-6 VS Code에서 종류별 실행.
// - 5-1~5-4는 Git·GitHub·API를 쓰지 않아요(앞에서 설명하지 않은 개념). 5-5는 비교 표에서 이름만 '5-9'로 가리켜요.
// - 5-3은 VS Code 화면 구조를 screen 안내 도식(가짜 화면 틀 + 번호 설명)으로 보여 줘요.
// - 5-6은 종류(HTML·파이썬·자바스크립트)마다 번호 단계를 둬요.
// - 진도는 되돌리지 않아요: id는 그대로, updates에 2026-12-06 major(summary에 '끝낸 진도는 그대로예요')를 더해요.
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
/** 학습자에게 보이는 레슨 글(변경 기록 updates는 예전 제목을 그대로 남겨서 빼요) */
const bodyText = (l) => JSON.stringify({ ...l, updates: undefined });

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

test('5장 제목은 코드를 처음 보는 사람의 순서다: 코드 → 실행 → VS Code → 터미널 → 실행 방법 → 종류별 실행', () => {
  assert.deepEqual(
    CH5.map((l) => l.title),
    [
      '코드란 무엇인가요',
      '코드가 실행된다는 것',
      '코드 편집기: VS Code',
      '터미널: 글자로 컴퓨터에게 일 시키기',
      'AI가 만들어 준 코드를 실행하는 방법들',
      'VS Code에서 실행하기: 종류별로',
    ],
  );
});

test('5-1~5-4에는 Git·GitHub·API가 없다(앞에서 설명하지 않은 개념), 5-5는 비교 표에서 이름만 5-9로 가리킨다', () => {
  const banned = /Git|깃|\bAPI\b/;
  for (const id of ['5-1', '5-2', '5-3', '5-4']) {
    const l = lessonOf(id);
    assert.doesNotMatch(bodyText(l), banned, `${id}: 본문`);
    for (const t of ['git', 'github', 'repository', 'commit', 'api', 'api-key']) assert.ok(!l.terms.includes(t), `${id}: terms ${t}`);
  }
  const l = lessonOf('5-5');
  const [table] = blocksOf(l, 'table');
  const githubRows = table.rows.filter((r) => r.join(' ').includes('GitHub'));
  assert.equal(githubRows.length, 1, '표의 한 줄에서만');
  assert.match(githubRows[0][0], /5-9/, 'GitHub 줄은 5-9를 가리켜요');
  const withoutTable = { ...l, updates: undefined, sections: l.sections.map((s) => ({ ...s, paragraphs: s.paragraphs.filter((b) => b.type !== 'table') })) };
  assert.doesNotMatch(JSON.stringify(withoutTable), banned, '5-5 표 밖에는 Git·API 설명이 없어요');
});

test('5장은 줄글만 잇지 않는다: 레슨마다 목록·단계·표·강조 중 두 종류 이상', () => {
  for (const l of CH5) {
    const kinds = new Set(
      l.sections.flatMap((s) => s.paragraphs.filter((b) => typeof b === 'object' && NON_PARAGRAPH.includes(b.type)).map((b) => b.type)),
    );
    assert.ok(kinds.size >= 2, `${l.id}: 문단 외 요소 종류 ${[...kinds].join(',')}`);
  }
});

test('5-1: 언어 표(파일 이름 끝 칸)와 코드 한 줄 나눠 읽기', () => {
  const l = lessonOf('5-1');
  const [table] = blocksOf(l, 'table');
  assert.equal(table.head.at(-1), '파일 이름 끝');
  assert.deepEqual(table.rows.map((r) => r.at(-1)), ['.html', '.js', '.py']);
  const [list] = blocksOf(l, 'list');
  assert.deepEqual(list.items.map((it) => it.head), ['print', '( )', '" "']);
  assert.ok(l.terms.includes('file-extension') && l.terms.includes('syntax'));
});

test('5-2: 누가 코드를 읽나(브라우저·파이썬·서버) 표, HTML을 메모장으로 만들어 브라우저로 여는 실습', () => {
  const l = lessonOf('5-2');
  const [table] = blocksOf(l, 'table');
  assert.deepEqual(table.rows.map((r) => r[0]), ['브라우저', '파이썬 프로그램', '서버']);
  const p = l.practice;
  assert.match(p.steps.join(' '), /메모장/);
  assert.match(p.steps.join(' '), /\.html/);
  assert.match(p.steps.join(' '), /브라우저/);
  assert.match(p.prompt, /HTML/);
});

test('5-3: VS Code 화면 구조를 screen 안내 도식으로(파일 목록·편집 칸·터미널 칸·확장), 설치 단계와 폴더 열기 실습', () => {
  const l = lessonOf('5-3');
  const s = l.sections.find((x) => x.diagram);
  assert.ok(s, '도식 있는 소제목');
  assert.equal(s.levels, undefined, '도식은 모든 수준에 보여요');
  assert.equal(s.diagram.kind, 'screen');
  assert.ok(s.paragraphs.some((b) => b.type === 'diagram'), '도식 자리 블록');
  assert.match(s.diagram.title, /VS Code/);
  const labels = s.diagram.areas.map((a) => a.label);
  for (const want of ['파일 목록', '편집 칸', '터미널 칸']) assert.ok(labels.includes(want), want);
  assert.ok(labels.some((x) => x.includes('확장')), '확장 자리');
  assert.match(s.paragraphs.find((b) => typeof b === 'string'), /실제 화면이 아니라/, '단순화한 그림이라고 밝혀요');
  const [steps] = blocksOf(l, 'steps');
  assert.match(steps.items.join(' '), /code\.visualstudio\.com/);
  assert.match(steps.items.join(' '), /폴더/);
  assert.match(bodyText(l), /무료/);
  assert.match(bodyText(l), /Windows/);
  assert.match(bodyText(l), /Mac/);
  assert.match(l.practice.steps.join(' '), /Open Folder|폴더 열기/);
  // 장 안의 다른 레슨에는 도식이 없어요(5-3 화면 구조 하나).
  for (const x of CH5.filter((y) => y.id !== '5-3')) assert.equal(x.sections.filter((y) => y.diagram).length, 0, x.id);
});

test('5-4: 터미널을 VS Code 안에서 여는 단계, 위치 명령 표, 멈춰야 하는 명령 목록', () => {
  const l = lessonOf('5-4');
  const [steps] = blocksOf(l, 'steps');
  assert.match(steps.items.join(' '), /New Terminal|새 터미널/);
  const [table] = blocksOf(l, 'table');
  assert.deepEqual(table.rows.map((r) => r[0]), ['pwd', 'ls', 'cd 폴더이름']);
  assert.match(l.practice.steps.join(' '), /pwd/);
  assert.match(l.practice.steps.join(' '), /내 이름/, '경로에 보이는 내 이름을 가리라는 안내');
});

test('5-5: 실행 방법 여섯 가지 비교 표(설치·내 컴퓨터 켜 두기·내 파일·남에게 보여 주기)와 처음 추천 순서', () => {
  const l = lessonOf('5-5');
  const [table] = blocksOf(l, 'table');
  assert.deepEqual(table.head, ['방법', '설치', '내 컴퓨터 켜 두기', '내 파일 쓰기', '남에게 보여 주기']);
  assert.equal(table.rows.length, 6);
  assert.deepEqual(table.rows.map((r) => r[0].slice(0, 3)), ['(a)', '(b)', '(c)', '(d)', '(e)', '(f)']);
  assert.match(table.rows[2][0], /Google Colab/, '(c) 온라인 실행 환경 예');
  assert.match(table.rows[3][0], /5-6/);
  assert.match(table.rows[5][0], /7장/);
  assert.match(table.rows[4][2], /꺼도/, 'GitHub 쪽에서 돌리면 내 컴퓨터를 꺼도 돼요');
  const [steps] = blocksOf(l, 'steps');
  assert.equal(steps.items.length, 3, '처음엔 무엇부터: 추천 순서');
  // 배포·올리기는 필수가 아니라 선택
  assert.ok(blocksOf(l, 'callout').some((c) => /필수가 아니에요/.test(c.text)));
  // AI 화면 안에서 실행하는 기능 이름은 실습 AI별 블록에만, 확실하지 않은 부분은 TODO(확인 필요)
  const byAi = l.practice.byAi;
  assert.deepEqual(Object.keys(byAi).sort(), ['chatgpt', 'claude', 'gemini']);
  for (const [ai, b] of Object.entries(byAi)) assert.match(b.note, /TODO\(확인 필요\)/, ai);
  assert.equal(l.practice.minPlan, 'free');
  assert.ok(Object.values(byAi).every((b) => b.paidOnly === undefined), '미리보기가 없으면 파일로 여는 단계로 넘어가요');
});

test('5-6: 종류별 소제목(HTML·파이썬·자바스크립트·명령 읽기), 종류마다 번호 단계(3개 이상), 자주 나는 오류, 파이썬 평균 실습', () => {
  const l = lessonOf('5-6');
  assert.deepEqual(
    l.sections.map((s) => s.title.slice(0, 1)),
    ['①', '②', '③', '④'],
  );
  const stepsBySection = l.sections.map((s) => s.paragraphs.filter((b) => b.type === 'steps').length);
  assert.ok(stepsBySection.filter((n) => n > 0).length >= 3, `종류별 steps ${stepsBySection}`);
  assert.ok(blocksOf(l, 'steps').length >= 3);
  const text = bodyText(l);
  assert.match(l.sections[1].paragraphs.find((b) => b.type === 'steps').items.join(' '), /python3/, 'Mac은 python3');
  assert.match(l.sections[2].paragraphs.find((b) => b.type === 'steps').items.join(' '), /node /);
  assert.match(text, /npm/);
  const [list] = blocksOf(l, 'list');
  assert.deepEqual(list.items.map((it) => it.head), ['어느 폴더에서', '무엇을 설치하나', '무엇을 실행하나']);
  const mistakes = l.mistakes.map((m) => m.title + m.body).join(' ');
  assert.match(mistakes, /찾을 수 없음/);
  assert.match(mistakes, /파일 없음|No such file/);
  assert.match(l.practice.prompt, /평균/);
  assert.match(l.practice.steps.join(' '), /python 평균\.py/);
  assert.match(l.practice.check, /79\.8/);
});

test('실습: 개념 레슨 5-1에는 없고, 손으로 해 보는 5-2~5-6에만 짧게(2~3단계, 무료)', () => {
  assert.equal(lessonOf('5-1').practice, undefined);
  for (const lv of LEVELS) {
    const html = renderToStaticMarkup(h(LessonV3View, { lesson: lessonOf('5-1'), level: lv }));
    assert.ok(html.includes(`id="mistakes-title">${T3.mistakes}<`), lv);
    assert.ok(!html.includes('practice-title'), `${lv}: 실습 칸 없음`);
  }
  for (const id of ['5-2', '5-3', '5-4', '5-5', '5-6']) {
    const p = lessonOf(id).practice;
    assert.ok(p, id);
    assert.ok(p.steps.length >= 2 && p.steps.length <= 3, id);
    assert.ok(p.prompt.trim() && p.check.trim(), id);
    assert.equal(p.minPlan, 'free', id);
  }
});

test('5장 수준별 차이: 소제목 수준마다 2~4개, 왕초보만 용어 풀이', () => {
  for (const l of CH5) {
    const n = Object.fromEntries(LEVELS.map((lv) => [lv, v3Sections(l, lv).length]));
    for (const lv of LEVELS) assert.ok(n[lv] >= 2 && n[lv] <= 4, `${l.id} ${lv}: 소제목 ${n[lv]}개`);
    assert.equal(n.beginner0, n.beginner, l.id);
    assert.equal(n.advanced, n.intermediate, l.id);
    for (const s of l.sections.filter((x) => x.levels)) {
      assert.deepEqual(s.levels, ['intermediate', 'advanced'], l.id);
      assert.match(s.title, /^조금 더: /, l.id);
    }
    assert.ok(v3Sections(l, 'beginner0').some((s) => s.section.terms?.length), `${l.id}: 왕초보 용어 풀이 있음`);
    for (const lv of LEVELS) {
      const html = renderToStaticMarkup(h(LessonV3View, { lesson: l, level: lv }));
      assert.equal(html.includes('v3-terms'), lv === 'beginner0', `${l.id} ${lv}: 용어 풀이는 왕초보만`);
    }
  }
});

test('5장 용어: 왕초보 용어 풀이의 낱말은 용어사전에 있고 레슨 terms에도 있다, 새 용어는 5모듈', () => {
  const byWord = new Map(GLOSSARY.map((t) => [t.word, t]));
  for (const l of CH5) {
    for (const s of l.sections)
      for (const t of s.terms ?? []) {
        const g = byWord.get(t.word);
        assert.ok(g, `${l.id}: 용어사전에 '${t.word}' 없음`);
        assert.ok(l.terms.includes(g.id), `${l.id}: terms에 '${g.id}' 없음`);
      }
  }
  const ch5Ids = [
    'code', 'syntax', 'programming-language', 'file-extension', 'html', 'javascript', 'python', 'run', 'code-editor', 'vscode',
    'extension', 'terminal', 'command', 'local', 'online-runtime', 'nodejs', 'npm', 'library',
  ];
  for (const id of ch5Ids) assert.equal(GLOSSARY.find((t) => t.id === id)?.module, 5, id);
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

test('5장 updates: 예전 기록은 그대로 두고 2026-12-06 major(진도 유지)를 더한다', () => {
  for (const l of CH5) {
    assert.deepEqual(
      l.updates.map((u) => [u.date, u.level]),
      [
        ['2026-12-05', 'major'],
        ['2026-12-06', 'major'],
      ],
      l.id,
    );
    const last = l.updates.at(-1);
    assert.ok(last.summary.some((s) => s.includes('끝낸 진도는 그대로예요')), l.id);
    assert.ok(last.summary.some((s) => s.includes(l.title)), `${l.id}: 새 제목을 summary에`);
  }
});

test('5장은 키 같은 실데이터·연락처를 쓰지 않고, AI·모델 이름은 5-5 실습 AI별 블록에만 쓴다', () => {
  for (const l of CH5) {
    const text = bodyText(l);
    assert.doesNotMatch(text, /sk-[A-Za-z0-9]{8,}|AKIA[0-9A-Z]{8,}|ghp_[A-Za-z0-9]{8,}/, `${l.id}: 키처럼 보이는 글자`);
    assert.doesNotMatch(text, /\d{2,3}-\d{3,4}-\d{4}|@[a-z0-9-]+\.[a-z]/i, `${l.id}: 연락처`);
    const practice = l.practice ? { ...l.practice, byAi: undefined } : undefined;
    const outsideByAi = JSON.stringify({ ...l, updates: undefined, practice });
    assert.doesNotMatch(outsideByAi, /ChatGPT|Claude|Gemini|GPT-\d|Opus|Sonnet|Haiku/, `${l.id}: AI·모델 이름(본문은 AI와 상관없이 써요)`);
  }
});
