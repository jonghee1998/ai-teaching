// 수준별 차이 문서 회귀 검사(DB 없음).
// 형식 3(2026-12-05)부터 레슨 안 수준별 차이는 두 가지뿐이에요:
//   ① 왕초보(beginner0)에게만 용어 풀이(terms)
//   ② levels가 붙은 소제목은 제목과 그 안의 본문 블록까지 그 수준에만
// 공통 소제목의 본문·실수·실습·체크는 모든 수준이 같아요(lib/lesson-view.ts v3Sections, LessonV3View).
// 문서(docs/PROJECT_PLAN.md·docs/PM_HANDOFF.md)가 옛 '설명·실습·확인 문제가 수준별로 다름' 주장으로 돌아가지 않게 막아요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { V3_TERM_LEVELS } from '../lib/lesson-view.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const PLAN = read('docs/PROJECT_PLAN.md');
const HANDOFF = read('docs/PM_HANDOFF.md');

/** 옛 주장 문구(옛 수준별 표·문장). 다시 나오면 안 돼요. */
const OLD_CLAIMS = ['설명·실습·확인 문제', '| 실습 | 화면 하나하나 따라 하기', '3줄 요약·그림은 공통'];

/** PROJECT_PLAN의 수준 안내 절: 수준 표 아래 '코스는 모두 같고' 항목부터 '이미 아는 모듈' 항목까지. */
function levelGuideSection(doc) {
  const lines = doc.split('\n');
  const start = lines.findIndex((l) => /^\s*- .*코스는 모두 같고/.test(l));
  assert.ok(start >= 0, "PROJECT_PLAN에 '코스는 모두 같고' 항목이 없어요");
  const endRel = lines.slice(start).findIndex((l) => /^\s*- .*이미 아는 모듈/.test(l));
  assert.ok(endRel >= 0, "PROJECT_PLAN의 '코스는 모두 같고' 항목 뒤에 '이미 아는 모듈' 항목이 없어요");
  return lines.slice(start, start + endRel + 1);
}

for (const [name, doc] of [
  ['docs/PROJECT_PLAN.md', PLAN],
  ['docs/PM_HANDOFF.md', HANDOFF],
]) {
  test(`${name}에 옛 수준별 차이 주장 문구가 없어요`, () => {
    for (const phrase of OLD_CLAIMS) {
      assert.ok(!doc.includes(phrase), `${name}에 옛 문구 '${phrase}'가 남아 있어요 — 형식 3 동작(용어 풀이·levels 소제목만 다름)으로 고쳐요`);
    }
  });
}

test('PROJECT_PLAN 수준 안내 절은 형식 3 실제 동작 세 가지를 각각 말해요', () => {
  const section = levelGuideSection(PLAN);
  const has = (pred) => section.some(pred);
  assert.ok(
    has((l) => l.includes('공통 소제목') && ['본문', '실수', '실습', '체크'].every((w) => l.includes(w)) && l.includes('같')),
    '수준 안내 절에 "공통 소제목의 본문·실수·실습·체크는 모든 수준이 같다"는 문장이 없어요',
  );
  assert.ok(
    has((l) => l.includes('왕초보') && l.includes('용어 풀이') && l.includes('에게만')),
    '수준 안내 절에 "왕초보에게만 용어 풀이가 보인다"는 문장이 없어요',
  );
  assert.ok(
    has((l) => l.includes('levels') && l.includes('본문') && /(해당|그) 수준에만/.test(l)),
    '수준 안내 절에 "levels 소제목은 그 안의 본문까지 해당 수준에만 보인다"는 문장이 없어요',
  );
});

test('수준 안내 절은 수준 표 아래, 레슨 구성 절(75행 근처) 앞에 있어요 — 다른 절 문장으로 통과하지 않게', () => {
  const section = levelGuideSection(PLAN).join('\n');
  assert.ok(!section.includes('## '), '잘라낸 수준 안내 절이 다른 절 머리까지 넘어갔어요');
  assert.ok(PLAN.indexOf(section) < PLAN.indexOf('## 레슨 한 개 구성'));
});

test('V3_TERM_LEVELS는 왕초보만이에요(바뀌면 PROJECT_PLAN·CONTENT_GUIDE·PM_HANDOFF 수준 설명도 고쳐요)', () => {
  assert.deepEqual(
    [...V3_TERM_LEVELS],
    ['beginner0'],
    'V3_TERM_LEVELS가 바뀌었어요 — docs/PROJECT_PLAN.md 수준 안내 절·docs/CONTENT_GUIDE.md 수준별 차이·docs/PM_HANDOFF.md도 같이 고쳐요',
  );
});
