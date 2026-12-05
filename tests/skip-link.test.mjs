// 건너뛰기 링크('본문으로 바로 가요', .skip)와 시트 닫기 뒤 포커스 복귀.
// - CSS: 키보드 포커스(:focus-visible)에서만 보이고, :focus만으로는 보이지 않아요. 보일 때는 위쪽 바 가운데의 작은 칩.
//   보이는 규칙은 (hover: hover) and (pointer: fine) 안에만 있어 터치 기기에서는 포커스를 받아도 화면 밖이에요.
// - 포커스 복귀: 시트를 닫으면 연 버튼으로 돌아가고, 건너뛰기 링크로는 절대 가지 않아요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pickFocusReturn, returnFocus, isSkipLink } from '../lib/focus-return.ts';
import { createAiSheetStore } from '../lib/ai-sheet.ts';
import { createFeedbackSheetStore } from '../lib/feedback-sheet.ts';
import { UI_TEXT } from '../lib/ui-text.ts';

const root = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');

/** 선택자 목록에 .skip이 들어간 모든 규칙 [선택자, 본문] */
function skipRules() {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (/\.skip\b/.test(sel)) out.push([sel, m[2]]);
  }
  return out;
}

test('CSS: .skip은 기본으로 화면 밖(top 음수)이에요', () => {
  const base = skipRules().find(([sel]) => sel === '.skip');
  assert.ok(base, '.skip 기본 규칙이 있어요');
  assert.match(base[1], /position:\s*absolute;/);
  assert.match(base[1], /top:\s*-\d+px;/);
});

test('CSS: .skip은 :focus-visible에서만 보이고, :focus만으로는 보이지 않아요', () => {
  const rules = skipRules();
  const visible = rules.filter(([sel]) => sel.split(',').some((s) => /\.skip:focus-visible\b/.test(s.trim())));
  assert.equal(visible.length, 1, '.skip:focus-visible 규칙이 하나 있어요');
  assert.match(visible[0][1], /top:\s*\d+px;/, '보일 때는 위쪽 바 안(양수 top)');
  // .skip:focus(뒤에 -visible 없이)로 위치를 바꾸는 규칙이 없어요 — 터치·마우스·프로그램 포커스로는 안 보여요.
  const plainFocus = rules.filter(([sel]) => sel.split(',').some((s) => /\.skip:focus(?!-visible)(?![\w-])/.test(s.trim())));
  assert.deepEqual(plainFocus, [], ':focus만으로 보이는 규칙이 없어요');
  // :focus-within·:active 같은 다른 상태로도 보이지 않아요.
  const others = rules.filter(([sel]) => sel !== '.skip' && !/\.skip:focus-visible\b/.test(sel));
  assert.deepEqual(others, [], '.skip 규칙은 기본과 :focus-visible 두 개뿐');
});

/** 선택자에 .skip이 들어간 규칙마다 감싸는 at-rule 머리(@media …) 목록 [선택자, [머리…]] */
function skipRuleContexts() {
  const out = [];
  const stack = [];
  for (const m of css.matchAll(/([^{}]*)\{|\}/g)) {
    if (m[0] === '}') {
      stack.pop();
      continue;
    }
    const head = m[1].trim();
    if (!head.startsWith('@') && /\.skip\b/.test(head)) out.push([head, stack.filter((h) => h.startsWith('@'))]);
    stack.push(head);
  }
  return out;
}

test('CSS: .skip이 보이는 규칙은 (hover: hover) and (pointer: fine) 안의 :focus-visible에만 있어요', () => {
  const ctx = skipRuleContexts();
  const visible = ctx.filter(([sel]) => /\.skip:focus-visible\b/.test(sel));
  assert.equal(visible.length, 1, '.skip:focus-visible 규칙이 하나');
  const media = visible[0][1].map((h) => h.replace(/\s+/g, ' '));
  assert.deepEqual(media, ['@media (hover: hover) and (pointer: fine)'], '마우스·트랙패드 기기 미디어 쿼리 안에만 있어요');
  // 기본 .skip은 미디어 쿼리 밖이라 터치 기기(pointer: coarse)에서도 화면 밖에 있어요.
  const base = ctx.filter(([sel]) => sel === '.skip');
  assert.equal(base.length, 1);
  assert.deepEqual(base[0][1], [], '기본 규칙은 미디어 쿼리 밖');
  // 그 밖에 .skip을 건드리는 규칙(다른 미디어 쿼리 포함)은 없어요.
  assert.equal(ctx.length, 2, '.skip 규칙은 기본과 보이는 규칙 두 개뿐');
  // 스크린리더 접근 유지: display:none·visibility:hidden으로 숨기지 않아요.
  for (const [, body] of skipRules()) assert.doesNotMatch(body, /display:\s*none|visibility:\s*hidden/);
});

test('코드: 건너뛰기 링크나 첫 링크에 포커스를 주는 곳이 없어요', () => {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(tsx?|mjs|js)$/.test(e.name)) files.push(p);
    }
  };
  for (const d of ['app', 'components', 'lib']) walk(d);
  assert.ok(files.length > 0);
  for (const f of files) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    for (const line of code.split('\n')) {
      if (/\.focus\(/.test(line)) {
        assert.doesNotMatch(line, /skip|#main|querySelector(All)?\(\s*['"`]a['"`]|\.links\b/, `${f}: ${line.trim()}`);
      }
      if (/className="skip"/.test(line)) assert.doesNotMatch(line, /autoFocus/, f);
    }
  }
});

test('CSS: 보일 때도 사이트 이름(왼쪽)을 덮지 않게 위쪽 바 가운데에 겹치는 작은 칩이에요', () => {
  const base = skipRules().find(([sel]) => sel === '.skip')[1];
  assert.match(base, /left:\s*50%;/);
  assert.match(base, /transform:\s*translateX\(-50%\);/);
  assert.match(base, /white-space:\s*nowrap;/);
  const mastZ = Number(css.match(/\.mast \{[^}]*z-index:\s*(\d+);/)?.[1]);
  const skipZ = Number(base.match(/z-index:\s*(\d+);/)?.[1]);
  assert.ok(skipZ > mastZ, '위쪽 바 위에 겹쳐요');
  const size = Number(base.match(/font:\s*\d+\s+(\d+)px/)?.[1]);
  assert.ok(size > 0 && size <= 14, '작은 글자');
});

test('렌더: 화면 틀마다 건너뛰기 링크는 그대로 있어요(없애지 않아요)', () => {
  assert.equal(UI_TEXT.frame.skip, '본문으로 바로 가요');
  for (const f of ['components/PageFrame.tsx', 'components/AccountShell.tsx', 'components/LegalDocView.tsx', 'components/StatusPanel.tsx', 'app/start/page.tsx', 'app/me/page.tsx', 'app/about/page.tsx', 'app/admin/AdminFrame.tsx']) {
    assert.match(read(f), /<a className="skip" href="#main">\s*\{UI_TEXT\.frame\.skip\}/, f);
  }
});

// ---------- 포커스 복귀 ----------

function fakeEl(cls = [], { connected = true, rects = 1 } = {}) {
  return {
    focused: 0,
    focus() {
      this.focused++;
    },
    isConnected: connected,
    classList: { contains: (n) => cls.includes(n) },
    getClientRects: () => ({ length: rects }),
  };
}

test('포커스 복귀: 연 버튼이 첫 후보, 건너뛰기 링크는 절대 고르지 않아요', () => {
  const skip = fakeEl(['skip']);
  const pill = fakeEl(['pill']);
  const change = fakeEl(['textbtn', 'change']);
  assert.equal(isSkipLink(skip), true);
  assert.equal(pickFocusReturn([change, pill]), change, '연 버튼');
  assert.equal(pickFocusReturn([skip, pill]), pill, '.skip은 건너뛰어요');
  assert.equal(pickFocusReturn([skip]), null, '.skip뿐이면 아무 데도 보내지 않아요');
  const to = returnFocus([skip]);
  assert.equal(to, null);
  assert.equal(skip.focused, 0, '.skip에 포커스를 주지 않아요');
});

test('포커스 복귀: 연 버튼이 숨겨졌거나 사라졌으면 같은 시트를 여는 다른 버튼으로', () => {
  const hiddenChange = fakeEl(['textbtn', 'change'], { rects: 0 }); // 모바일에서 display:none
  const gone = fakeEl(['pill'], { connected: false });
  const pill = fakeEl(['pill']);
  assert.equal(returnFocus([hiddenChange, pill, hiddenChange]), pill);
  assert.equal(pill.focused, 1);
  assert.equal(hiddenChange.focused, 0);
  assert.equal(pickFocusReturn([gone, null, undefined]), null);
});

test('의견 시트: 닫으면 연 버튼으로, 연 것이 .skip이면 그쪽으로는 보내지 않아요', () => {
  const store = createFeedbackSheetStore();
  const btn = fakeEl(['tab-feedback']);
  store.open({ opener: btn });
  store.close();
  assert.equal(btn.focused, 1, '연 버튼으로 돌아가요');
  const skip = fakeEl(['skip']);
  store.open({ opener: skip });
  store.close();
  assert.equal(skip.focused, 0, '.skip으로는 돌아가지 않아요');
});

test('내 AI 시트: 닫으면 연 버튼으로(사라졌으면 남은 진입점으로) 돌려주고 .skip을 쓰지 않아요', () => {
  const store = createAiSheetStore();
  const btn = fakeEl(['textbtn']);
  store.open(btn);
  store.close();
  assert.equal(btn.focused, 1, '연 버튼으로 돌아가요');
  const skip = fakeEl(['skip']);
  store.open(skip);
  store.close();
  assert.equal(skip.focused, 0, '.skip으로는 돌아가지 않아요');
  const src = read('components/AiSheetHost.tsx');
  assert.match(src, /returnFocus\(\[\.\.\.document\.querySelectorAll<HTMLElement>\(ENTRY\)\]\)/);
  assert.match(src, /const ENTRY = '\[data-ai-sheet-entry\]'/);
  for (const f of ['components/AiSheetHost.tsx', 'components/AiSheetButton.ts', 'lib/ai-sheet.ts', 'components/AiSheet.tsx', 'components/FeedbackSheet.tsx', 'components/FeedbackHost.tsx', 'lib/feedback-sheet.ts']) {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(code, /['"`.]skip\b|#main/, `${f}는 건너뛰기 링크로 포커스를 보내지 않아요`);
  }
});
