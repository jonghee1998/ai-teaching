// 수준별 차이 문서가 형식 3 실제 동작(lib/lesson-view.ts v3Sections, app/learn/[lesson]/LessonV3View)과 같은지 확인해요.
// - 옛 주장(설명·실습·확인 문제가 수준별로 다름, 3줄 요약·그림은 공통)이 문서에 다시 들어오지 않게 막아요.
// - docs/PROJECT_PLAN.md 수준 안내 절('코스는 모두 같고' 항목 ~ '이미 아는 모듈' 항목)만 잘라,
//   핵심 목록 세 줄이 지금 문장 그대로(서식만 정규화) 있는지 봐요. 다른 절 문장이나 주석·코드 블록 안 예시는 세지 않아요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { V3_TERM_LEVELS } from '../lib/lesson-view.ts';

const PLAN_PATH = 'docs/PROJECT_PLAN.md';
const HANDOFF_PATH = 'docs/PM_HANDOFF.md';
const plan = readFileSync(PLAN_PATH, 'utf8');
const handoff = readFileSync(HANDOFF_PATH, 'utf8');

const OLD_CLAIMS = ['설명·실습·확인 문제', '| 실습 | 화면 하나하나 따라 하기', '3줄 요약·그림은 공통'];

/** 핵심 목록 세 줄(정확한 주어·긍정 서술어·괄호 설명까지). 코드가 바뀌면 문서와 이 값을 함께 고쳐요. */
const REQUIRED_ITEMS = {
  common: '공통 소제목(`levels`가 없는 소제목)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같다.',
  terms: '용어 풀이 한 줄(`terms`)은 왕초보(`beginner0`)에게만 보인다.',
  levels:
    "`levels`가 붙은 소제목(보통·숙련자용 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 그 수준에만 보인다.",
};

/**
 * 펜스 코드 블록을 지워요(Markdown 규칙): 여는 구분자는 ` 또는 ~ 3개 이상, 닫는 구분자는 같은 문자로
 * 여는 것 이상 길이이고 뒤에 공백만 와야 해요. 닫히지 않은 블록은 문서 끝까지 코드로 봐요.
 */
function stripFences(md) {
  const out = [];
  let fence = null; // { ch, len }
  for (const line of md.split('\n')) {
    if (fence) {
      const close = /^[ \t]*(`{3,}|~{3,})[ \t]*$/.exec(line);
      if (close && close[1][0] === fence.ch && close[1].length >= fence.len) fence = null;
      continue;
    }
    const open = /^[ \t]*(`{3,}|~{3,})(.*)$/.exec(line);
    // 백틱 펜스의 정보 문자열에는 백틱이 올 수 없어요(그러면 인라인 코드).
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      fence = { ch: open[1][0], len: open[1].length };
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

/** 문서 전체에서 HTML 주석(여러 줄 포함)과 펜스 코드 블록을 지워요. 절 밖에서 시작한 주석도 함께 처리돼요. */
function stripNonClaims(md) {
  let out = md.replace(/<!--[\s\S]*?-->/g, '');
  // 닫히지 않은 주석은 끝까지 주석으로 봐요(주장으로 세지 않음).
  const open = out.indexOf('<!--');
  if (open >= 0) out = out.slice(0, open);
  return stripFences(out);
}

/** 수준 안내 절: '- **코스는 모두 같고' 항목 줄부터 '- 이미 아는 모듈' 항목 줄까지. 없으면 null. */
function levelSection(md) {
  const lines = stripNonClaims(md).split('\n');
  const start = lines.findIndex((l) => /^\s*- \*\*코스는 모두 같고/.test(l));
  if (start < 0) return null;
  const rel = lines.slice(start).findIndex((l) => /^\s*- 이미 아는 모듈/.test(l));
  if (rel < 0) return null;
  return lines.slice(start, start + rel + 1).join('\n');
}

/** 절 안의 목록 항목들(이어지는 줄은 붙이고 공백·들여쓰기만 정규화). */
function listItems(section) {
  const items = [];
  for (const line of section.split('\n')) {
    const m = /^\s*[-*] (.*)$/.exec(line);
    if (m) items.push(m[1]);
    else if (line.trim() && items.length) items[items.length - 1] += ` ${line.trim()}`;
  }
  return items.map((s) => s.replace(/\s+/g, ' ').trim());
}

/** 빠진 핵심 주장 이름 목록(빈 배열이면 통과). */
function missingClaims(md) {
  const section = levelSection(md);
  if (section === null) return ['section'];
  const items = new Set(listItems(section));
  return Object.entries(REQUIRED_ITEMS)
    .filter(([, sentence]) => !items.has(sentence))
    .map(([name]) => name);
}

test('옛 주장 문구가 PROJECT_PLAN·PM_HANDOFF에 없어요', () => {
  for (const [path, text] of [
    [PLAN_PATH, plan],
    [HANDOFF_PATH, handoff],
  ]) {
    for (const phrase of OLD_CLAIMS) {
      assert.ok(!text.includes(phrase), `${path}에 옛 주장 '${phrase}'이 남아 있어요 — 형식 3 동작으로 고쳐 주세요.`);
    }
  }
});

test('PROJECT_PLAN 수준 안내 절에 핵심 목록 세 줄이 지금 문장 그대로 있어요', () => {
  assert.notEqual(levelSection(plan), null, '수준 안내 절을 찾지 못했어요');
  assert.deepEqual(missingClaims(plan), []);
});

test('수준 안내 절은 3줄 요약·그림을 공통이라고 말하지 않고, 진도 문장과 건너뛰기 계획 표시만 남겨요', () => {
  const section = levelSection(plan);
  assert.ok(!/3줄 요약/.test(section), '형식 3은 3줄 요약을 쓰지 않아요');
  assert.ok(section.includes('수준을 바꿔도 레슨 완료 진도는 그대로'), '진도 문장이 있어야 해요');
  assert.ok(/이미 아는 모듈.*아직 없음\(계획\)/.test(section), "'확인 퀴즈로 건너뛰기'는 코드에 없어 '아직 없음(계획)' 표시가 필요해요");
});

// ---------- 반례: 실제 문서를 조금 바꾸면 같은 절 검사가 실패해야 해요 ----------
function mutate(from, to) {
  assert.ok(plan.includes(from), `반례 준비 실패: 문서에 '${from}'이 없어요`);
  return plan.replace(from, to);
}

test('반례: 도식 포함 → 도식 제외면 실패해요', () => {
  assert.deepEqual(missingClaims(mutate('본문 블록(도식 포함)', '본문 블록(도식 제외)')), ['levels']);
});

test('반례: 왕초보 괄호가 beginner0와 beginner를 모두 뜻한다고 쓰면 실패해요', () => {
  assert.deepEqual(missingClaims(mutate('왕초보(`beginner0`)에게만', '왕초보(`beginner0`와 `beginner` 모두)에게만')), ['terms']);
});

test('반례: 핵심 목록 세 줄을 HTML 주석으로 감싸면 실패해요', () => {
  const lines = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`);
  const block = lines.join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  assert.deepEqual(missingClaims(plan.replace(block, `<!--\n${block}\n-->`)), ['common', 'terms', 'levels']);
});

test('반례: 절 밖에서 시작한 여러 줄 주석이 절을 덮으면 절 자체를 못 찾아요', () => {
  const md = mutate('- **내 수준 고르기', '<!-- 메모\n- **내 수준 고르기').replace('- **요금제에 맞춘 실습**', '-->\n- **요금제에 맞춘 실습**');
  assert.equal(levelSection(md), null);
  assert.deepEqual(missingClaims(md), ['section']);
});

test('반례: 주석·코드 블록 안 예시 문장은 주장으로 세지 않아요', () => {
  const block = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`).join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  const removed = plan.replace(block, '');
  const fakes = Object.values(REQUIRED_ITEMS).map((s) => `- ${s}`).join('\n');
  const withComment = removed.replace('- 이미 아는 모듈', `<!--\n${fakes}\n-->\n  - 이미 아는 모듈`);
  assert.deepEqual(missingClaims(withComment), ['common', 'terms', 'levels']);
  const withFence = removed.replace('- 이미 아는 모듈', `\`\`\`\n${fakes}\n\`\`\`\n  - 이미 아는 모듈`);
  assert.deepEqual(missingClaims(withFence), ['common', 'terms', 'levels']);
});

test('반례: 핵심 세 줄을 물결표 4개 코드 블록으로 감싸고 닫기 직전에 예시 줄을 더해도 실패해요', () => {
  const block = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`).join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n${block}\n    - 예시\n    ~~~~`)), ['common', 'terms', 'levels']);
  // 닫는 구분자가 여는 것보다 길어도 닫혀요(그 뒤 정상 문서는 그대로 읽혀요).
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n- 예시\n    ~~~~~~\n${block}`)), []);
  // 백틱 4개 블록 안의 ``` 줄이나 짧은 ~~~ 줄은 블록을 닫지 못해요.
  assert.deepEqual(missingClaims(plan.replace(block, `    \`\`\`\`\n    \`\`\`\n${block}\n    \`\`\`\``)), ['common', 'terms', 'levels']);
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n    ~~~\n${block}\n    ~~~~`)), ['common', 'terms', 'levels']);
  // 닫히지 않은 코드 블록은 문서 끝까지 코드라서 주장으로 세지 않아요.
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n${block}`)), ['section']);
});

test('반례: 부정형·다른 주어면 실패해요', () => {
  assert.deepEqual(missingClaims(mutate('체크는 모든 수준이 같다.', '체크는 모든 수준이 같지 않다.')), ['common']);
  assert.deepEqual(missingClaims(mutate('왕초보(`beginner0`)에게만 보인다', '숙련자(`advanced`)에게만 보인다')), ['terms']);
  assert.deepEqual(missingClaims(mutate('왕초보(`beginner0`)에게만 보인다', '왕초보(`beginner0`)에게만 보이지 않는다')), ['terms']);
  assert.deepEqual(missingClaims(mutate('통째로 그 수준에만 보인다', '통째로 모든 수준에 보인다')), ['levels']);
  assert.deepEqual(missingClaims(mutate("제목만이 아니라 그 안의 본문 블록", '제목만 그 수준에 보이고 본문 블록은 공통이며 그 안의 본문 블록')), ['levels']);
});

test('반례: 다른 절(레슨 한 개 구성)의 문장만 있으면 통과하지 않아요', () => {
  const block = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`).join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  const moved = plan.replace(block, '').replace('### 레슨 파일 형식과 위치', `${block.replace(/^ {4}/gm, '')}\n\n### 레슨 파일 형식과 위치`);
  assert.deepEqual(missingClaims(moved), ['common', 'terms', 'levels']);
});

test('V3_TERM_LEVELS는 왕초보만이에요(바뀌면 PROJECT_PLAN 수준 안내 절과 이 테스트 문장도 고쳐요)', () => {
  assert.deepEqual(
    [...V3_TERM_LEVELS],
    ['beginner0'],
    'V3_TERM_LEVELS가 바뀌었어요 — docs/PROJECT_PLAN.md 수준 안내 절의 용어 풀이 문장과 docs/CONTENT_GUIDE.md도 고쳐 주세요.',
  );
});
