// 수준별 차이 문서 회귀 테스트(DB 없음).
// 기준 코드: lib/lesson-view.ts v3Sections·V3_TERM_LEVELS, app/learn/[lesson]/LessonV3View.ts(보일 소제목만 그림).
// docs/PROJECT_PLAN.md 수준 안내 절이 형식 3 실제 동작과 같은 말을 하는지 확인해요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { V3_TERM_LEVELS } from '../lib/lesson-view.ts';

const PLAN_PATH = new URL('../docs/PROJECT_PLAN.md', import.meta.url);
const HANDOFF_PATH = new URL('../docs/PM_HANDOFF.md', import.meta.url);
const plan = readFileSync(PLAN_PATH, 'utf8');
const handoff = readFileSync(HANDOFF_PATH, 'utf8');

// 수준 안내 절에 있어야 하는 주장(목록 항목 하나의 전체 문장). 서식(줄바꿈·들여쓰기·연속 공백)만 정규화해 비교해요.
export const CLAIMS = {
  common: '공통 소제목(`levels`가 없는 소제목)의 본문과 자주 하는 실수·실습·체크는 모든 수준에서 같다.',
  terms: '왕초보(`beginner0`)에게만 소제목의 용어 풀이(`terms`)가 보인다.',
  levels:
    "`levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(문단·목록·표·도식 포함)까지 통째로 그 수준에만 보인다.",
};

// 옛 표·옛 문장의 주장 문구. 다시 들어오면 안 돼요.
const OLD_PHRASES = ['설명·실습·확인 문제', '| 실습 | 화면 하나하나 따라 하기', '3줄 요약·그림은 공통'];

const SECTION_START = '코스는 모두 같고';
const SECTION_END = '이미 아는 모듈';

const norm = (s) => s.replace(/\s+/g, ' ').trim();

/** 여러 줄 HTML 주석을 문서 전체에서 지워요(줄 수는 유지해 다른 줄 위치가 그대로예요). 닫히지 않은 주석은 문서 끝까지예요. */
export function stripComments(md) {
  const blank = (m) => m.replace(/[^\n]/g, '');
  return md.replace(/<!--[\s\S]*?(-->|$)/g, blank);
}

const LIST_RE = /^([-*+]|\d{1,9}[.)])( *)(.*)$/;
const FENCE_RE = /^(`{3,}|~{3,})(.*)$/;
const HEADING_RE = /^#{1,6}(\s|$)/;
const BREAK_RE = /^([-*_])( *\1){2,} *$/;

function lead(s) {
  const m = /^ */.exec(s);
  return m ? m[0].length : 0;
}

/**
 * 아주 작은 Markdown 블록 파서: 목록 항목(앞에서부터 순서대로)과 그 첫 문단 글을 돌려줘요.
 * 코드 펜스·들여쓰기 코드 안의 줄은 글로 세지 않아요. 목록 기호 뒤 본문도 일반 줄과 같은 블록 시작 판정을 받아요.
 */
export function listItems(md) {
  const lines = stripComments(md).replace(/\t/g, '    ').split('\n');
  const items = []; // { content, paras: string[][] }
  let stack = []; // 열린 목록 항목들(바깥 → 안쪽)
  let para = null; // { owner, lines }
  let fence = null; // { char, len, base, depth }

  const flush = () => {
    if (para && para.owner) para.owner.paras.push(para.lines);
    para = null;
  };
  const cut = (k) => {
    if (k < stack.length) {
      flush();
      stack = stack.slice(0, k);
    }
  };

  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    if (fence) {
      if (line.trim() === '') continue;
      const ind = lead(line);
      if (ind < fence.base) {
        // 들여쓰기가 펜스가 든 항목보다 얕으면 항목과 함께 펜스도 끝나요. 이 줄은 아래에서 다시 판정해요.
        fence = null;
      } else {
        const rest = line.slice(fence.base);
        const m = /^ {0,3}(`{3,}|~{3,}) *$/.exec(rest);
        if (m && m[1][0] === fence.char && m[1].length >= fence.len) fence = null;
        continue;
      }
    }
    if (line.trim() === '') {
      flush();
      continue;
    }
    let col = lead(line);
    let rest = line.slice(col);
    let k = 0;
    while (k < stack.length && col >= stack[k].content) k++;

    // 문단이 열려 있고 이 줄이 블록 시작이 아니면 이어지는 줄(게으른 줄 포함)
    const startsBlock = (r, rel) =>
      rel < 4 && (LIST_RE.test(r) || FENCE_RE.test(r) || HEADING_RE.test(r) || BREAK_RE.test(r));
    const relTop = col - (k > 0 ? stack[k - 1].content : 0);
    if (para && !startsBlock(rest, relTop)) {
      if (k >= stack.length || para.owner !== null) {
        para.lines.push(rest);
        continue;
      }
    }

    cut(k);
    // 한 줄 안에서 블록 시작을 반복 판정해요(목록 기호 뒤 본문, 중첩 목록, 항목 안 펜스).
    for (;;) {
      const base = stack.length > 0 ? stack[stack.length - 1].content : 0;
      const rel = col - base;
      if (rel >= 4) {
        // 들여쓰기 코드: 글로 세지 않아요.
        flush();
        break;
      }
      const f = FENCE_RE.exec(rest);
      if (f && !(f[1][0] === '`' && f[2].includes('`'))) {
        flush();
        fence = { char: f[1][0], len: f[1].length, base, depth: stack.length };
        break;
      }
      if (HEADING_RE.test(rest) || BREAK_RE.test(rest)) {
        flush();
        stack = [];
        break;
      }
      const l = LIST_RE.exec(rest);
      if (l) {
        flush();
        const marker = l[1].length;
        const spaces = l[2].length;
        if (l[3] === '') {
          const item = { content: col + marker + 1, paras: [] };
          items.push(item);
          stack.push(item);
          break;
        }
        if (spaces === 0) {
          // '-글'처럼 기호 뒤 공백이 없으면 목록이 아니라 문단이에요.
        } else {
          const gap = spaces > 4 ? 1 : spaces;
          const item = { content: col + marker + gap, paras: [] };
          items.push(item);
          stack.push(item);
          col = item.content;
          rest = ' '.repeat(spaces - gap) + l[3];
          const extra = lead(rest);
          col += extra;
          rest = rest.slice(extra);
          continue;
        }
      }
      // 문단 글
      const owner = stack.length > 0 ? stack[stack.length - 1] : null;
      if (para && para.owner === owner) para.lines.push(rest);
      else {
        flush();
        para = { owner, lines: [rest] };
      }
      break;
    }
  }
  flush();
  return items.map((it) => ({ text: it.paras.length > 0 ? norm(it.paras[0].join('\n')) : '', paras: it.paras.map((p) => norm(p.join('\n'))) }));
}

/** 수준 안내 절: '코스는 모두 같고' 항목부터 '이미 아는 모듈' 항목까지(주석·코드 밖 목록 항목만). 못 찾으면 null. */
export function levelSection(md) {
  const items = listItems(md);
  const start = items.findIndex((it) => it.text.includes(SECTION_START));
  if (start < 0) return null;
  const endRel = items.slice(start + 1).findIndex((it) => it.text.includes(SECTION_END));
  if (endRel < 0) return null;
  return items.slice(start, start + 1 + endRel + 1);
}

/** 수준 안내 절에 빠진 주장 키 목록(절을 못 찾으면 모두 빠짐). 항목의 첫 문단 전체가 주장 문장과 같아야 해요. */
export function missingClaims(md) {
  const sec = levelSection(md);
  const keys = Object.keys(CLAIMS);
  if (!sec) return keys;
  const texts = new Set(sec.map((it) => it.text));
  return keys.filter((k) => !texts.has(norm(CLAIMS[k])));
}

// 핵심 세 줄(실제 문서 안 줄 번호 구간)
function coreLineRange(md) {
  const lines = md.split('\n');
  const idx = Object.values(CLAIMS).map((c) => lines.findIndex((l) => norm(l).endsWith(norm(c))));
  assert.ok(idx.every((i) => i >= 0), '핵심 세 줄을 찾지 못했어요');
  return { lines, first: Math.min(...idx), last: Math.max(...idx) };
}

function wrapCore(md, before, after) {
  const { lines, first, last } = coreLineRange(md);
  return [...lines.slice(0, first), before, ...lines.slice(first, last + 1), after, ...lines.slice(last + 1)].join('\n');
}

test('PROJECT_PLAN·PM_HANDOFF에 옛 수준별 내용 주장(옛 표·옛 문장)이 없어요', () => {
  for (const [name, text] of [
    ['docs/PROJECT_PLAN.md', plan],
    ['docs/PM_HANDOFF.md', handoff],
  ]) {
    for (const p of OLD_PHRASES) assert.ok(!text.includes(p), `${name}에 옛 문구 '${p}'가 남아 있어요`);
  }
});

test('PROJECT_PLAN 수준 안내 절에 세 주장이 각각 전체 문장으로 있어요', () => {
  const sec = levelSection(plan);
  assert.ok(sec, '수준 안내 절(코스는 모두 같고 … 이미 아는 모듈)을 찾지 못했어요');
  assert.deepEqual(missingClaims(plan), []);
});

test('절 밖(75행 같은 다른 절) 문장만으로는 통과하지 않아요', () => {
  const { lines, first, last } = coreLineRange(plan);
  const removed = [...lines.slice(0, first), ...lines.slice(last + 1)];
  // 같은 문장을 절 밖(문서 끝 다른 절)에 두어도 빠졌다고 나와요.
  const moved = [...removed, '', '## 다른 절', ...Object.values(CLAIMS).map((c) => `- ${c}`)].join('\n');
  assert.deepEqual(missingClaims(moved), ['common', 'terms', 'levels']);
});

test('주장 문장을 바꾸면(도식 제외·괄호 뜻 바꿈·부정형·다른 주어) 빠졌다고 실패해요', () => {
  const cases = [
    ['문단·목록·표·도식 포함', '문단·목록·표, 도식 제외', 'levels'],
    ['왕초보(`beginner0`)에게만', '왕초보(`beginner0`·`beginner` 모두 뜻함)에게만', 'terms'],
    ['용어 풀이(`terms`)가 보인다.', '용어 풀이(`terms`)가 보이지 않는다.', 'terms'],
    ['왕초보(`beginner0`)에게만', '숙련자(`advanced`)에게만', 'terms'],
    ['모든 수준에서 같다.', '모든 수준에서 같지 않다.', 'common'],
    ['공통 소제목(`levels`가 없는 소제목)의 본문', '수준별 소제목의 본문', 'common'],
    ['그 수준에만 보인다.', '모든 수준에 보인다.', 'levels'],
  ];
  for (const [from, to, key] of cases) {
    assert.ok(plan.includes(from), `실제 문서에 '${from}'가 없어요`);
    const mutated = plan.replace(from, to);
    assert.deepEqual(missingClaims(mutated), [key], `'${from}' → '${to}'`);
  }
});

test('핵심 세 줄을 HTML 주석으로 감싸면(절 밖에서 시작한 여러 줄 주석 포함) 주장으로 세지 않아요', () => {
  assert.deepEqual(missingClaims(wrapCore(plan, '<!--', '-->')), ['common', 'terms', 'levels']);
  // 절 앞에서 시작해 절을 덮는 주석: 절 경계도 주장도 잡히지 않아요.
  const { lines, first, last } = coreLineRange(plan);
  const startLine = lines.findIndex((l) => l.includes(SECTION_START));
  const opened = [...lines.slice(0, startLine - 1), '<!-- 예시', ...lines.slice(startLine - 1, last + 1), '-->', ...lines.slice(last + 1)].join('\n');
  assert.deepEqual(missingClaims(opened), ['common', 'terms', 'levels']);
  assert.ok(first > startLine);
});

test('핵심 세 줄을 목록 항목 안 코드 펜스로 감싸면(~~~·```) 주장으로 세지 않아요', () => {
  assert.deepEqual(missingClaims(wrapCore(plan, ' - ~~~md', ' ~~~')), ['common', 'terms', 'levels']);
  assert.deepEqual(missingClaims(wrapCore(plan, ' - ```md', ' ```')), ['common', 'terms', 'levels']);
  // 닫는 펜스가 같은 항목 안(항목 본문 칸)에 있으면 절 경계는 그대로 잡히고, 세 줄만 코드로 빠져요.
  for (const [open, close] of [
    [' - ~~~md', '   ~~~'],
    [' - ```md', '   ```'],
  ]) {
    const mutated = wrapCore(plan, open, close);
    assert.ok(levelSection(mutated), `${open}: 절 경계는 남아야 해요`);
    assert.deepEqual(missingClaims(mutated), ['common', 'terms', 'levels']);
  }
});

test('파서: 목록 기호 뒤 펜스·중첩 목록·들여쓰기 코드·주석을 일반 규칙대로 처리해요', () => {
  const claim = CLAIMS.terms;
  // 기호 뒤 본문이 펜스 시작이면 그 항목 안 코드예요(항목 들여쓰기만큼 들어간 줄까지).
  assert.deepEqual(listItems(`- ~~~\n  - ${claim}\n  ~~~\n`).map((i) => i.text), ['']);
  // 중첩 목록 기호(- - - 글)는 항목 셋, 가장 안쪽만 글을 가져요.
  assert.deepEqual(listItems(`- - - ${claim}\n`).map((i) => i.text), ['', '', claim]);
  // 중첩 목록 안 펜스도 코드예요.
  assert.deepEqual(listItems(`- - \`\`\`\n    - ${claim}\n    \`\`\`\n`).map((i) => i.text), ['', '']);
  // 들여쓰기 코드(항목 본문보다 4칸 이상 더 들어간 줄, 문단 이어짐 아님)는 글이 아니에요.
  assert.deepEqual(listItems(`- 첫 줄\n\n      - ${claim}\n`).map((i) => i.text), ['첫 줄']);
  // 주석 안 목록은 없는 것으로 봐요.
  assert.deepEqual(listItems(`<!--\n- ${claim}\n-->\n- 보이는 항목\n`).map((i) => i.text), ['보이는 항목']);
  // 여러 줄로 나뉜 항목 문장은 서식만 정규화해 한 문장으로 비교해요.
  assert.deepEqual(listItems(`- 왕초보(\`beginner0\`)에게만\n  소제목의 용어 풀이(\`terms\`)가 보인다.\n`).map((i) => i.text), [claim]);
});

test('V3_TERM_LEVELS는 왕초보만이에요(바뀌면 문서도 고쳐야 해요)', () => {
  assert.deepEqual(
    [...V3_TERM_LEVELS],
    ['beginner0'],
    'V3_TERM_LEVELS가 바뀌었어요. docs/PROJECT_PLAN.md 수준 안내 절·docs/CONTENT_GUIDE.md·tests/level-docs.test.mjs의 용어 풀이 문장도 함께 고치세요.',
  );
});
