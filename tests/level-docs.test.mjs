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

/** 문서 전체에서 HTML 주석(여러 줄 포함)을 지워요. 절 밖에서 시작한 주석도 함께 처리돼요. */
function stripComments(md) {
  const out = md.replace(/<!--[\s\S]*?-->/g, '');
  // 닫히지 않은 주석은 끝까지 주석으로 봐요(주장으로 세지 않음).
  const open = out.indexOf('<!--');
  return open >= 0 ? out.slice(0, open) : out;
}

/** 탭을 4칸 탭 정지로 펼쳐요(들여쓰기 깊이를 칸 수로 비교하려고). */
function expandTabs(line) {
  let out = '';
  for (const ch of line) out += ch === '\t' ? ' '.repeat(4 - (out.length % 4)) : ch;
  return out;
}

const LIST_MARKER = /^([-*+]|\d{1,9}[.)])( +|$)/;
const FENCE_OPEN = /^(`{3,}|~{3,})(.*)$/;
/** 문단을 끊고 새 블록을 시작하는 줄(게으른 이어지는 줄이 될 수 없음). */
const isBlockStart = (s) =>
  LIST_MARKER.test(s) || FENCE_OPEN.test(s) || /^#{1,6}( |$)/.test(s) || /^>/.test(s) || /^([-*_])( *\1){2,} *$/.test(s);

/**
 * 렌더링되는 목록 항목만 문서 순서대로 뽑아요(CommonMark 블록 구조를 단순화해 따름).
 * - 들여쓰기는 감싼 목록 항목의 본문 시작 칸을 기준으로 재요(상대 들여쓰기).
 * - 상대 4칸 이상이고 문단이 이어지는 중이 아니면 들여쓰기 코드 블록이에요(칸 수·탭과 관계없음).
 * - 펜스 코드 블록은 같은 문자·같거나 긴 구분자로 닫히고, 감싼 항목이 끝나면 함께 끝나요.
 * - 코드 블록 안 목록 기호 줄은 새 항목도, 앞 항목의 이어지는 줄도 아니에요.
 * 항목 텍스트는 그 항목 문단 줄들을 이어 붙이고 공백만 정규화해요.
 */
function renderedListItems(md) {
  const items = []; // 문서 순서
  const stack = []; // 열린 목록 항목 { content: 본문 시작 칸, text: [] }
  let para = false; // 직전 줄이 문단(이어지는 줄을 받을 수 있음)인지
  let code = null; // 들여쓰기 코드 { base }
  let fence = null; // 펜스 코드 { ch, len, base, depth }

  for (const raw of md.split('\n')) {
    const line = expandTabs(raw);
    const blank = line.trim() === '';
    const indent = line.length - line.trimStart().length;
    const body = line.trimStart();

    if (fence) {
      // 감싼 항목이 끝나면(그 항목 본문 칸보다 덜 들여쓴 내용 줄) 펜스도 끝나요.
      const owner = fence.depth > 0 ? stack[fence.depth - 1] : null;
      if (blank || !owner || indent >= owner.content) {
        const close = /^(`{3,}|~{3,}) *$/.exec(body);
        if (close && indent - fence.base < 4 && close[1][0] === fence.ch && close[1].length >= fence.len) fence = null;
        continue;
      }
      fence = null;
    }
    if (blank) {
      para = false;
      continue;
    }
    if (code) {
      if (indent - code.base >= 4) continue;
      code = null;
    }
    const top = stack[stack.length - 1];
    // 게으른 이어지는 줄: 문단 중이면 덜 들여써도 같은 문단이에요(새 블록 시작이 아니면).
    if (para && top && indent < top.content && !isBlockStart(body)) {
      top.text.push(body);
      continue;
    }
    while (stack.length && indent < stack[stack.length - 1].content) {
      stack.pop();
      para = false;
    }
    const base = stack.length ? stack[stack.length - 1].content : 0;
    const owner = stack[stack.length - 1];
    if (indent - base >= 4) {
      if (para && owner) owner.text.push(body); // 문단은 들여쓰기 코드로 끊기지 않아요.
      else if (!para) code = { base };
      continue;
    }
    const open = FENCE_OPEN.exec(body);
    // 백틱 펜스의 정보 문자열에는 백틱이 올 수 없어요(그러면 인라인 코드).
    if (open && !(open[1][0] === '`' && open[2].includes('`'))) {
      fence = { ch: open[1][0], len: open[1].length, base, depth: stack.length };
      para = false;
      continue;
    }
    const marker = LIST_MARKER.exec(body);
    if (marker && !/^([-*_])( *\1){2,} *$/.test(body)) {
      const spaces = marker[2].length;
      const rest = body.slice(marker[0].length);
      // 기호 뒤 공백이 5칸 이상이면 본문은 기호+1칸에서 시작하고 나머지는 코드예요.
      const content = indent + marker[1].length + (spaces >= 1 && spaces <= 4 && rest ? spaces : 1);
      const item = { content, text: [] };
      if (rest && spaces <= 4) item.text.push(rest);
      stack.push(item);
      items.push(item);
      para = item.text.length > 0;
      if (rest && spaces > 4) code = { base: content };
      continue;
    }
    if (/^#{1,6}( |$)/.test(body) || /^([-*_])( *\1){2,} *$/.test(body)) {
      para = false;
      continue;
    }
    if (owner) owner.text.push(body);
    para = true;
  }
  return items.map((it) => it.text.join(' ').replace(/\s+/g, ' ').trim());
}

/** 수준 안내 절의 렌더링되는 목록 항목들: '**코스는 모두 같고' 항목부터 '이미 아는 모듈' 항목까지. 없으면 null. */
function levelItems(md) {
  const items = renderedListItems(stripComments(md));
  const start = items.findIndex((t) => t.startsWith('**코스는 모두 같고'));
  if (start < 0) return null;
  const rel = items.slice(start).findIndex((t) => t.startsWith('이미 아는 모듈'));
  if (rel < 0) return null;
  return items.slice(start, start + rel + 1);
}

/** 수준 안내 절 텍스트(항목마다 한 줄). 없으면 null. */
function levelSection(md) {
  return levelItems(md)?.join('\n') ?? null;
}

/** 빠진 핵심 주장 이름 목록(빈 배열이면 통과). */
function missingClaims(md) {
  const section = levelItems(md);
  if (section === null) return ['section'];
  const items = new Set(section);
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
  // 펜스는 감싼 항목(본문 2칸) 안에 있어야 예시 줄까지 코드예요(0칸 줄은 항목과 펜스를 함께 끝내요).
  const fakesIn = Object.values(REQUIRED_ITEMS).map((s) => `  - ${s}`).join('\n');
  const withFence = removed.replace('- 이미 아는 모듈', `\`\`\`\n${fakesIn}\n  \`\`\`\n  - 이미 아는 모듈`);
  assert.deepEqual(missingClaims(withFence), ['common', 'terms', 'levels']);
});

test('반례: 핵심 세 줄을 물결표 4개 코드 블록으로 감싸고 닫기 직전에 예시 줄을 더해도 실패해요', () => {
  const block = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`).join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n${block}\n    - 예시\n    ~~~~`)), ['common', 'terms', 'levels']);
  // 닫는 구분자가 여는 것보다 길어도 닫혀요(그 뒤 정상 문서는 그대로 읽혀요).
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n    - 예시\n    ~~~~~~\n${block}`)), []);
  // 백틱 4개 블록 안의 ``` 줄이나 짧은 ~~~ 줄은 블록을 닫지 못해요.
  assert.deepEqual(missingClaims(plan.replace(block, `    \`\`\`\`\n    \`\`\`\n${block}\n    \`\`\`\``)), ['common', 'terms', 'levels']);
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n    ~~~\n${block}\n    ~~~~`)), ['common', 'terms', 'levels']);
  // 닫히지 않은 코드 블록은 감싼 항목이 끝날 때까지 코드라서 주장으로 세지 않아요.
  assert.deepEqual(missingClaims(plan.replace(block, `    ~~~~\n${block}`)), ['common', 'terms', 'levels']);
  // 맨 바깥(0칸)에서 열고 닫지 않으면 문서 끝까지 코드라 절 끝을 못 찾아요.
  assert.deepEqual(missingClaims(plan.replace(block, `~~~~\n${block}`)), ['section']);
});

test('반례: 핵심 세 줄을 빈 줄 뒤 더 깊게 들여써 들여쓰기 코드 블록으로 바꾸면 실패해요', () => {
  const block = Object.values(REQUIRED_ITEMS).map((s) => `    - ${s}`).join('\n');
  assert.ok(plan.includes(block), '반례 준비 실패: 핵심 세 줄이 붙어 있지 않아요');
  const reindent = (prefix) => Object.values(REQUIRED_ITEMS).map((s) => `${prefix}- ${s}`).join('\n');
  // 상위 항목(본문 4칸) 기준 4칸 이상 더 들여쓰면 코드 블록이에요 — 8칸만이 아니라 더 깊어도, 탭이어도 같아요.
  for (const prefix of [' '.repeat(8), ' '.repeat(9), ' '.repeat(12), '\t\t', '    \t']) {
    const md = plan.replace(block, `\n${reindent(prefix)}\n`);
    assert.deepEqual(missingClaims(md), ['common', 'terms', 'levels'], `들여쓰기 ${JSON.stringify(prefix)}`);
  }
  // 빈 줄 없이 더 깊게 들여쓰면 코드가 아니라 위 항목 문단의 이어지는 줄이에요 — 그래도 목록 항목은 아니에요.
  assert.deepEqual(missingClaims(plan.replace(block, reindent(' '.repeat(8)))), ['common', 'terms', 'levels']);
});

test('정상: 4칸 하위 목록, 줄바꿈된 문장, 코드 블록 뒤 목록 복귀는 그대로 통과해요', () => {
  const termsLine = `    - ${REQUIRED_ITEMS.terms}`;
  assert.ok(plan.includes(termsLine), '반례 준비 실패: 용어 풀이 줄이 없어요');
  // 같은 항목 안에서 줄바꿈(들여쓴 이어지는 줄, 들여쓰지 않은 게으른 이어지는 줄)
  assert.deepEqual(missingClaims(plan.replace(termsLine, '    - 용어 풀이 한 줄(`terms`)은\n      왕초보(`beginner0`)에게만 보인다.')), []);
  assert.deepEqual(missingClaims(plan.replace(termsLine, '    - 용어 풀이 한 줄(`terms`)은\n왕초보(`beginner0`)에게만 보인다.')), []);
  // 들여쓰기 코드 블록·펜스 코드 블록이 끝난 뒤 정상 목록으로 돌아오면 다시 항목으로 세요.
  const head = '(2026-12-04 결정, 수준별 다른 코스 안은 폐기).';
  assert.ok(plan.includes(head), '반례 준비 실패: 절 머리 줄이 없어요');
  assert.deepEqual(missingClaims(plan.replace(head, `${head}\n\n        - 예시 코드\n\n\t\t- 예시 코드`)), []);
  assert.deepEqual(missingClaims(plan.replace(head, `${head}\n    \`\`\`\n    - 예시\n    \`\`\``)), []);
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
