// 화면 검사를 크기마다 따로 잡으로 동시에 돌려도(CI screens-part) 두 크기 모두 빠짐없이 보는지 지켜요.
// (2026-12-19: 전체 화면 검사 한 잡 약 6분 → 데스크톱·모바일 두 잡을 동시에, 사람 결정 '화면 검사 줄이기')
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_SIZES, SIZES, sizesFor } from '../scripts/screens/checks.mjs';
import { expectedShotCounts, decideScope, selectChecks } from '../scripts/screens/scope.mjs';

test('sizesFor: SCREENS_SIZES가 없으면 모든 크기, 있으면 그 크기만, 모르는 이름은 멈춤', () => {
  assert.deepEqual(ALL_SIZES.map((s) => s.name), ['desktop', 'mobile']);
  assert.equal(sizesFor({}), ALL_SIZES);
  assert.equal(sizesFor({ SCREENS_SIZES: '' }), ALL_SIZES);
  assert.equal(sizesFor({ SCREENS_SIZES: '  ' }), ALL_SIZES);
  assert.deepEqual(sizesFor({ SCREENS_SIZES: 'mobile' }).map((s) => s.name), ['mobile']);
  assert.deepEqual(sizesFor({ SCREENS_SIZES: 'mobile, desktop,mobile' }).map((s) => s.name), ['desktop', 'mobile'], '순서는 원래대로, 겹치면 한 번');
  assert.throws(() => sizesFor({ SCREENS_SIZES: 'tablet' }), /모르는 크기: tablet/);
  assert.throws(() => sizesFor({ SCREENS_SIZES: 'desktop,mobil' }), /mobil/, '오타로 한 크기를 빼먹지 않음');
  assert.throws(() => sizesFor({ SCREENS_SIZES: ',' }), /모르는 크기/);
  // 테스트 실행(환경 변수 없음)에서는 모든 크기
  assert.equal(SIZES.length, ALL_SIZES.length);
});

test('크기를 나눠도 기대 스크린샷 장수는 두 크기 합이 전체와 같음', () => {
  const sel = selectChecks(decideScope({ baseRef: 'main', changedFiles: [] }));
  const full = expectedShotCounts(sel, { sizes: ALL_SIZES });
  const parts = ALL_SIZES.map((s) => expectedShotCounts(sel, { sizes: [s] }));
  for (const k of Object.keys(full)) assert.equal(parts.reduce((n, p) => n + p[k], 0), full[k], k);
  assert.ok(full.pages > 0);
});

test('CI: 화면 검사는 크기마다 screens-part 잡으로 나눠 돌고, 필수 검사 이름 screens는 둘 다 통과해야 통과', () => {
  const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
  const part = ci.slice(ci.indexOf('\n  screens-part:'), ci.indexOf('\n  screens:'));
  assert.match(part, /size: \[desktop, mobile\]/);
  assert.match(part, /fail-fast: false/);
  assert.match(part, /SCREENS_SIZES: \$\{\{ matrix\.size \}\}/);
  assert.match(part, /name: screens-\$\{\{ matrix\.size \}\}/, '스크린샷 묶음 이름이 겹치지 않음');
  const agg = ci.slice(ci.indexOf('\n  screens:'));
  assert.match(agg, /needs: \[screens-part\]/);
  assert.match(agg, /if: always\(\)/);
  assert.match(agg, /needs\.screens-part\.result/);
});
