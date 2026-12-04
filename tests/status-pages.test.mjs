// 빈 화면·오류 화면(app/not-found·error·global-error)과 DB 미연결 안내(lib/save-availability.ts, components/SaveUnavailable.tsx).
// - 문구는 해요체, 홈·레슨 목록으로 가기와 의견 보내기가 있다.
// - 오류 화면은 오류 내용(message·digest·stack)을 화면에 보여 주지 않는다.
// - DATABASE_URL이 없으면 로그인·가입·복구·내 정보 화면이 폼 대신 '저장 기능 준비 중' 안내를 보여 주고, 레슨 화면은 그대로다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { STATUS_LINKS, STATUS_TEXT } from '../lib/status-text.ts';
import { isSaveAvailable } from '../lib/save-availability.ts';
import { UI_TEXT, collectStrings } from '../lib/ui-text.ts';
import { SCREENS_DB_PLACEHOLDER, screensDatabaseUrl } from '../scripts/screens/checks.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const FORMAL = /(?:[가-힣]니다|[가-힣]니까|십시오)(?=[.?!()（）]|$)/;
const ACCOUNT_PAGES = ['app/login/page.tsx', 'app/signup/page.tsx', 'app/recover/page.tsx', 'app/me/page.tsx'];

test('빈 화면·오류 화면·준비 중 안내 문구는 모두 해요체다', () => {
  const strings = collectStrings(STATUS_TEXT);
  assert.ok(strings.length >= 10);
  assert.deepEqual(strings.filter((s) => FORMAL.test(s.trim())), []);
  for (const s of [STATUS_TEXT.notFound.lede, STATUS_TEXT.error.lede, STATUS_TEXT.saveUnavailable.lede]) {
    assert.match(s, /요\.$/, `해요체로 끝나야 함: ${s}`);
  }
});

test('준비 중 안내: 정해진 제목, 레슨은 그대로 읽을 수 있다고 알려 준다', () => {
  assert.equal(STATUS_TEXT.saveUnavailable.title, '지금은 저장 기능을 준비 중이에요');
  assert.match(STATUS_TEXT.saveUnavailable.lede, /레슨/);
  assert.match(STATUS_TEXT.saveUnavailable.lede, /읽을 수 있어요/);
});

test('이동 링크: 처음 화면·레슨 목록(홈 배울 순서 칸)·의견 보내기', () => {
  assert.equal(STATUS_LINKS.home, '/');
  const anchor = STATUS_LINKS.lessons.replace(/^\/#/, '');
  assert.ok(STATUS_LINKS.lessons.startsWith('/#'));
  assert.match(read('app/page.tsx'), new RegExp(`id="${anchor}"`), '홈에 레슨 목록 칸 id가 있어야 함');
  assert.equal(STATUS_LINKS.feedback, '#feedback');
  assert.equal(STATUS_TEXT.links.feedback, UI_TEXT.header.feedback);

  const panel = read('components/StatusPanel.tsx');
  assert.match(panel, /href=\{STATUS_LINKS\.home\}/);
  assert.match(panel, /href=\{STATUS_LINKS\.lessons\}/);
  assert.match(panel, /href=\{STATUS_LINKS\.feedback\}/);
  assert.doesNotMatch(panel, /^'use client'/, '서버·클라이언트 공용(훅 없음)');
  assert.doesNotMatch(panel, /\buse(State|Effect|Ref)\b/);
  assert.doesNotMatch(panel, /lesson-files|lib\/db|server-session|next\/headers/, '클라이언트에서도 그릴 수 있어야 함');
});

test('not-found: 공용 카드에 404 문구, 검색 제외, DB·세션을 쓰지 않는다', () => {
  const src = read('app/not-found.tsx');
  assert.match(src, /STATUS_TEXT\.notFound/);
  assert.match(src, /<StatusPanel/);
  assert.match(src, /robots:\s*\{\s*index:\s*false\s*\}/);
  assert.doesNotMatch(src, /lib\/db|lib\/auth|server-session|next\/headers|cookies\(\)/);
  assert.equal(STATUS_TEXT.notFound.title, '찾는 페이지가 없어요');
});

test('error·global-error: 클라이언트 컴포넌트, 다시 해 보기, 오류 내용은 화면·로그에 없다', () => {
  for (const p of ['app/error.tsx', 'app/global-error.tsx']) {
    const src = read(p);
    assert.match(src, /^'use client';/, `${p}: 'use client'`);
    assert.match(src, /STATUS_TEXT\.error/);
    assert.match(src, /onClick=\{\(\) => reset\(\)\}/, `${p}: 다시 해 보기`);
    assert.match(src, /<StatusPanel/);
    assert.doesNotMatch(src, /error\.(message|digest|stack|name)|\{error\}|String\(error\)/, `${p}: 오류 내용을 보여 주지 않음`);
    assert.doesNotMatch(src, /console\./, `${p}: 오류를 브라우저 로그에 남기지 않음`);
  }
  const g = read('app/global-error.tsx');
  assert.match(g, /<html lang="ko">/);
  assert.match(g, /<body>/);
  assert.match(g, /globals\.css/);
});

test('isSaveAvailable: DATABASE_URL이 비었거나 없으면 false', () => {
  assert.equal(isSaveAvailable({}), false);
  assert.equal(isSaveAvailable({ DATABASE_URL: '' }), false);
  assert.equal(isSaveAvailable({ DATABASE_URL: '   ' }), false);
  assert.equal(isSaveAvailable({ DATABASE_URL: 'postgres://127.0.0.1:9/sample' }), true);
});

test('isSaveAvailable: 인자가 없으면 process.env를 읽는다', () => {
  const saved = process.env.DATABASE_URL;
  try {
    delete process.env.DATABASE_URL;
    assert.equal(isSaveAvailable(), false);
    process.env.DATABASE_URL = 'postgres://127.0.0.1:9/sample';
    assert.equal(isSaveAvailable(), true);
  } finally {
    if (saved === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = saved;
  }
});

test('save-availability는 pg·lib/db를 import하지 않는다(페이지에서 써도 됨)', () => {
  const src = read('lib/save-availability.ts');
  assert.doesNotMatch(src, /from\s+['"](pg|.*\/db(\.ts)?)['"]/);
});

test('DB 미연결이면 로그인·가입·복구·내 정보 화면은 세션·폼보다 먼저 준비 중 안내를 돌려준다', () => {
  for (const p of ACCOUNT_PAGES) {
    const src = read(p);
    const guard = src.indexOf('if (!isSaveAvailable()) return <SaveUnavailable />;');
    assert.ok(guard > 0, `${p}: 준비 중 안내 분기`);
    const body = src.slice(src.indexOf('export default'));
    const guardInBody = body.indexOf('if (!isSaveAvailable())');
    for (const later of ['currentUser()', '<AccountShell>', 'redirect(']) {
      const at = body.indexOf(later);
      if (at >= 0) assert.ok(guardInBody < at, `${p}: ${later}보다 먼저 확인`);
    }
  }
  const unavailable = read('components/SaveUnavailable.tsx');
  assert.match(unavailable, /STATUS_TEXT\.saveUnavailable/);
  assert.match(unavailable, /<StatusPanel/);
  assert.doesNotMatch(unavailable, /Form|fetch\(|postJson/, '안내 화면은 폼·API를 쓰지 않음');
});

test('레슨·홈·소개 화면은 저장 가능 여부와 상관없이 그대로 열린다', () => {
  const files = ['app/page.tsx', 'app/about/page.tsx', 'app/start/page.tsx'];
  for (const d of readdirSync(new URL('../app/learn/[lesson]/', import.meta.url))) {
    if (/\.tsx?$/.test(d)) files.push(`app/learn/[lesson]/${d}`);
  }
  for (const f of files) {
    assert.doesNotMatch(read(f), /isSaveAvailable|SaveUnavailable/, `${f}: 저장 안내로 막지 않음`);
  }
});

test('화면 검사 서버: DATABASE_URL이 없으면 연결 안 되는 자리 표시 주소, 있으면 그대로', () => {
  assert.equal(screensDatabaseUrl({}), SCREENS_DB_PLACEHOLDER);
  assert.equal(screensDatabaseUrl({ DATABASE_URL: ' ' }), SCREENS_DB_PLACEHOLDER);
  assert.equal(screensDatabaseUrl({ DATABASE_URL: 'postgres://127.0.0.1:5432/app_test' }), 'postgres://127.0.0.1:5432/app_test');
  assert.doesNotMatch(SCREENS_DB_PLACEHOLDER, /@/, '자리 표시 주소에 계정·비밀번호 없음');
  assert.match(read('scripts/screens/run.mjs'), /DATABASE_URL: screensDatabaseUrl\(process\.env\)/);
});
