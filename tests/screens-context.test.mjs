// run.mjs가 게이트를 건너뛰지 않는 컨텍스트를 함부로 열지 않는지, 사파리 사진이 이름에 적힌 화면을 찍는지 봐요. 브라우저 없이 글과 가짜 page만 써요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { samePage, shootPage } from '../scripts/screens/same-page.mjs';

const SRC = readFileSync(new URL('../scripts/screens/run.mjs', import.meta.url), 'utf8');

// newContext 직접 호출을 해도 되는 함수와 이유. (저장값을 복사해 여는 checkAllLessons도 newPassContext를 거쳐 직접 호출이 없어요.)
const NEW_CONTEXT_ALLOWED = {
  newPassContext: '게이트를 건너뛰는 헬퍼 자체예요',
  gateContext: '기억 없는 컨텍스트를 여는 게이트 확인 전용 도우미예요(아래 호출자 제한을 같이 봐요)',
};
// 기억 없는 도우미 gateContext는 게이트 자체를 보는 함수에서만 불러요.
const GATE_CONTEXT_CALLERS = ['checkEntryGate', 'checkSaveUnavailableGuest'];

// 함수 본문 범위: `function name(` 의 매개변수 괄호를 닫은 뒤 첫 { 부터 짝이 맞는 } 까지.
function rangeOf(src, name) {
  const at = src.search(new RegExp(`function\\s+${name}\\s*\\(`));
  if (at < 0) return null;
  let i = src.indexOf('(', at);
  for (let depth = 0; i < src.length; i++) {
    if (src[i] === '(') depth++;
    else if (src[i] === ')' && --depth === 0) break;
  }
  const open = src.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return [open, j];
  }
  return null;
}

// re에 걸리는 곳 가운데 allowedNames 함수 본문 밖에 있는 것만 돌려줘요.
function outside(src, re, allowedNames) {
  const ranges = allowedNames.map((n) => rangeOf(src, n)).filter(Boolean);
  return [...src.matchAll(re)].filter((m) => !ranges.some(([a, b]) => m.index > a && m.index < b));
}

const NEW_CONTEXT = /\??\.\s*newContext\s*\(/g;
const GATE_CALL = /(?<!function\s+)\bgateContext\s*\(/g;
const newContextOutside = (src) => outside(src, NEW_CONTEXT, Object.keys(NEW_CONTEXT_ALLOWED));
const gateCallOutside = (src) => outside(src, GATE_CALL, GATE_CONTEXT_CALLERS);

function bodyOf(src, name) {
  const [a, b] = rangeOf(src, name);
  return src.slice(a, b + 1);
}

test('shootSafari는 게이트를 건너뛰는 newPassContext로 열어요', () => {
  const body = bodyOf(SRC, 'shootSafari');
  assert.match(body, /newPassContext\(/);
  assert.doesNotMatch(body, /\??\.\s*newContext\s*\(/);
});

test('shootSafari는 한 화면 찍기를 shootPage(주소 확인 포함)에 맡겨요', () => {
  const body = bodyOf(SRC, 'shootSafari');
  assert.match(body, /shootPage\(/);
  assert.equal((body.match(/\.screenshot\(/g) ?? []).length, 1, '사진은 shootPage의 screenshot 콜백으로만 찍어요');
});

test('run.mjs의 newContext 직접 호출은 허용 목록 안에만 있어요', () => {
  assert.ok([...SRC.matchAll(NEW_CONTEXT)].length >= 2, '호출을 찾지 못하면 이 검사가 헛돌아요');
  assert.deepEqual(newContextOutside(SRC), []);
});

test('허용 목록 밖 newContext 호출은 모양과 상관없이 잡아내요', () => {
  const shapes = [
    'const openRaw = async (b) => b.newContext({});',
    'async function checkNew(b) {\n  return b\n    .newContext({});\n}',
    'async function checkNew(b) {\n  return b?.newContext({});\n}',
    'async function checkNew() {\n  return (await webkit.launch()).newContext({});\n}',
    'async function checkNew(b) {\n  return b.newContext({});\n}',
  ];
  for (const shape of shapes) {
    // 허용 함수 바로 뒤(화살표 함수 포함)와 파일 끝 둘 다에 넣어 봐요.
    const afterAllowed = SRC.replace(/(\nfunction gateContext\([\s\S]*?\n}\n)/, `$1${shape}\n`);
    const afterPass = SRC.replace(/(\nasync function newPassContext\([\s\S]*?\n}\n)/, `$1${shape}\n`);
    for (const fake of [`${SRC}\n${shape}\n`, afterAllowed, afterPass]) {
      assert.notEqual(fake, SRC);
      assert.equal(newContextOutside(fake).length, 1, shape);
    }
  }
  const unsafe = SRC.replace('const ctx = await newPassContext(b,', 'const ctx = await b.newContext(');
  assert.equal(newContextOutside(unsafe).length, 1);
});

test('gateContext는 checkEntryGate·checkSaveUnavailableGuest에서만 불러요', () => {
  assert.ok([...SRC.matchAll(GATE_CALL)].length >= 2, '호출을 찾지 못하면 이 검사가 헛돌아요');
  assert.deepEqual(gateCallOutside(SRC), []);
  const fake = `${SRC}\nasync function checkNew(b, size) { return gateContext(b, size); }\n`;
  assert.equal(gateCallOutside(fake).length, 1);
});

// 가짜 page: goto 뒤 주소와 폭 재기 중 바뀌는 주소를 흉내내요.
function run({ afterGoto, afterMeasure, throwOn }) {
  let url = 'about:blank';
  const log = { shots: 0, fails: [] };
  const page = { url: () => url, goto: async () => { if (throwOn === 'goto') throw new Error('끊김\n자세히'); url = afterGoto; } };
  return shootPage({
    page, url: 'http://127.0.0.1:1/start', path: '/start', label: '라벨',
    measure: async () => { url = afterMeasure ?? url; },
    screenshot: async () => { log.shots++; },
    fail: (m) => log.fails.push(m),
  }).then(() => log);
}

test('shootPage: goto 뒤 /login으로 옮겨졌으면 사진 0번·fail 1번', async () => {
  const log = await run({ afterGoto: 'http://127.0.0.1:1/login?next=%2F' });
  assert.equal(log.shots, 0);
  assert.equal(log.fails.length, 1);
  assert.match(log.fails[0], /다른 화면으로 옮겨짐 \(\/login\)/);
});

test('shootPage: 폭 재는 중에 /login으로 옮겨져도 사진 0번·fail 1번', async () => {
  const log = await run({ afterGoto: 'http://127.0.0.1:1/start', afterMeasure: 'http://127.0.0.1:1/login?next=%2F' });
  assert.equal(log.shots, 0);
  assert.equal(log.fails.length, 1);
  assert.match(log.fails[0], /\/login/);
});

test('shootPage: 같은 화면이면 사진 1번·fail 0번', async () => {
  const log = await run({ afterGoto: 'http://127.0.0.1:1/start/?x=1' });
  assert.equal(log.shots, 1);
  assert.deepEqual(log.fails, []);
});

test('shootPage: 열다 던지면 사진 없이 fail 1번', async () => {
  const log = await run({ afterGoto: '', throwOn: 'goto' });
  assert.equal(log.shots, 0);
  assert.equal(log.fails.length, 1);
  assert.match(log.fails[0], /확인 실패 \(끊김\)/);
});

test('samePage: 같은 주소', () => {
  for (const url of ['/start', 'http://127.0.0.1:1/start', '/start/', '/start?x=1', '/start#a']) assert.equal(samePage(url, '/start'), true, url);
  assert.equal(samePage('http://127.0.0.1:1/', '/'), true);
  assert.equal(samePage('/start', '/start/'), true);
});

test('samePage: 다른 주소', () => {
  assert.equal(samePage('http://127.0.0.1:1/login?next=%2F', '/start'), false);
  assert.equal(samePage('http://127.0.0.1:1/', '/start'), false);
  assert.equal(samePage('/start', '/'), false);
});

test('samePage: 빈 값·깨진 주소는 다름', () => {
  for (const bad of ['', '   ', null, undefined, 'http://', 42]) {
    assert.equal(samePage(bad, '/start'), false);
    assert.equal(samePage('/start', bad), false);
  }
});
