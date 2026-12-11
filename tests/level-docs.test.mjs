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
 * 형식 3 동작을 말하는 긍정형 문장 세 가지. 서술어는 문장 끝에 긍정형으로 와야 해요
 * ('같지 않다'·'보이지 않는다'·'같다고 할 수 없다'처럼 뒤집으면 통과하지 않음).
 */
// '~만이 아니라'(범위를 넓히는 말)는 부정이 아니에요.
const NEGATION = /않|아니(?!라)|없다|못 ?하|못 ?보|다르다|달라진다/;
/** 서술어 뒤 문장 끝(마침표 선택)까지만 허용. */
const END = String.raw`\.?\s*$`;
const POSITIVE_CLAIMS = [
  {
    label: '공통 소제목의 본문·실수·실습·체크는 모든 수준이 같다',
    // 주어부: 공통 소제목 … 본문·실수·실습·체크 / 서술어: '모든 수준이 같다'로 끝남
    subject: (l) => l.includes('공통 소제목') && ['본문', '실수', '실습', '체크'].every((w) => l.includes(w)),
    predicate: new RegExp(`모든 수준이 (똑)?같다${END}`),
  },
  {
    label: '용어 풀이는 왕초보에게만 보인다',
    subject: (l) => l.includes('용어 풀이'),
    predicate: new RegExp(`왕초보(\\([^)]*\\))?에게만 보인다${END}`),
  },
  {
    label: 'levels 소제목은 그 안의 본문까지 해당 수준에만 보인다',
    subject: (l) => l.includes('`levels`가 붙은 소제목') && /본문[^.]*까지/.test(l),
    predicate: new RegExp(`(해당|그) 수준에만 보인다${END}`),
  },
];

/** 한 줄이 긍정형 주장 하나를 말하는지: 주어부 포함 + 긍정 서술어로 끝남 + 서술어 부분에 부정 없음. */
function saysPositively(line, claim) {
  const text = line.replace(/^\s*-\s*/, '');
  if (!claim.subject(text)) return false;
  const m = claim.predicate.exec(text);
  if (!m) return false;
  // 서술어 직전 절(마지막 쉼표 뒤)에 부정 표현이 끼어 있으면 안 됨(예: '같지 않고 모든 수준이 같다' 같은 뒤집기 방지)
  const lastClause = text.slice(0, m.index).split(/[,，]/).pop();
  return !NEGATION.test(lastClause) && !NEGATION.test(m[0]);
}

test('PROJECT_PLAN 수준 안내 절은 형식 3 실제 동작 세 가지를 각각 긍정형으로 말해요', () => {
  const section = levelGuideSection(PLAN);
  for (const claim of POSITIVE_CLAIMS) {
    assert.ok(
      section.some((l) => saysPositively(l, claim)),
      `수준 안내 절에 "${claim.label}"는 긍정형 문장이 없어요(서술어가 문장 끝에 긍정형으로 와야 해요)`,
    );
  }
});

test('긍정형 검사는 부정으로 뒤집힌 문장을 통과시키지 않아요', () => {
  const good = [
    '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같다.',
    '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보인다.',
    "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보인다.",
  ];
  const bad = [
    [
      '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같지 않다.',
      '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 모든 수준이 같다고 할 수 없다.',
      '- 공통 소제목(`levels` 없음)의 본문·자주 하는 실수·실습·체크는 수준마다 다르다.',
    ],
    [
      '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보이지 않는다.',
      '- 용어 풀이 한 줄(`sections[].terms`)은 왕초보(`beginner0`)에게만 보인다고 할 수 없다.',
      '- 용어 풀이 한 줄(`sections[].terms`)은 모든 수준에 보인다.',
    ],
    [
      "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보이지 않는다.",
      "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만이 아니라 그 안의 본문 블록(도식 포함)까지 통째로 해당 수준에만 보인다고 할 수 없다.",
      "- `levels`가 붙은 소제목(보통·숙련자 '조금 더' 소제목 등)은 제목만 해당 수준에만 보인다.",
    ],
  ];
  POSITIVE_CLAIMS.forEach((claim, i) => {
    assert.ok(saysPositively(good[i], claim), `긍정 문장을 못 알아봐요: ${claim.label}`);
    for (const line of bad[i]) {
      assert.ok(!saysPositively(line, claim), `뒤집힌 문장이 통과해요: ${line}`);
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
