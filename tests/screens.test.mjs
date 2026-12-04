import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LEVEL_KEYS,
  PAGES,
  SIZES,
  expectedDirection,
  expectedLedes,
  hasHorizontalScroll,
  layoutDirection,
  levelPath,
  normalizeText,
  shotName,
} from '../scripts/screens/checks.mjs';
import { LEVELS } from '../lib/curriculum.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('두 크기 × 네 페이지 = 스크린샷 8장, 이름은 desktop-*/mobile-*', () => {
  assert.deepEqual(
    SIZES.map((s) => [s.name, s.width, s.height]),
    [
      ['desktop', 1280, 800],
      ['mobile', 390, 844],
    ],
  );
  assert.deepEqual(
    PAGES.map((p) => p.path),
    ['/', '/start', '/learn/1-3?level=beginner&ai=chatgpt:free', '/learn/3-1?level=advanced&ai=claude:pro'],
  );
  const names = SIZES.flatMap((s) => PAGES.map((p) => shotName(s.name, p.slug)));
  assert.equal(new Set(names).size, 8);
  assert.ok(names.every((n) => /^(desktop|mobile)-[a-z0-9-]+\.png$/.test(n)));
});

test('수준 목록은 curriculum의 LEVELS와 같고 levelPath가 쿼리를 만든다', () => {
  assert.deepEqual(LEVEL_KEYS, [...LEVELS]);
  assert.equal(levelPath('1-3', 'advanced'), '/learn/1-3?level=advanced&ai=chatgpt:free');
});

test('가로 스크롤 판정', () => {
  assert.equal(hasHorizontalScroll(390, 390), false);
  assert.equal(hasHorizontalScroll(391, 390), true);
});

test('expectedLedes는 수준별 explain[0]을 고른다(레슨 1-3 실제 파일)', () => {
  const lesson = JSON.parse(read('content/lessons/1/1-3.json'));
  const ledes = expectedLedes(lesson);
  for (const lv of LEVEL_KEYS) assert.equal(ledes[lv], lesson.byLevel[lv].explain[0]);
  assert.equal(new Set(Object.values(ledes)).size, 4, '네 수준 문구가 서로 달라야 수준 전환을 확인할 수 있어요');
});

test('normalizeText는 공백을 하나로 줄인다', () => {
  assert.equal(normalizeText('  가\n  나\t다 '), '가 나 다');
});

test('layoutDirection: 가로·세로·판정 불가', () => {
  const row = [{ x: 10, y: 100 }, { x: 200, y: 101 }, { x: 400, y: 100 }];
  const col = [{ x: 20, y: 10 }, { x: 21, y: 120 }, { x: 20, y: 260 }];
  assert.equal(layoutDirection(row), 'horizontal');
  assert.equal(layoutDirection(col), 'vertical');
  assert.equal(layoutDirection([{ x: 0, y: 0 }]), 'unknown');
  assert.equal(layoutDirection([{ x: 0, y: 0 }, { x: 100, y: 100 }]), 'unknown');
  assert.equal(layoutDirection([{ x: 200, y: 0 }, { x: 10, y: 0 }]), 'unknown');
  assert.equal(expectedDirection('desktop'), 'horizontal');
  assert.equal(expectedDirection('mobile'), 'vertical');
});

test('package.json에 screens 스크립트와 @playwright/test devDependency가 있다', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts.screens, 'node scripts/screens/run.mjs');
  assert.ok(pkg.devDependencies['@playwright/test']);
});

test('run.mjs: SCREENS_DIR 기본값 .screens, 서버 종료, 실패 시 종료 코드 1', () => {
  const src = read('scripts/screens/run.mjs');
  assert.match(src, /process\.env\.SCREENS_DIR \|\| '\.screens'/);
  assert.match(src, /finally\s*\{[\s\S]*cleanup\(\)/);
  assert.match(src, /process\.exitCode = 1/);
  assert.match(src, /chromium\.launch/);
});
