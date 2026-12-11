// 관리 화면 검사 안내(docs/ORCH_MANUAL.md·docs/PM_HANDOFF.md)가 지금 실행 기준과 같은지 확인하는 문서 회귀 테스트.
// 화면 수·경로 수는 코드(scripts/screens/admin-frame.mjs VIEWS × SIZES, admin-routes.mjs ADMIN_PATHS)에서 세요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ADMIN_PATHS } from '../scripts/screens/admin-routes.mjs';
import { SIZES } from '../scripts/screens/checks.mjs';

const manual = readFileSync('docs/ORCH_MANUAL.md', 'utf8');
const handoff = readFileSync('docs/PM_HANDOFF.md', 'utf8');
const frame = readFileSync('scripts/screens/admin-frame.mjs', 'utf8');

function viewCount() {
  const start = frame.indexOf('const VIEWS = [');
  const end = frame.indexOf('\nconst check', start);
  assert.ok(start > 0 && end > start, 'admin-frame.mjs VIEWS를 찾음');
  return (frame.slice(start, end).match(/\bkey: '/g) || []).length;
}

const lineWith = (doc, marker) => doc.split('\n').find((l) => l.includes(marker)) ?? '';

test('코드 기준 수: 관리 화면 14장·진짜 관리 경로 3개', () => {
  assert.equal(viewCount() * SIZES.length, 14);
  assert.equal(ADMIN_PATHS.length, 3);
});

test('ORCH_MANUAL: 옛 "네 화면 = 8장" 안내가 없음', () => {
  assert.ok(!manual.includes('네 화면 = 8장'));
  assert.ok(!manual.includes('CI 화면 검사(DB 없음)로 못 찍으므로'));
});

test('ORCH_MANUAL 관리 화면 항목: 화면 검사·DB 잡·Preview가 나뉘어 적힘', () => {
  const line = lineWith(manual, '**관리 화면과 `/api/auth/me`의 admin');
  assert.ok(line, '관리 화면 항목');
  // ① 화면 검사
  assert.match(line, /npm run screens/);
  assert.match(line, /14장/);
  assert.match(line, /세 개/);
  assert.match(line, /admin-routes\.mjs/);
  assert.match(line, /유효한 일반 계정 세션은 쓰지 않/);
  assert.match(line, /screensSkipPaths/);
  // ② DB 잡
  assert.match(line, /tests\/db\/admin\.test\.mjs/);
  assert.match(line, /requireAdminRequest/);
  assert.match(line, /일반 세션/);
  assert.match(line, /발급된 관리자/);
  // ③ Preview
  assert.match(line, /Preview/);
});

test('PM_HANDOFF 현재 상태: 화면 검사는 로그인 안 함·가짜 세션만, 일반 세션 거부는 DB 잡', () => {
  const line = lineWith(handoff, '관리 화면도 CI 화면 테스트에');
  assert.ok(line);
  assert.ok(!line.includes('관리자가 아니면 404인지 확인'));
  assert.match(line, /로그인 안 함·형식이 틀린 가짜 세션이면 404인지 확인/);
  assert.match(line, /tests\/db\/admin\.test\.mjs/);
  assert.match(line, /tests\/admin-screens-routes\.test\.mjs/);
});

test('PM_HANDOFF 0-1: 관리 화면 장수 안내가 지금 기준(14장)이고 사람 확인 문장은 남음', () => {
  const line = lineWith(handoff, '**관리 화면·상단 바 \'관리\' 링크');
  assert.ok(!/(?<!\d)4장/.test(line), '옛 4장 안내 없음');
  assert.match(line, /14장/);
  assert.match(line, /가짜 일반 계정으로 로그인하면 '관리'가 없고 \/admin·\/admin\/feedback 주소를 직접 열어도 404인지도 봐요/);
  for (const marker of ['**가입자 목록·진도 상세(두 크기', '**비밀번호 초기화(두 크기']) {
    const l = lineWith(handoff, marker);
    assert.ok(!/포함 (8|12)장/.test(l), `${marker}: 옛 장수 없음`);
  }
});
