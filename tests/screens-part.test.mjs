// 화면 검사 몫(SCREENS_PART): partFor·BUNDLE_PART·applyPart·isPartEmpty·shootsSafari와 run.mjs·admin-frame.mjs 배선.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIZES } from '../scripts/screens/checks.mjs';
import { BUNDLE_KEYS, BUNDLE_PART, applyPart, decideScope, expectedShotCounts, isPartEmpty, partFor, selectChecks, shootsSafari } from '../scripts/screens/scope.mjs';

const RUN = 'orch/run-9';
const scopes = {
  full: { mode: 'full', reason: 'main으로 가는 PR' },
  home: decideScope({ baseRef: RUN, changedFiles: ['app/page.tsx'] }),
  login: decideScope({ baseRef: RUN, changedFiles: ['app/login/page.tsx'] }),
  lesson: decideScope({ baseRef: RUN, changedFiles: ['content/lessons/1/1-3.json'] }),
  startAndLesson: decideScope({ baseRef: RUN, changedFiles: ['app/start/page.tsx', 'content/lessons/1/1-3.json'] }),
  start: decideScope({ baseRef: RUN, changedFiles: ['app/start/page.tsx'] }),
  none: { mode: 'none', reason: '화면에 영향 없는 파일만 바뀜' },
};
const onKeys = (sel) => Object.keys(sel.bundles).filter((k) => sel.bundles[k]).sort();

test('partFor: 없음·빈 글자·공백은 null', () => {
  assert.equal(partFor({}), null);
  assert.equal(partFor(undefined), null);
  assert.equal(partFor({ SCREENS_PART: '' }), null);
  assert.equal(partFor({ SCREENS_PART: '   ' }), null);
});

test("partFor: 'pages'·'lessons'(앞뒤 공백 포함)는 그 이름", () => {
  assert.equal(partFor({ SCREENS_PART: 'pages' }), 'pages');
  assert.equal(partFor({ SCREENS_PART: ' lessons ' }), 'lessons');
});

test('partFor: 모르는 값은 던짐', () => {
  for (const v of ['lesson', 'pages,lessons', 'Pages']) assert.throws(() => partFor({ SCREENS_PART: v }), /모르는 몫/, v);
});

test('BUNDLE_PART 열쇠는 BUNDLE_KEYS와 같고 값은 두 몫뿐', () => {
  assert.deepEqual(Object.keys(BUNDLE_PART).sort(), [...BUNDLE_KEYS].sort());
  assert.deepEqual([...new Set(Object.values(BUNDLE_PART))].sort(), ['lessons', 'pages']);
  assert.deepEqual(Object.keys(BUNDLE_PART).filter((k) => BUNDLE_PART[k] === 'lessons').sort(), ['allLessons', 'errorFixture', 'inlineFeedback', 'saveUnavailable']);
});

test('레슨 순회: 사진 안 찍는 주소는 me 답을 기다리고, 찍는 주소만 networkidle', () => {
  const src = readFileSync('scripts/screens/run.mjs', 'utf8');
  const fn = src.slice(src.indexOf('async function checkLessonBlocks'), src.indexOf('async function shootLesson'));
  assert.match(fn, /const shoots = sizeName === 'mobile' && lv === LEVEL_KEYS\[0\] && q === queries\[0\];/);
  assert.match(fn, /if \(shoots\) \{\s*await page\.goto\(.*\{ waitUntil: 'networkidle' \}\);\s*\} else \{/);
  assert.match(fn, /waitUntil: 'domcontentloaded'/);
  assert.match(fn, /timeout: WAIT_MS/);
  assert.match(fn, /응답을 \$\{WAIT_MS \/ 1000\}초 안에 못 받았어요`\);\s*continue;/);
  assert.match(fn, /if \(shoots\) await shootLesson/);
});

test('두 몫을 합치면 원래 선택과 같음(빠짐·겹침 없음)', () => {
  for (const [name, scope] of Object.entries(scopes)) {
    const sel = selectChecks(scope);
    const p = applyPart(sel, 'pages');
    const l = applyPart(sel, 'lessons');
    const pOn = onKeys(p);
    const lOn = onKeys(l);
    assert.deepEqual([...pOn, ...lOn].sort(), onKeys(sel), `${name}: 묶음 합`);
    assert.deepEqual(pOn.filter((k) => lOn.includes(k)), [], `${name}: 겹침 없음`);
    assert.deepEqual(p.pages, sel.pages, `${name}: pages 몫의 pages`);
    assert.deepEqual(p.a11yPaths, sel.a11yPaths, `${name}: pages 몫의 a11yPaths`);
    assert.deepEqual(l.pages, [], `${name}: lessons 몫은 pages 없음`);
    assert.deepEqual(l.a11yPaths, [], `${name}: lessons 몫은 a11yPaths 없음`);
    assert.deepEqual(p.lessons, sel.lessons);
    assert.deepEqual(l.lessons, sel.lessons);
    assert.equal(l.mode, sel.mode);
    assert.equal(l.part, 'lessons');
    assert.equal(p.part, 'pages');
  }
});

test('두 크기 × 두 몫의 기대 장수 합은 전체와 같음', () => {
  const sel = selectChecks(scopes.full);
  const all = expectedShotCounts(sel);
  const p = expectedShotCounts(applyPart(sel, 'pages'));
  const l = expectedShotCounts(applyPart(sel, 'lessons'));
  for (const k of Object.keys(all)) assert.equal(p[k] + l[k], all[k], k);
  for (const sizes of [SIZES, SIZES.filter((s) => s.name === 'desktop'), SIZES.filter((s) => s.name === 'mobile')]) {
    const a = expectedShotCounts(sel, { sizes });
    const pp = expectedShotCounts(applyPart(sel, 'pages'), { sizes });
    const ll = expectedShotCounts(applyPart(sel, 'lessons'), { sizes });
    for (const k of Object.keys(a)) assert.equal(pp[k] + ll[k], a[k], `${sizes.map((s) => s.name)} ${k}`);
  }
  assert.equal(l.inline > 0 && l.pages === 0, true, 'lessons 몫: 404·오류 화면만');
});

test('applyPart(selection, null)은 원래와 같음', () => {
  for (const scope of Object.values(scopes)) {
    const sel = selectChecks(scope);
    assert.deepEqual(applyPart(sel, null), sel);
    assert.equal(applyPart(sel, null), sel);
  }
});

test('표에 없는 묶음은 pages 몫에서만 켜짐', () => {
  const sel = selectChecks(scopes.login, { bundleKeys: [...BUNDLE_KEYS, 'brandNew'] });
  assert.equal(sel.bundles.brandNew, true);
  assert.equal(applyPart(sel, 'pages').bundles.brandNew, true);
  assert.equal(applyPart(sel, 'lessons').bundles.brandNew, false);
});

test('isPartEmpty·shootsSafari 값', () => {
  const full = selectChecks(scopes.full);
  assert.equal(isPartEmpty(full), false);
  assert.equal(isPartEmpty(applyPart(full, 'pages')), false);
  assert.equal(isPartEmpty(applyPart(full, 'lessons')), false);
  // /start만: pages 몫엔 화면이 있고 lessons 몫은 비어 서버 없이 끝
  const start = selectChecks(scopes.start);
  assert.equal(isPartEmpty(applyPart(start, 'pages')), false);
  assert.equal(isPartEmpty(applyPart(start, 'lessons')), true);
  // /login만: lessons 몫에 saveUnavailable이 켜져 비지 않음
  const login = selectChecks(scopes.login);
  assert.equal(applyPart(login, 'lessons').bundles.saveUnavailable, true);
  assert.equal(isPartEmpty(applyPart(login, 'lessons')), false);
  assert.equal(isPartEmpty(applyPart(login, 'pages')), false);
  assert.equal(shootsSafari(null), true);
  assert.equal(shootsSafari('pages'), true);
  assert.equal(shootsSafari('lessons'), false);
});

test('run.mjs 배선: 소스 확인', () => {
  const src = readFileSync('scripts/screens/run.mjs', 'utf8');
  const main = src.slice(src.indexOf('async function main()'));
  assert.match(src, /QUALITY_ONLY \? null : partFor\(process\.env\)/);
  assert.match(src, /SELECTION = applyPart\(selectChecks\(scope\), part\)/);
  // 빈 몫: 조건·출력·return을 한 덩어리로(return이 없거나 조건이 뒤집히면 실패)
  assert.match(main, /if \(isPartEmpty\(SELECTION\)\) \{\s*console\.log\('\[screens\] 이 몫에 볼 화면 없음'\);\s*return;\s*\}/);
  // selection을 안 보는 넘침 판정 시험은 lessons 몫에서 또 돌지 않음
  assert.match(main, /if \(part !== 'lessons'\) \{\s*console\.log\(`[^`]*`\);\s*await probeOverflowCheck\(page, size\);\s*\}/);
  const scopeLn = main.indexOf('console.log(scopeLine(scope))');
  const partCall = main.indexOf('partFor(process.env)');
  const noneCheck = main.indexOf("scope.mode === 'none'");
  assert.ok(scopeLn > 0 && scopeLn < partCall && partCall < noneCheck, 'partFor는 범위 줄 뒤·none 판정 앞');
  const partLine = main.indexOf('[screens] 몫:');
  assert.ok(partLine > scopeLn, '몫 줄은 범위 줄 뒤');
  const empty = main.indexOf('[screens] 이 몫에 볼 화면 없음');
  assert.ok(empty > 0 && empty < main.indexOf('startServer('), '빈 몫은 서버 전에 끝냄');
  assert.match(main, /isPartEmpty\(SELECTION\)/);
  assert.match(src, /shootsSafari\(part\) && SIZES\.some/);
  assert.match(src, /SELECTION\.mode === 'full' && part === null/);
});

test('admin-frame.mjs: pages 몫이면 서버 전에 끝남', () => {
  const src = readFileSync('scripts/screens/admin-frame.mjs', 'utf8');
  const main = src.slice(src.indexOf('async function main()'));
  const skip = main.indexOf('[screens] 관리 화면은 lessons 몫에서 봄');
  assert.ok(skip > 0);
  assert.match(main, /if \(partFor\(process\.env\) === 'pages'\) \{\s*console\.log\('\[screens\] 관리 화면은 lessons 몫에서 봄'\);\s*return;\s*\}/);
  assert.ok(skip < main.indexOf('spawn('), 'spawn 전에 끝냄');
});
