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

/**
 * 형식 3 동작을 말하는 문장 세 가지. 각 목록 항목 하나가 **처음부터 끝까지** 한 문장 패턴과 맞아야 해요:
 * 주어(무엇이)로 시작해서, 정해진 연결 말만 거쳐, 긍정 서술어(어떻게 보인다)로 끝나요.
 * 주어와 서술어 사이에 다른 절('…다르지만, 코스는')이 끼면 주어가 바뀌므로 통과하지 않아요.
 * 괄호 풀이 `(…)`와 '자주 하는'·'한 줄'·'제목만이 아니라'·'통째로' 같은 정해진 말만 선택으로 허용해요.
 */
const PAREN = String.raw`(?:\([^()]*\))?`;
const END = String.raw`\.?$`;
const POSITIVE_CLAIMS = [
  {
    label: '공통 소제목의 본문·실수·실습·체크는 모든 수준이 같다',
    pattern: new RegExp(`^공통 소제목${PAREN}의 본문·(?:자주 하는 )?실수·실습·체크는 모든 수준이 (?:똑)?같다${END}`),
  },
  {
    label: '용어 풀이는 왕초보에게만 보인다',
    pattern: new RegExp(`^용어 풀이(?: 한 줄)?${PAREN}(?:은|는) 왕초보${PAREN}에게만 보인다${END}`),
  },
  {
    label: 'levels 소제목은 그 안의 본문까지 해당 수준에만 보인다',
    pattern: new RegExp(
      `^\`levels\`가 붙은 소제목${PAREN}은 (?:제목만이 아니라 )?그 안의 본문(?: 블록)?${PAREN}까지 (?:통째로 )?(?:해당|그) 수준에만 보인다${END}`,
    ),
  },
];

/** 목록 항목 한 줄이 주장 하나를 처음부터 끝까지 말하는지. */
function saysPositively(line, claim) {
  const text = line.replace(/^\s*-\s*/, '').trim();
  return claim.pattern.test(text);
}

/** 수준 안내 절에서 빠진 주장 이름 목록. */
function missingClaims(doc) {
  const section = levelGuideSection(doc);
  return POSITIVE_CLAIMS.filter((claim) => !section.some((l) => saysPositively(l, claim))).map((c) => c.label);
}

test('PROJECT_PLAN 수준 안내 절은 형식 3 실제 동작 세 가지를 각각 긍정형으로 말해요', () => {
  assert.deepEqual(
    missingClaims(PLAN),
    [],
    '수준 안내 절에 주어로 시작해 긍정 서술어로 끝나는 문장이 빠졌어요',
  );
});

const GOOD = [
  '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같다.',
  '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보인다.',
  "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보인다.",
];
const BAD = [
  [
    '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같지 않다.',
    '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같다고 할 수 없다.',
    '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 수준마다 다르다.',
    // 검수 반례: 앞 절이 주어를 주고 뒤 절의 '같다'는 다른 주어(코스)에 걸림
    '- 공통 소제목의 본문·실수·실습·체크는 수준마다 다르지만, 코스는 모든 수준이 같다.',
    '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 수준마다 다르고, 레슨 순서는 모든 수준이 같다.',
  ],
  [
    '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보이지 않는다.',
    '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보인다고 할 수 없다.',
    '- 용어 풀이 한 줄(`sections[].terms`)은 모든 수준에 보인다.',
    '- 용어 풀이 한 줄(`sections[].terms`)은 모든 수준에 보이지만, 그림 설명은 왕초보에게만 보인다.',
  ],
  [
    "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보이지 않는다.",
    "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보인다고 할 수 없다.",
    "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만 해당 수준에만 보인다.",
    "- `levels`가 붙은 소제목은 제목만 해당 수준에만 보이고, 그 안의 본문 블록까지 모든 수준에 보이며, 체크는 그 수준에만 보인다.",
  ],
];

test('문장 검사는 뒤집힌 문장·주어가 바뀐 문장을 통과시키지 않아요', () => {
  POSITIVE_CLAIMS.forEach((claim, i) => {
    assert.ok(saysPositively(GOOD[i], claim), `정상 문장을 못 알아봐요: ${claim.label}`);
    for (const line of BAD[i]) {
      assert.ok(!saysPositively(line, claim), `뒤집힌 문장이 통과해요: ${line}`);
    }
  });
});

test('실제 수준 안내 절에서 정상 문장만 반례로 바꾸면 절 검사가 실패해요', () => {
  POSITIVE_CLAIMS.forEach((claim, i) => {
    // 실제 문서의 정상 문장 한 줄(들여쓰기 포함)을 찾아 그대로 반례로 치환
    const lines = PLAN.split('\n');
    const idx = lines.findIndex((l) => saysPositively(l, claim));
    assert.ok(idx >= 0, `PROJECT_PLAN에서 "${claim.label}" 문장을 못 찾았어요`);
    const indent = lines[idx].match(/^\s*/)[0];
    for (const bad of BAD[i]) {
      const mutated = [...lines];
      mutated[idx] = indent + bad;
      assert.ok(
        missingClaims(mutated.join('\n')).includes(claim.label),
        `반례로 바꾼 문서가 절 검사를 통과해요: ${bad}`,
      );
    }
  });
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
