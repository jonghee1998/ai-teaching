// 화면 테스트 시간 지킴(2026-12-11, 밤샘 점검): 레슨 전체 실습 블록 순회(크기마다 약 470곳)를 한 탭으로 차례로 열어
// CI 화면 잡 14분 중 11분이 여기였다. 탭 여러 개로 나눠 동시에 열도록 바꿨고, 누가 실수로 한 탭으로 되돌리면 여기서 막는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('run.mjs: 레슨 순회는 탭 여러 개로 나눠 동시에 열고, 모든 조합을 다 연 것을 확인한다', () => {
  const src = readFileSync('scripts/screens/run.mjs', 'utf8');
  const fn = src.slice(src.indexOf('async function checkAllLessons('), src.indexOf('async function main('));
  assert.match(src, /const LESSON_WORKERS = Math\.max\(1, Number\(process\.env\.SCREENS_LESSON_WORKERS\) \|\| 4\)/);
  assert.match(fn, /Promise\.all\(pages\.map\(/, '탭마다 동시에');
  assert.match(fn, /newPassContext\(browser,/, '추가 탭은 게이트 통과 컨텍스트');
  assert.match(fn, /total === jobs\.length/, '빠진 조합 없음 확인');
  assert.match(fn, /extra\.map\(\(c\) => c\.close\(\)\)/, '추가 컨텍스트 닫기');
  assert.match(src, /await checkAllLessons\(browser, page, base, size\);/);
});
