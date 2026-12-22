// 월 1회 점검 Issue 판단(scripts/content-check-issue.mjs) — 가짜 exec만 쓰고 실제 git·gh는 부르지 않아요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { END, START, buildReport, mergeIntoDoc } from '../scripts/content-check.mjs';
import { assertTracked, classifyDiff, decideIssue, extractSummary, issueTitle, runMonthly } from '../scripts/content-check-issue.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const SCRIPT = path.join(ROOT, 'scripts', 'content-check-issue.mjs');
const TIMEOUT = () => Object.assign(new Error('spawnSync ETIMEDOUT'), { code: 'ETIMEDOUT' });
const NOW = new Date('2026-12-04T01:00:00Z');
const TITLE = issueTitle(NOW);
const BODY = '/tmp/fake-body.md';

const report = buildReport({
  lessons: [{ file: 'content/lessons/1/1-1.json', data: { id: '1-1', title: '가짜 레슨' } }],
  today: '2026-12-04',
  staleDays: 90,
  feedback: { status: '건너뜀(--no-db)', counts: null },
});
const GOOD = mergeIntoDoc(null, report);

const swap = (from, to) => {
  assert.ok(GOOD.includes(from), `정상 문서에 '${from}'`);
  return GOOD.replace(from, to);
};

test('assertTracked: status 0만 통과', () => {
  assert.doesNotThrow(() => assertTracked({ status: 0 }));
  for (const r of [{ status: 1 }, { status: 128 }, { status: null }, undefined, null, 'x', { status: 0, error: new Error('x') }, { status: null, error: TIMEOUT() }]) {
    assert.throws(() => assertTracked(r), /git ls-files/);
  }
});

test('classifyDiff: 0 unchanged, 1 changed, 그 밖은 throw', () => {
  assert.equal(classifyDiff({ status: 0 }), 'unchanged');
  assert.equal(classifyDiff({ status: 1 }), 'changed');
  for (const r of [{ status: 128 }, { status: 2 }, { status: null }, undefined, null, 'x', {}, { status: 0, error: new Error('x') }, { status: 1, error: new Error('x') }, { status: null, error: TIMEOUT() }]) {
    assert.throws(() => classifyDiff(r), /git diff/);
  }
});

test('extractSummary: 정상 문서는 요약 표와 안내 문장', () => {
  const body = extractSummary(GOOD);
  assert.ok(body.includes('| 레슨 수 | 1 |') && body.includes('| 항목 | 값 |'));
  assert.ok(body.includes('전체 결과는 npm run content:check 를 직접 돌려 docs/CONTENT_REVIEW.md에서 봐요.'));
  assert.ok(!body.includes('### 레슨별 현황'));
});

test('extractSummary: 잘못된 문서는 모두 throw', () => {
  const lesson = '### 레슨별 현황';
  const cases = {
    빈문자열: '',
    undefined: undefined,
    표시없음: GOOD.replace(START, '').replace(END, ''),
    END가앞: null,
    요약없음: swap('### 요약', '### 개요'),
    레슨별현황없음: swap(lesson, '### 다른 제목'),
    현황이요약보다앞: null,
    표머리없음: swap('| 항목 | 값 |', '| 이름 | 값 |'),
    구분선없음: swap('| --- | --- |\n| 레슨 수', '| 레슨 수'),
    구분선이바로다음아님: swap('| 항목 | 값 |\n| --- | --- |', '| 항목 | 값 |\n\n| --- | --- |'),
    레슨수행없음: swap('| 레슨 수 | 1 |', '| 수업 수 | 1 |'),
    값빈칸: swap('| 레슨 수 | 1 |', '| 레슨 수 |  |'),
    값abc: swap('| 레슨 수 | 1 |', '| 레슨 수 | abc |'),
    값0: swap('| 레슨 수 | 1 |', '| 레슨 수 | 0 |'),
    값00: swap('| 레슨 수 | 1 |', '| 레슨 수 | 00 |'),
    '값-1': swap('| 레슨 수 | 1 |', '| 레슨 수 | -1 |'),
    '값1.5': swap('| 레슨 수 | 1 |', '| 레슨 수 | 1.5 |'),
  };
  // END가 앞: 표시 순서를 뒤집어요
  cases.END가앞 = GOOD.replace(START, '@@S@@').replace(END, START).replace('@@S@@', END);
  // 현황이 요약보다 앞: 두 제목 자리를 맞바꿔요
  cases.현황이요약보다앞 = GOOD.replace('### 요약', '@@A@@').replace(lesson, '### 요약').replace('@@A@@', lesson);
  for (const [name, doc] of Object.entries(cases)) {
    assert.throws(() => extractSummary(doc), /요약 표/, name);
  }
});

test('extractSummary: 요약 제목 위치 경계', () => {
  const sum = GOOD.slice(GOOD.indexOf('### 요약'), GOOD.indexOf('### 레슨별 현황'));
  // 요약 제목 바로 뒤에 현황 제목이 붙으면(요약이 비면) throw
  assert.throws(() => extractSummary(GOOD.replace(sum, '### 요약\n\n')), /요약 표/);
  // 요약 제목 뒤 공백이 있어도 정상
  assert.ok(extractSummary(GOOD.replace('### 요약', '### 요약  ')).includes('| 레슨 수 | 1 |'));
  // 요약 제목이 표시 시작 바로 뒤 첫 줄이어도 정상
  assert.ok(extractSummary(`${START}\n${sum}### 레슨별 현황\n${END}`).includes('| 레슨 수 | 1 |'));
  // 현황 제목만 있고 요약 제목이 표시 밖(앞)에 있으면 throw
  assert.throws(() => extractSummary(`### 요약\n${START}\n### 레슨별 현황\n${END}`), /요약 표/);
});

test('extractSummary: 종료 제목은 줄 전체가 일치해야 해요', () => {
  for (const bad of ['### 레슨별 현황표', '### 레슨별 현황입니다', '### 레슨별 현황 없음', '### 레슨별 현황:', '#### 레슨별 현황']) {
    assert.throws(() => extractSummary(swap('### 레슨별 현황', bad)), /요약 표/, bad);
  }
  for (const okTitle of ['### 레슨별 현황 ', '### 레슨별 현황\t', '### 레슨별 현황\r']) {
    assert.ok(extractSummary(swap('### 레슨별 현황', okTitle)).includes('| 레슨 수 | 1 |'));
  }
  assert.ok(extractSummary(GOOD.replace('### 요약', '### 요약\r')).includes('| 레슨 수 | 1 |'));
  assert.throws(() => extractSummary(swap('### 요약', '### 요약표')), /요약 표/);
});

// ── 표시·요약이 하나로 정해지지 않는 문서 ───────────────────────
const innerOf = (doc) => doc.slice(doc.indexOf(START) + START.length, doc.indexOf(END));
const SUM_START = GOOD.indexOf('### 요약');
const SUM_END = GOOD.indexOf('### 레슨별 현황');
const SUMMARY_PART = GOOD.slice(SUM_START, SUM_END);
const TABLE_HEAD = '| 항목 | 값 |\n| --- | --- |\n';
const withSummary = (body) => GOOD.replace(SUMMARY_PART, `### 요약\n\n${body}\n\n`);
const OLD_REPORT = buildReport({
  lessons: [
    { file: 'content/lessons/1/1-1.json', data: { id: '1-1', title: '가짜 레슨' } },
    { file: 'content/lessons/1/1-2.json', data: { id: '1-2', title: '가짜 레슨 둘' } },
  ],
  today: '2026-12-04',
  staleDays: 90,
  feedback: { status: '건너뜀(--no-db)', counts: null },
});
const OLD_DOC = mergeIntoDoc(null, OLD_REPORT);
// 옛 도구가 만든 문서: END만 지워지고 뒤에 새 블록이 붙은 모양(mergeIntoDoc은 이제 거부하므로 직접 이어 붙여요)
const LEGACY = `${OLD_DOC.replace(END, '').trimEnd()}\n\n## 점검 결과\n\n${START}\n${report}\n${END}\n`;
const NOSPACE_START = '<!--content-check:start-->';
const NOSPACE_END = '<!--content-check:end-->';

const MARKER_CASES = {
  옛도구가만든문서: LEGACY,
  START만: GOOD.replace(END, ''),
  END만: GOOD.replace(START, ''),
  역순: GOOD.replace(START, '@@S@@').replace(END, START).replace('@@S@@', END),
  온전한쌍두개: `${GOOD}\n${GOOD}`,
  START하나END둘: `${GOOD}\n${END}`,
  공백없는변형END: GOOD.replace(END, NOSPACE_END),
  정상쌍과변형START: `${NOSPACE_START}\n${GOOD}`,
  정상쌍과변형END: `${GOOD}\n${NOSPACE_END}`,
  요약제목둘: GOOD.replace('### 레슨별 현황', '### 요약\n\n설명이에요.\n\n### 레슨별 현황'),
  현황제목둘: GOOD.replace('### 레슨별 현황', '### 레슨별 현황\n\n### 레슨별 현황'),
};
const TABLE_CASES = {
  레슨수행둘: withSummary(`${TABLE_HEAD}| 레슨 수 | 1 |\n| 레슨 수 | 2 |`),
  첫값빈칸둘째숫자: withSummary(`${TABLE_HEAD}| 레슨 수 |  |\n| 레슨 수 | 1 |`),
  표두쌍둘째에만레슨수: withSummary(`${TABLE_HEAD}| 피드백 수 | 0 |\n\n${TABLE_HEAD}| 레슨 수 | 1 |`),
  머리둘구분선하나: withSummary(`| 항목 | 값 |\n${TABLE_HEAD}| 레슨 수 | 1 |`),
  머리하나구분선둘: withSummary(`${TABLE_HEAD}| 레슨 수 | 1 |\n| --- | --- |`),
};
const OUTSIDE_CASES = {
  빈줄뒤레슨수: withSummary(`${TABLE_HEAD}| 피드백 수 | 0 |\n\n| 레슨 수 | 2 |`),
  문단뒤레슨수: withSummary(`${TABLE_HEAD}| 피드백 수 | 0 |\n\n표 아래 설명이에요.\n| 레슨 수 | 2 |`),
  다른행뒤레슨수: withSummary(`${TABLE_HEAD}| 피드백 수 | 0 |\n| 레슨 수 | 2 |`),
};
const ALL_BAD = { ...MARKER_CASES, ...TABLE_CASES, ...OUTSIDE_CASES };

test('extractSummary: 표시가 하나로 정해지지 않으면 모두 throw', () => {
  assert.ok(LEGACY.split(START).length - 1 === 2 && LEGACY.split(END).length - 1 === 1, '재현 입력은 START 2개·END 1개');
  assert.ok(LEGACY.includes('| 레슨 수 | 2 |') && LEGACY.includes('| 레슨 수 | 1 |'));
  for (const [name, doc] of Object.entries(MARKER_CASES)) {
    assert.throws(() => extractSummary(doc), /요약 표/, name);
  }
});

test('extractSummary: 요약 안 표 모양이 하나로 정해지지 않으면 throw', () => {
  for (const [name, doc] of Object.entries(TABLE_CASES)) {
    assert.throws(() => extractSummary(doc), /요약 표/, name);
  }
  assert.ok(innerOf(GOOD).includes('### 요약'));
});

test('extractSummary: 레슨 수 행은 구분선 바로 다음 줄이어야 해요', () => {
  for (const [name, doc] of Object.entries(OUTSIDE_CASES)) {
    assert.throws(() => extractSummary(doc), /요약 표/, name);
  }
  const ok = extractSummary(withSummary(`${TABLE_HEAD}| 레슨 수 | 3 |\n| 피드백 수 | 0 |`));
  assert.ok(ok.includes('| 레슨 수 | 3 |') && ok.includes('| 피드백 수 | 0 |'));
  assert.ok(extractSummary(GOOD).includes('| 레슨 수 | 1 |'));
});

test('extractSummary: 현황 제목이 요약 제목보다 앞이면 순서 때문에 throw', () => {
  const swapped = GOOD.replace('### 요약', '@@A@@').replace('### 레슨별 현황', '### 요약').replace('@@A@@', '### 레슨별 현황');
  assert.throws(() => extractSummary(swapped), /요약 표를 찾지 못했어요: .*보다 앞이에요/);
  const h = harness({ doc: swapped });
  assert.throws(() => h.run(), /보다 앞이에요/);
  assert.equal(h.gh(), 0);
  assert.equal(h.writes.length, 0);
});

test('runMonthly: 표시·요약이 하나로 정해지지 않으면 gh 0회·쓰기 0회', () => {
  for (const [name, doc] of Object.entries(ALL_BAD)) {
    const h = harness({ doc });
    assert.throws(() => h.run(), /요약 표/, name);
    assert.equal(h.gh(), 0, name);
    assert.equal(h.writes.length, 0, name);
  }
});

test('issueTitle: 한국 날짜 기준 월', () => {
  assert.equal(issueTitle(new Date('2026-12-31T15:00:00Z')), '[content] 월 1회 점검 2027-01');
  assert.equal(issueTitle(new Date('2026-12-31T14:59:00Z')), '[content] 월 1회 점검 2026-12');
});

const ok = (list) => ({ status: 0, stdout: JSON.stringify(list) });
const titles = (...t) => t.map((title) => ({ title }));

test('decideIssue: limit 검사', () => {
  for (const l of [0, -1, 1.5, undefined, '2', NaN]) assert.throws(() => decideIssue(ok([]), TITLE, l), /limit/);
});

test('decideIssue: 조회 실패·형식 오류는 throw', () => {
  const bad = [
    { status: 1, stdout: '[]' },
    { status: null, stdout: '', error: TIMEOUT() },
    { status: 0, stdout: '[]', error: new Error('x') },
    undefined,
    { status: 0, stdout: '' },
    { status: 0, stdout: '   ' },
    { status: 0 },
    { status: 0, stdout: 'not json' },
    { status: 0, stdout: '{}' },
    { status: 0, stdout: '[{"title":3}]' },
    { status: 0, stdout: '[{"name":"x"}]' },
    { status: 0, stdout: '[null]' },
    ok([{ title: TITLE }, { title: 3 }]),
  ];
  for (const r of bad) assert.throws(() => decideIssue(r, TITLE, 200));
});

test('decideIssue: 일치·잘림 판단', () => {
  assert.equal(decideIssue(ok(titles(TITLE)), TITLE, 200), 'skip');
  assert.equal(decideIssue(ok(titles(`${TITLE} (재실행)`)), TITLE, 200), 'create');
  assert.equal(decideIssue(ok(titles(` ${TITLE}`)), TITLE, 200), 'create');
  assert.equal(decideIssue(ok([]), TITLE, 200), 'create');
  assert.throws(() => decideIssue(ok(titles('가', '나')), TITLE, 2), /잘렸/);
  assert.equal(decideIssue(ok(titles('가', TITLE)), TITLE, 2), 'skip');
  assert.equal(decideIssue(ok(titles('가')), TITLE, 2), 'create');
});

// ── runMonthly ───────────────────────────────────────────────
/** 호출 기록을 남기는 가짜. handlers: { 'git ls-files': 결과|함수, ... } */
function harness(over = {}) {
  const calls = [];
  const reads = [];
  const writes = [];
  const base = {
    'git ls-files': { status: 0 },
    'git diff': { status: 1 },
    'gh issue list': ok([]),
    'gh issue create': { status: 0 },
  };
  const h = { ...base, ...over };
  const exec = (cmd, args) => {
    calls.push([cmd, ...args]);
    const key = cmd === 'git' ? `git ${args[0]}` : `gh ${args[0]} ${args[1]}`;
    const v = h[key];
    if (v instanceof Error) throw v;
    return typeof v === 'function' ? v() : v;
  };
  const doc = over.doc ?? GOOD;
  const readFile = (p) => {
    reads.push(p);
    if (doc instanceof Error) throw doc;
    return doc;
  };
  const writeFile = (p, d) => {
    if (over.writeError) throw over.writeError;
    writes.push([p, d]);
  };
  const run = (extra = {}) => runMonthly({ exec, readFile, writeFile, now: NOW, bodyPath: BODY, ...extra });
  const count = (cmd, a, b) => calls.filter((c) => c[0] === cmd && c[1] === a && (b === undefined || c[2] === b)).length;
  return { run, calls, reads, writes, gh: () => calls.filter((c) => c[0] === 'gh').length, creates: () => count('gh', 'issue', 'create'), diffs: () => count('git', 'diff') };
}

test('runMonthly: 추적 확인 실패는 throw이고 아무것도 더 부르지 않음', () => {
  const lsErrs = [{ status: 1 }, { status: 128 }, { status: null, error: TIMEOUT() }, new Error('boom')];
  for (const ls of lsErrs) {
    const h = harness({ 'git ls-files': ls });
    assert.throws(() => h.run());
    assert.equal(h.gh(), 0);
    assert.equal(h.diffs(), 0);
    assert.equal(h.reads.length, 0);
    assert.equal(h.writes.length, 0);
    assert.equal(h.creates(), 0);
  }
});

test('runMonthly: 변경 없음은 unchanged이고 gh·writeFile 0회', () => {
  const h = harness({ 'git diff': { status: 0 } });
  assert.deepEqual(h.run(), { action: 'unchanged' });
  assert.equal(h.gh(), 0);
  assert.equal(h.writes.length, 0);
});

test('runMonthly: diff 실패는 throw이고 gh 0회', () => {
  for (const d of [{ status: 128 }, { status: null, error: TIMEOUT() }, new Error('boom')]) {
    const h = harness({ 'git diff': d });
    assert.throws(() => h.run());
    assert.equal(h.gh(), 0);
    assert.equal(h.writes.length, 0);
  }
});

test('runMonthly: 읽기·쓰기·요약 실패는 gh 0회', () => {
  const enoent = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  let h = harness({ doc: enoent });
  assert.throws(() => h.run(), /ENOENT/);
  assert.equal(h.gh(), 0);
  assert.equal(h.writes.length, 0);
  for (const doc of ['', '표시 없는 문서', swap('| 레슨 수 | 1 |', '| 레슨 수 | 0 |'), swap('| 항목 | 값 |', '| 이름 | 값 |')]) {
    h = harness({ doc });
    assert.throws(() => h.run(), /요약 표/);
    assert.equal(h.gh(), 0);
    assert.equal(h.writes.length, 0);
  }
  h = harness({ writeError: new Error('EACCES') });
  assert.throws(() => h.run(), /EACCES/);
  assert.equal(h.gh(), 0);
});

test('runMonthly: diff status null(error 없음)도 gh 0회', () => {
  const h = harness({ 'git diff': { status: null } });
  assert.throws(() => h.run(), /git diff/);
  assert.equal(h.gh(), 0);
  assert.equal(h.writes.length, 0);
});

test('runMonthly: 요약 표 모양이 틀리면 gh 0회', () => {
  const lesson = '### 레슨별 현황';
  const docs = {
    구분선없음: swap('| --- | --- |\n| 레슨 수', '| 레슨 수'),
    구분선이바로다음아님: swap('| 항목 | 값 |\n| --- | --- |', '| 항목 | 값 |\n\n| --- | --- |'),
    값빈칸: swap('| 레슨 수 | 1 |', '| 레슨 수 |  |'),
    값abc: swap('| 레슨 수 | 1 |', '| 레슨 수 | abc |'),
    값0: swap('| 레슨 수 | 1 |', '| 레슨 수 | 0 |'),
    '값-1': swap('| 레슨 수 | 1 |', '| 레슨 수 | -1 |'),
    '값1.5': swap('| 레슨 수 | 1 |', '| 레슨 수 | 1.5 |'),
    현황표: swap(lesson, `${lesson}표`),
    현황입니다: swap(lesson, `${lesson}입니다`),
    현황없음: swap(lesson, `${lesson} 없음`),
  };
  for (const [name, doc] of Object.entries(docs)) {
    const h = harness({ doc });
    assert.throws(() => h.run(), /요약 표/, name);
    assert.equal(h.gh(), 0, name);
    assert.equal(h.writes.length, 0, name);
  }
});

test('runMonthly: 목록 형식 오류는 create 0회', () => {
  const bads = [
    ok([{ title: 3 }]),
    ok([null]),
    ok([{ title: TITLE }, { title: 3 }]),
    ok([{ title: TITLE }, null]),
    ok([{ title: TITLE }, { name: 'x' }]),
    { status: 0, stdout: '{}' },
    { status: 0 },
  ];
  for (const l of bads) {
    const h = harness({ 'gh issue list': l });
    assert.throws(() => h.run());
    assert.equal(h.creates(), 0);
  }
});

test('runMonthly: 목록 조회 실패는 create 0회', () => {
  const bads = [
    { status: 1, stdout: '' },
    { status: null, stdout: '', error: TIMEOUT() },
    new Error('boom'),
    { status: 0, stdout: '' },
    { status: 0, stdout: '[{"name":"x"}]' },
    { status: 0, stdout: 'not json' },
  ];
  for (const l of bads) {
    const h = harness({ 'gh issue list': l });
    assert.throws(() => h.run());
    assert.equal(h.creates(), 0);
  }
});

test('runMonthly: 목록 잘림은 create 0회', () => {
  const many = (n) => ok(Array.from({ length: n }, (_, i) => ({ title: `다른 제목 ${i}` })));
  let h = harness({ 'gh issue list': many(200) });
  assert.throws(() => h.run(), /잘렸/);
  assert.equal(h.creates(), 0);
  h = harness({ 'gh issue list': many(3) });
  assert.throws(() => h.run({ limit: 3 }), /잘렸/);
  assert.equal(h.creates(), 0);
});

test('runMonthly: 같은 제목이 있으면 skip', () => {
  const h = harness({ 'gh issue list': ok(titles(TITLE)) });
  assert.deepEqual(h.run(), { action: 'skip', title: TITLE });
  assert.equal(h.creates(), 0);
});

test('runMonthly: 정상은 create 1회이고 호출 순서·인자가 맞음', () => {
  const h = harness();
  assert.deepEqual(h.run(), { action: 'created', title: TITLE });
  assert.equal(h.creates(), 1);
  assert.deepEqual(
    h.calls.map((c) => c.slice(0, 3).join(' ')),
    ['git ls-files --error-unmatch', 'git diff --quiet', 'gh issue list', 'gh issue create'],
  );
  assert.deepEqual(h.calls[0], ['git', 'ls-files', '--error-unmatch', '--', 'docs/CONTENT_REVIEW.md']);
  assert.deepEqual(h.calls[1], ['git', 'diff', '--quiet', '--', 'docs/CONTENT_REVIEW.md']);
  assert.deepEqual(h.calls[2], ['gh', 'issue', 'list', '--state', 'open', '--limit', '200', '--json', 'title']);
  assert.deepEqual(h.calls[3], ['gh', 'issue', 'create', '--title', TITLE, '--body-file', BODY]);
  assert.deepEqual(h.reads, ['docs/CONTENT_REVIEW.md']);
  assert.equal(h.writes.length, 1);
  assert.equal(h.writes[0][0], BODY);
  assert.ok(h.writes[0][1].includes('| 레슨 수 | 1 |'));
});

test('runMonthly: 사용자 지정 limit은 list와 판단에 같이 쓰임', () => {
  let h = harness({ 'gh issue list': ok(titles('가', '나')) });
  assert.deepEqual(h.run({ limit: 3 }).action, 'created');
  assert.deepEqual(h.calls[2], ['gh', 'issue', 'list', '--state', 'open', '--limit', '3', '--json', 'title']);
  assert.equal(h.creates(), 1);
  h = harness({ 'gh issue list': ok(titles('가', '나', '다')) });
  assert.throws(() => h.run({ limit: 3 }), /잘렸/);
  assert.equal(h.creates(), 0);
});

test('runMonthly: create 실패는 재시도 없이 throw', () => {
  for (const c of [{ status: 1 }, { status: null, error: TIMEOUT() }, new Error('boom')]) {
    const h = harness({ 'gh issue create': c });
    assert.throws(() => h.run());
    assert.equal(h.creates(), 1);
  }
});

test('runMonthly: 같은 입력으로 두 번 불러도 같은 결과', () => {
  const h = harness();
  const a = h.run();
  const b = h.run();
  assert.deepEqual(a, b);
  assert.equal(a.action, 'created');
});

// 가짜 git·gh: 불린 이름을 로그 파일에 덧붙이고 exit 1. PATH는 이 폴더만이라 실제 git·gh는 못 불려요.
function fakeCli(args) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cci-'));
  const bin = path.join(base, 'bin');
  const cwd = path.join(base, 'work');
  fs.mkdirSync(bin);
  fs.mkdirSync(cwd);
  const log = path.join(base, 'calls.log');
  for (const name of ['git', 'gh']) {
    fs.writeFileSync(path.join(bin, name), `#!/bin/sh\necho ${name} >> "$FAKE_LOG"\nexit 1\n`, { mode: 0o755 });
  }
  const r = spawnSync(process.execPath, [SCRIPT, ...args(cwd)], {
    cwd,
    encoding: 'utf8',
    env: { PATH: bin, FAKE_LOG: log },
  });
  const calls = fs.existsSync(log) ? fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) : [];
  return { r, calls, files: fs.readdirSync(cwd), cwd };
}

test('CLI: --body-file 없음·모르는 인자는 실패', () => {
  const bad = [
    [],
    ['--foo'],
    ['--body-file'],
    ['--body-file', 'x', '--foo'],
    ['--body-file', ''],
    ['--body-file', '   '],
    ['--body-file', '--no-db'],
    ['--body-file', '-x'],
    ['--no-db', '--body-file'],
    ['--body-file=x'],
  ];
  const needValue = new Set(['', '   ', '--no-db', '-x']);
  for (const args of bad) {
    const { r, calls, files } = fakeCli(() => args);
    const label = JSON.stringify(args);
    assert.equal(r.status, 1, `종료 코드 1이어야 해요: ${label}`);
    assert.ok(r.stderr.includes('--body-file'), `${label}: ${r.stderr}`);
    assert.deepEqual(calls, [], `git·gh가 불리면 안 돼요: ${label}`);
    assert.deepEqual(files, [], `새 파일이 없어야 해요: ${label}`);
    if (args.length === 2 && args[0] === '--body-file' && needValue.has(args[1])) {
      assert.ok(r.stderr.includes('--body-file 뒤에 값이 필요해요'), `${label}: ${r.stderr}`);
    }
  }
});

test('CLI: 정상 경로면 가짜 git이 한 번만 불려요(대조)', () => {
  const { r, calls, files, cwd } = fakeCli((dir) => ['--body-file', path.join(dir, 'body.md')]);
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes('git ls-files'), r.stderr);
  assert.deepEqual(calls, ['git']);
  assert.deepEqual(files, []);
  assert.ok(!fs.existsSync(path.join(cwd, 'body.md')));
});
