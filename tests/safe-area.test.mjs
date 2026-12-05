// iOS 안전 영역: 하단 탭·아래 시트 버튼 줄이 홈 표시줄·Safari 떠 있는 막대에 붙거나 가리지 않게 해요.
// - viewport에 viewport-fit=cover가 있어야 env(safe-area-inset-bottom)가 실제 값을 가져요.
// - 하단 탭·본문 맨 아래 여백·시트 버튼 줄이 안전 영역(--safe-b)을 더해요.
// - 시트는 100dvh 기준 높이, 버튼 줄은 시트 안에 붙어 있어요(sticky).
// - 화면 검사(scripts/screens/run.mjs)가 390×844에서 시트 버튼이 화면 안인지 봐요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { boxInViewport } from '../scripts/screens/checks.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');

/** [선택자, 본문, 모바일(max-width: 1023px) 안인지] 목록 */
function rules() {
  const out = [];
  const stack = [];
  let buf = '';
  for (const ch of css) {
    if (ch === '{') {
      stack.push(buf.trim());
      buf = '';
    } else if (ch === '}') {
      const sel = stack.pop();
      if (!sel.startsWith('@')) out.push([sel, buf, stack.some((s) => /@media\s*\(max-width:\s*1023px\)/.test(s))]);
      buf = '';
    } else buf += ch;
  }
  return out;
}
const all = rules();
const norm = (s) => s.replace(/\s+/g, ' ');
const find = (sel, mobile) =>
  all
    .filter(([s, , m]) => norm(s) === sel && m === mobile)
    .map(([, b]) => b)
    .join('\n');

test('viewport: viewport-fit=cover', () => {
  assert.match(read('app/layout.tsx'), /viewportFit:\s*'cover'/);
});

test('CSS: --safe-b는 env(safe-area-inset-bottom)', () => {
  assert.match(find(':root', false), /--safe-b:\s*env\(safe-area-inset-bottom,\s*0px\);/);
});

test('CSS: 하단 탭은 높이와 아래 여백에 안전 영역을 더해요', () => {
  const tabs = find('.tabs', true);
  assert.match(tabs, /position:\s*fixed;/);
  assert.match(tabs, /height:\s*calc\(var\(--tabs-h\) \+ var\(--safe-b\)\);/);
  assert.match(tabs, /padding-bottom:\s*var\(--safe-b\);/);
});

test('CSS: 의견 보내기 탭은 아이콘을 글자 옆에 둬서 다른 탭과 글자 높이가 같아요', () => {
  const fb = find('.tabs .tab-feedback', true);
  assert.match(fb, /display:\s*flex;/);
  assert.match(fb, /align-items:\s*center;/);
  assert.doesNotMatch(fb, /grid-auto-flow:\s*row/, '아이콘·글자를 위아래로 쌓지 않아요');
  const size = (b) => b.match(/font:\s*\d+\s+(\d+)px/)?.[1];
  const tab = find('.tabs a, .tabs span', true);
  assert.ok(size(tab), '다른 탭 글자 크기 규칙이 있어요');
  assert.equal(size(fb), size(tab), '글자 크기도 다른 탭과 같아요');
});

test('CSS: 본문 맨 아래 여백은 탭 높이 + 안전 영역', () => {
  for (const sel of ['.sheet', '.page', '.acct-page']) {
    assert.match(find(sel, true), /padding:[^;]*calc\(var\(--tabs-h\) \+ var\(--safe-b\)/, `${sel} 모바일 아래 여백`);
  }
});

test('CSS: 아래 시트는 dvh 기준 높이(vh는 예비)', () => {
  assert.match(find('.aisheet', true), /max-height:\s*86vh;\s*max-height:\s*86dvh;/);
});

test('CSS: 시트 버튼 줄은 시트 안에 붙어 있고(sticky) 모바일에서 안전 영역 여백이 있어요', () => {
  const foot = find('.aisheet-foot', false);
  assert.match(foot, /position:\s*sticky;/);
  assert.match(foot, /bottom:\s*0;/);
  assert.match(foot, /background:\s*var\(--sheet\);/, '뒤로 스크롤되는 내용이 비치지 않아요');
  assert.match(find('.aisheet-foot', true), /padding:[^;]*calc\([^;]*var\(--safe-b\)\)/);
  // 시트 자체 아래 여백은 0이에요(버튼 줄이 시트 맨 아래에 닿아야 해요).
  assert.match(find('.aisheet', true), /padding:\s*\d+px \d+px 0;/);
  assert.match(find('.aisheet', false), /padding:\s*\d+px \d+px 0;/);
});

test('boxInViewport: 화면 안이면 참, 아래로 밀리거나 숨으면 거짓', () => {
  const vp = { width: 390, height: 844 };
  assert.equal(boxInViewport({ left: 20, top: 780, right: 190, bottom: 824 }, vp), true);
  assert.equal(boxInViewport({ left: 20, top: 820, right: 190, bottom: 864 }, vp), false, '아래로 잘림');
  assert.equal(boxInViewport({ left: 20, top: 900, right: 190, bottom: 944 }, vp), false, '화면 밖');
  assert.equal(boxInViewport({ left: 20, top: 0, right: 20, bottom: 0 }, vp), false, '크기 0(숨김)');
  assert.equal(boxInViewport(null, vp), false);
  assert.equal(boxInViewport({ left: NaN, top: 0, right: 1, bottom: 1 }, vp), false);
});

test('screens: 내 AI·의견 시트를 열면 버튼 줄 첫 버튼이 화면 안인지 검사해요', () => {
  const src = read('scripts/screens/run.mjs');
  assert.match(src, /async function footInViewport\(/);
  assert.match(src, /\.aisheet-foot button\.btn/);
  const calls = src.match(/await footInViewport\(dialog, vp, label\);/g) ?? [];
  assert.ok(calls.length >= 2, '내 AI 시트와 의견 시트 둘 다');
});
