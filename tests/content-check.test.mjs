// 월 1회 내용 점검 도구(scripts/content-check.mjs) — DB 없이.
// - 실제 CLI를 임시 폴더(가짜 레슨)로 실행하면 결과 파일이 생기고 TODO 목록(레슨·필드)·오래된 updates·피드백 건너뜀이 표로 들어감
// - 이미 있는 문서는 표시 사이만 바뀌고 절차 글은 그대로, 다시 돌려도 표시 블록은 하나
// - 실제 저장소 레슨으로도 예외 없이 보고서가 만들어지고, docs/CONTENT_REVIEW.md에 절차·PM 메모·표시가 있음
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  DEFAULT_STALE_DAYS,
  END,
  START,
  TOKEN,
  buildReport,
  feedbackCounts,
  findMarkers,
  findTodos,
  loadExtraContent,
  loadLessons,
  mergeIntoDoc,
  requireOptionValue,
  run,
  updatesStatus,
} from '../scripts/content-check.mjs';
import { extractSummary } from '../scripts/content-check-issue.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const SCRIPT = path.join(ROOT, 'scripts', 'content-check.mjs');

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-'));
  const write = (rel, obj) => {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(obj));
  };
  // 가짜 레슨(검사기 형식 전체가 아니라 도구가 읽는 필드만)
  write('content/lessons/1/1-1.json', {
    id: '1-1',
    title: '가짜 레슨 하나',
    byLevel: {
      beginner: {
        explain: ['첫 문단', `버튼 이름은 ${TOKEN}예요`],
        practice: { byAi: { chatgpt: { steps: ['메뉴 열기', `설정 위치 ${TOKEN}`] } } },
      },
    },
    updates: [{ date: '2026-01-10', level: 'minor', note: '말투 정리' }],
  });
  write('content/lessons/1/1-10.json', { id: '1-10', title: '가짜 레슨 열', updates: [{ date: '2026-11-20', level: 'added', note: '추가' }] });
  write('content/lessons/2/2-1.json', { id: '2-1', title: '가짜 | 파이프 제목' });
  return root;
}

const env = { ...process.env };
delete env.DATABASE_URL;

test('CLI 실행: 결과 파일을 만들고 TODO·오래된 updates·피드백 건너뜀을 표로 씀', () => {
  const root = makeFixture();
  const out = path.join(root, 'docs', 'CONTENT_REVIEW.md');
  assert.equal(fs.existsSync(out), false);
  const stdout = execFileSync(process.execPath, [SCRIPT, '--root', root, '--today', '2026-12-04'], { env, encoding: 'utf8' });
  assert.ok(fs.existsSync(out), '결과 파일이 생겨야 해요');
  assert.match(stdout, /레슨 3개 점검/);
  const doc = fs.readFileSync(out, 'utf8');
  assert.ok(doc.includes(START) && doc.includes(END));
  assert.match(doc, /_생성: 2026-12-04/);
  assert.match(doc, /\| 레슨 수 \| 3 \|/);
  assert.match(doc, /\| TODO\(확인 필요\) 자리 \| 2 \(레슨 1개\) \|/);
  // 레슨별 현황: 정렬(1-1 < 1-10 < 2-1), 오래됨, 파이프 이스케이프, 피드백 '—'
  assert.match(doc, /\| 1-1 \| 가짜 레슨 하나 \| 2 \| 2026-01-10 \| 328 \| 예 \| — \|/);
  assert.match(doc, /\| 1-10 \| 가짜 레슨 열 \| 0 \| 2026-11-20 \| 14 \|  \| — \|/);
  assert.match(doc, /\| 2-1 \| 가짜 \\\| 파이프 제목 \| 0 \| 없음 \| — \| 예 \| — \|/);
  assert.ok(doc.indexOf('| 1-1 |') < doc.indexOf('| 1-10 |') && doc.indexOf('| 1-10 |') < doc.indexOf('| 2-1 |'));
  assert.match(doc, /\| 오래된 updates\(없음 또는 90일 넘음\) \| 2 \|/);
  assert.match(doc, /\| 피드백 수 \| 건너뜀\(DATABASE_URL 없음\) \|/);
  // TODO 목록: 레슨·필드 경로
  assert.match(doc, /<code>content\/lessons\/1\/1-1.json<\/code>/);
  assert.match(doc, /`byLevel\.beginner\.explain\[1\]`/);
  assert.match(doc, /`byLevel\.beginner\.practice\.byAi\.chatgpt\.steps\[1\]`/);
});

test('기존 문서는 표시 사이만 바뀌고, 다시 돌려도 블록은 하나', () => {
  const root = makeFixture();
  const out = path.join(root, 'review.md');
  fs.writeFileSync(out, `# 절차\n\n손으로 쓴 절차\n\n${START}\n옛 결과\n${END}\n\n꼬리 글\n`);
  for (let i = 0; i < 2; i++) {
    execFileSync(process.execPath, [SCRIPT, '--root', root, '--out', out, '--today', '2026-12-04', '--stale-days', '400'], { env });
  }
  const doc = fs.readFileSync(out, 'utf8');
  assert.ok(doc.startsWith('# 절차\n\n손으로 쓴 절차\n\n'));
  assert.ok(doc.endsWith('\n\n꼬리 글\n'));
  assert.ok(!doc.includes('옛 결과'));
  assert.equal(doc.split(START).length, 2);
  assert.match(doc, /\| 오래된 updates\(없음 또는 400일 넘음\) \| 1 \|/);
});

test('잘못된 옵션은 실패 코드로 끝남', () => {
  assert.throws(() => execFileSync(process.execPath, [SCRIPT, '--today', '12/04'], { env, stdio: 'pipe' }));
  assert.throws(() => execFileSync(process.execPath, [SCRIPT, '--what'], { env, stdio: 'pipe' }));
  // 오류 문구·종료 코드와, 등호 문법은 모르는 옵션이라는 것 — 상대 경로 파일이 생길 수 있어 임시 폴더에서 돌려요
  const root = makeFixture();
  for (const [args, message] of [
    [['--today', '12/04'], /--today는 달력에 있는 YYYY-MM-DD 날짜여야 해요/],
    [['--what'], /모르는 옵션: --what/],
    [['--out=review.md'], /모르는 옵션: --out=review\.md/],
  ]) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-cwd-'));
    const r = runCli(['--root', root, ...args], { cwd });
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, message);
    assert.deepEqual(listFiles(cwd), []);
  }
  assert.equal(fs.existsSync(path.join(root, 'docs')), false);
});

test('findTodos·updatesStatus·mergeIntoDoc 단위', () => {
  assert.deepEqual(
    findTodos({ a: [`x ${TOKEN} y ${TOKEN}`], b: { c: 'no' } }).map((t) => t.field),
    ['a[0]', 'a[0]'],
  );
  assert.deepEqual(updatesStatus({}, '2026-12-04', 90), { last: null, days: null, stale: true });
  assert.deepEqual(updatesStatus({ updates: [{ date: '2026-09-05' }, { date: '2026-06-01' }] }, '2026-12-04', 90), {
    last: '2026-09-05',
    days: 90,
    stale: false,
  });
  const merged = mergeIntoDoc('# 제목만\n', '결과');
  assert.ok(merged.startsWith('# 제목만\n\n## 점검 결과\n\n'));
  assert.ok(merged.includes(`${START}\n결과\n${END}`));
});

test('피드백: DATABASE_URL 없음·--no-db는 건너뜀, 연결 실패는 오류 이름만', async () => {
  assert.equal((await feedbackCounts({ env: {} })).counts, null);
  assert.match((await feedbackCounts({ useDb: false, env: { DATABASE_URL: 'x' } })).status, /--no-db/);
  // 열려 있지 않은 로컬 포트 — 주소·계정이 상태 문구에 나오면 안 됨
  const r = await feedbackCounts({ env: { DATABASE_URL: 'postgres://fakeuser:fakepw@127.0.0.1:1/fakedb' } });
  assert.equal(r.counts, null);
  assert.match(r.status, /^건너뜀\(DB 연결·조회 실패: \w+\)$/);
  assert.ok(!/fakeuser|fakepw|127\.0\.0\.1/.test(r.status));
});

test('실제 저장소 레슨으로 보고서가 만들어지고 문서에 절차·PM 메모·표시가 있음', () => {
  const lessons = loadLessons(ROOT);
  assert.ok(lessons.length > 0);
  const report = buildReport({ lessons, today: '2026-12-04', staleDays: 90, feedback: { status: '건너뜀', counts: null } });
  assert.match(report, new RegExp(`\\| 레슨 수 \\| ${lessons.length} \\|`));
  const doc = fs.readFileSync(path.join(ROOT, 'docs', 'CONTENT_REVIEW.md'), 'utf8');
  for (const s of [
    START,
    END,
    '점검 절차',
    '확인 필요 항목 웹 확인',
    '레슨 수정 계획',
    'updates 등급 기록',
    'PM이 `.github/workflows/`에 추가',
    // 절차 1번: 레슨 밖 파일 범위
    '레슨 밖 파일(`content/providers.json` 요금제 표시·`content/glossary.json` 용어 풀이)의 `TODO(확인 필요)` 자리도 훑어',
    // 재생성 규칙(레슨 추가·삭제·제목 변경 포함)
    '보고서 출력에 영향을 주는 변경(레슨의 updates·TODO(확인 필요) 변경, 레슨 추가·삭제, 레슨 제목 변경, content/providers.json·content/glossary.json의 TODO 변경)을 한 PR은 같은 PR에서 content:check를 다시 돌려 보고서를 맞춘다',
  ]) {
    assert.ok(doc.includes(s), `문서에 '${s}'`);
  }
  assert.ok(doc.indexOf(START) < doc.indexOf('| 레슨 수 |'), '도구 결과가 표시 안에 들어 있어야 해요');
});

// 레슨 밖 파일(content/providers.json·content/glossary.json) — 지어낸 가짜 파일로만
function writeExtras(root, { providers, glossary }) {
  const put = (rel, text) => {
    const p = path.join(root, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, text);
  };
  if (providers !== undefined) put('content/providers.json', providers);
  if (glossary !== undefined) put('content/glossary.json', glossary);
}

test('레슨 밖 파일: TODO 자리가 요약 수와 파일별 칸에 나옴', () => {
  const root = makeFixture();
  writeExtras(root, {
    providers: JSON.stringify({ providers: [{ id: 'fake-ai', plans: [{ id: 'free', note: `한도 ${TOKEN}` }, { id: 'pro', note: `가격 ${TOKEN}` }] }] }),
    glossary: JSON.stringify({ terms: [{ term: '가짜 용어', short: `뜻 ${TOKEN}` }, { term: '다른 용어', short: '설명' }] }),
  });
  const extras = loadExtraContent(root);
  assert.deepEqual(extras.map((x) => [x.file, x.todos.length]), [['content/providers.json', 2], ['content/glossary.json', 1]]);
  execFileSync(process.execPath, [SCRIPT, '--root', root, '--today', '2026-12-04', '--no-db'], { env });
  const doc = fs.readFileSync(path.join(root, 'docs', 'CONTENT_REVIEW.md'), 'utf8');
  assert.match(doc, /\| TODO\(확인 필요\) 자리 \| 2 \(레슨 1개\) \|/, '레슨 수는 그대로');
  assert.match(doc, /\| 레슨 밖 파일의 TODO\(확인 필요\) 자리 \| 3 \(파일 2개 \/ 훑은 파일 2개\) \|/);
  assert.match(doc, /<summary><code>content\/providers.json<\/code> — 2개<\/summary>/);
  assert.match(doc, /<summary><code>content\/glossary.json<\/code> — 1개<\/summary>/);
  assert.match(doc, /`providers\[0\]\.plans\[1\]\.note` \| 가격 TODO\(확인 필요\) \|/);
  assert.match(doc, /`terms\[0\]\.short`/);
  // 파일별 칸은 레슨 목록 뒤
  assert.ok(doc.indexOf('content/lessons/1/1-1.json') < doc.indexOf('<code>content/providers.json</code>'));
});

test('레슨 밖 파일이 없으면 0이고 오류가 아니며, 출력은 예전과 같음', () => {
  const root = makeFixture();
  assert.deepEqual(loadExtraContent(root), []);
  execFileSync(process.execPath, [SCRIPT, '--root', root, '--today', '2026-12-04', '--no-db'], { env });
  const doc = fs.readFileSync(path.join(root, 'docs', 'CONTENT_REVIEW.md'), 'utf8');
  assert.ok(!doc.includes('레슨 밖 파일'));
  const lessons = loadLessons(root);
  const base = { lessons, today: '2026-12-04', staleDays: 90, feedback: { status: '건너뜀', counts: null } };
  assert.equal(buildReport({ ...base, extras: [] }), buildReport(base));
  // 파일은 있지만 자리가 0개면 요약 줄은 0, 파일별 칸은 없음
  writeExtras(root, { glossary: JSON.stringify({ terms: [{ term: '가짜', short: '설명' }] }) });
  const report = buildReport({ ...base, extras: loadExtraContent(root) });
  assert.match(report, /\| 레슨 밖 파일의 TODO\(확인 필요\) 자리 \| 0 \(파일 0개 \/ 훑은 파일 1개\) \|/);
  assert.ok(!report.includes('<code>content/glossary.json</code>'));
});

test('레슨 밖 파일의 JSON이 깨졌으면 실패 코드와 파일 이름', () => {
  const root = makeFixture();
  writeExtras(root, { providers: '{}', glossary: '{ "terms": [ 깨진' });
  assert.throws(() => loadExtraContent(root), /content\/glossary\.json/);
  let failed = null;
  try {
    execFileSync(process.execPath, [SCRIPT, '--root', root, '--today', '2026-12-04', '--no-db'], { env, stdio: 'pipe', encoding: 'utf8' });
  } catch (err) {
    failed = err;
  }
  assert.ok(failed, '실패 코드로 끝나야 해요');
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /content\/glossary\.json/);
  assert.equal(fs.existsSync(path.join(root, 'docs', 'CONTENT_REVIEW.md')), false, '깨지면 결과 파일을 쓰지 않아요');
});

// ── 월 1회 점검 운영 기준이 세 문서·초안 yml에서 같은지 ──────────────────────
// 기준: 점검은 `npm run content:check`(지금은 PM이 직접 실행, 정기 실행은 PM이 .github/workflows/에 등록),
// 정기 실행 결과물은 요약 Issue, 레슨·요금제 수정은 오케스트레이터 계획으로 실행해 PR.
const MONTHLY_RESULT = '결과는 요약 Issue';
const MONTHLY_FIX = '수정은 계획·PR';

/** 세 문서에서 월 1회 점검 기준이 어긋난 곳을 모아요(빈 배열이면 맞음). */
function monthlyDocProblems({ plan, review, handoff }) {
  const problems = [];
  // PROJECT_PLAN: 월 1회 점검의 결과·진행 단계를 말하는 줄(13행 같은 '점검 대상' 언급은 빼요)
  const planLines = plan.split('\n').filter((l) => l.includes('월 1회') && /PR|Issue|이슈|진행 단계 7/.test(l));
  if (planLines.length === 0) problems.push('PROJECT_PLAN: 월 1회 점검 줄이 없어요');
  for (const l of planLines) {
    if (!l.includes(MONTHLY_RESULT)) problems.push(`PROJECT_PLAN: '${MONTHLY_RESULT}'가 없어요 — ${l}`);
    if (!l.includes(MONTHLY_FIX)) problems.push(`PROJECT_PLAN: '${MONTHLY_FIX}'가 없어요 — ${l}`);
    if (!l.includes('진행 단계 7')) problems.push(`PROJECT_PLAN: '진행 단계 7'이 없어요 — ${l}`);
    if (!l.includes('(CONTENT_REVIEW.md)')) problems.push(`PROJECT_PLAN: docs/CONTENT_REVIEW.md 링크가 없어요 — ${l}`);
    if (/PR을 올린다/.test(l) && !/Issue/.test(l)) problems.push(`PROJECT_PLAN: Issue 없이 'PR을 올린다'만 있어요 — ${l}`);
  }
  // CONTENT_REVIEW: '정기 실행 메모' 절
  const s = review.indexOf('## 정기 실행 메모');
  const e = review.indexOf('\n## ', s + 1);
  const memo = s >= 0 ? review.slice(s, e > s ? e : undefined) : '';
  if (!memo) problems.push("CONTENT_REVIEW: '정기 실행 메모' 절이 없어요");
  for (const bad of ['결과로 이슈·PR', '이슈·PR 만들기', '결과로 PR', '결과 PR·이슈']) {
    if (memo.includes(bad)) problems.push(`CONTENT_REVIEW: 혼합 문구 '${bad}'가 남아 있어요`);
  }
  for (const need of [
    MONTHLY_RESULT,
    MONTHLY_FIX,
    '보고서가 바뀐 때에만',
    '같은 달 열린 같은 제목 Issue가 있으면 새로 만들지 않아요',
    '[`docs/content-check-monthly.example.yml`](content-check-monthly.example.yml)',
  ]) {
    if (!memo.includes(need)) problems.push(`CONTENT_REVIEW 정기 실행 메모: '${need}'가 없어요`);
  }
  // PM_HANDOFF: '다음 할 일'의 월 1회 내용 점검 줄
  const handoffLines = handoff.split('\n').filter((l) => l.startsWith('- **월 1회 내용 점검'));
  if (handoffLines.length !== 1) problems.push(`PM_HANDOFF: '월 1회 내용 점검' 줄이 하나가 아니에요(${handoffLines.length})`);
  for (const l of handoffLines) {
    if (!l.includes(MONTHLY_RESULT)) problems.push(`PM_HANDOFF: '${MONTHLY_RESULT}'가 없어요`);
    if (!l.includes(MONTHLY_FIX)) problems.push(`PM_HANDOFF: '${MONTHLY_FIX}'가 없어요`);
    if (/결과 PR·이슈|이슈·PR/.test(l)) problems.push('PM_HANDOFF: 혼합 문구(결과 PR·이슈)가 남아 있어요');
  }
  return problems;
}

const readDoc = (name) => fs.readFileSync(path.join(ROOT, 'docs', name), 'utf8');

test('월 1회 점검 기준: 세 문서 모두 결과는 요약 Issue, 수정은 계획·PR', () => {
  const docs = { plan: readDoc('PROJECT_PLAN.md'), review: readDoc('CONTENT_REVIEW.md'), handoff: readDoc('PM_HANDOFF.md') };
  assert.deepEqual(monthlyDocProblems(docs), []);
  // 옛 문장·혼합 문구로 되돌리면 잡아야 해요
  const OLD_PLAN = 'AI 서비스 기능이 자주 바뀌므로 월 1회 오케스트레이터가 레슨 내용이 아직 맞는지 점검하고 PR을 올린다(진행 단계 7).';
  const planLine = docs.plan.split('\n').find((l) => l.includes('월 1회') && l.includes('진행 단계 7'));
  assert.notEqual(monthlyDocProblems({ ...docs, plan: docs.plan.replace(planLine, OLD_PLAN) }).length, 0, '옛 PROJECT_PLAN 문장');
  const reviewMixed = docs.review.replace(MONTHLY_RESULT, '결과로 이슈·PR 만들기');
  assert.notEqual(monthlyDocProblems({ ...docs, review: reviewMixed }).length, 0, 'CONTENT_REVIEW 혼합 문구');
  const handoffLine = docs.handoff.split('\n').find((l) => l.startsWith('- **월 1회 내용 점검'));
  const handoffOld = docs.handoff.replace(handoffLine, '- **월 1회 내용 점검(PM 몫)**: 정기 실행 워크플로(예: 매달 1일 실행 → 결과 PR·이슈)');
  assert.notEqual(monthlyDocProblems({ ...docs, handoff: handoffOld }).length, 0, '옛 PM_HANDOFF 문구');
});

const YML_CHECK_RUN = 'run: npm run content:check -- --no-db';
const YML_ISSUE_RUN = 'node scripts/content-check-issue.mjs --body-file';

/** yml의 실행 줄만(trim 뒤 '#'로 시작하는 주석 줄은 버려요). */
function ymlExecText(yml) {
  return yml
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => !l.startsWith('#'))
    .join('\n');
}

/** 실행 줄에서 content:check와 판단 스크립트 호출이 각각 정확히 한 번이고 content:check가 먼저인지 봐요. 어긋난 곳을 모아요. */
function ymlOrderProblems(yml) {
  const exec = ymlExecText(yml);
  const problems = [];
  const check = exec.indexOf(YML_CHECK_RUN);
  const issue = exec.indexOf(YML_ISSUE_RUN);
  if (check < 0) problems.push('실행 줄에 content:check 실행이 없어요');
  else if (exec.indexOf(YML_CHECK_RUN, check + 1) >= 0) problems.push('content:check 실행이 두 번 이상이에요');
  if (issue < 0) problems.push('실행 줄에 판단 스크립트 호출이 없어요');
  else if (exec.indexOf(YML_ISSUE_RUN, issue + 1) >= 0) problems.push('판단 스크립트 호출이 두 번 이상이에요');
  if (check >= 0 && issue >= 0 && check > issue) problems.push('판단 스크립트가 content:check보다 먼저예요');
  return problems;
}

// 옛 테스트가 보던 '변경 때만·중복 검사가 생성보다 먼저·같은 달 제목·목록 조회에 --state open'은
// tests/content-check-issue.test.mjs가 실제 실행 결과(list 인자 전체 deepEqual 포함)로 확인해요.
test('월 1회 점검 초안 yml: cron·--no-db·권한·판단 스크립트 한 단계·옛 패턴 없음', () => {
  const yml = readDoc('content-check-monthly.example.yml');
  for (const s of [
    "- cron: '0 0 1 * *'", // 매달 1일 00:00 UTC = 한국 시간 오전 9시
    'npm run content:check -- --no-db',
    'issues: write',
    'contents: read',
    'group: content-check-monthly',
    'GH_TOKEN: ${{ github.token }}',
    'node scripts/content-check-issue.mjs --body-file',
  ]) {
    assert.ok(yml.includes(s), `초안에 '${s}'`);
  }
  assert.deepEqual(ymlOrderProblems(yml), []);
  for (const old of ['(요약 표를 찾지 못했어요)', 'grep -Fxq', 'git diff --quiet', 'gh issue create', 'gh issue list']) {
    assert.ok(!yml.includes(old), `옛 패턴 '${old}'이 되살아났어요`);
  }
});

test('월 1회 점검 초안 yml: 순서 검사 헬퍼는 역순·주석만 있는 가짜 입력을 실패시켜요', () => {
  const yml = readDoc('content-check-monthly.example.yml');
  const checkStep = '      - name: 내용 점검(DB 없이)\n        run: npm run content:check -- --no-db\n';
  const issueStart = yml.indexOf('      - name: 점검 결과로 이슈 열기');
  assert.ok(yml.includes(checkStep) && issueStart > 0);
  const issueStep = yml.slice(issueStart);
  // 단계 순서를 뒤집은 것
  const reversedYml = yml.slice(0, yml.indexOf(checkStep)) + issueStep.replace(/\n?$/, '\n') + checkStep;
  assert.ok(ymlOrderProblems(reversedYml).some((p) => p.includes('먼저')), '역순은 실패');
  // 실행 줄을 주석으로 바꾼 것(판단 스크립트 / content:check 각각)
  const issueCommented = yml.replace('        run: node scripts/content-check-issue.mjs', '        # run: node scripts/content-check-issue.mjs');
  assert.notEqual(issueCommented, yml);
  assert.ok(ymlOrderProblems(issueCommented).some((p) => p.includes('판단 스크립트 호출이 없어요')), '주석만 있으면 실패');
  const checkCommented = yml.replace(checkStep, checkStep.replace('        run:', '        # run:'));
  assert.ok(ymlOrderProblems(checkCommented).some((p) => p.includes('content:check 실행이 없어요')));
  // 같은 호출이 두 번
  assert.ok(ymlOrderProblems(yml + checkStep).some((p) => p.includes('두 번')));
  // 빈 입력·공백만
  assert.notEqual(ymlOrderProblems('').length, 0);
  assert.notEqual(ymlOrderProblems('   \n  ').length, 0);
});

// ── docs/CONTENT_REVIEW.md 보고서가 지금 파일과 같은지 ──────────────────────
// 문서 머리말의 날짜·요약의 기준 일수로 실제 저장소 보고서를 다시 만들어, 표시 사이와 줄 단위로 비교해요.
// DB에 따라 달라지는 것(요약 '피드백 수' 행, 레슨별 현황 마지막 '피드백' 칸)만 빼요.

/** 문서에서 표시 사이 보고서를 꺼내요. */
function docReport(doc) {
  const found = findMarkers(doc);
  assert.ok(found, 'docs/CONTENT_REVIEW.md에 content-check 표시가 있어야 해요');
  return doc.slice(found.s + START.length, found.e).trim();
}

/** 보고서 머리말의 생성 날짜와 요약의 기준 일수. 못 읽으면 null. */
function reportParams(report) {
  const today = /^_생성: (\d{4}-\d{2}-\d{2}) /m.exec(report)?.[1] ?? null;
  const days = /\| 오래된 updates\(없음 또는 (\d+)일 넘음\) \|/.exec(report)?.[1];
  return { today, staleDays: days === undefined ? null : Number(days) };
}

/** 줄마다 구역(요약·현황·목록)을 붙이고, DB에 따라 달라지는 부분을 빼요. */
function normalizeReport(report) {
  let section = '머리말';
  const out = [];
  for (const line of report.split('\n')) {
    if (line === '### 요약') section = '요약';
    else if (line === '### 레슨별 현황') section = '현황';
    else if (line.startsWith('### ') && line.endsWith(' 목록')) section = '목록';
    if (section === '요약' && line.startsWith('| 피드백 수 |')) continue;
    let text = line;
    if (section === '현황' && /^\| [^-]/.test(line) && !line.startsWith('| 레슨 |')) {
      text = line.replace(/ [^|]*\|$/, ' (피드백 뺌) |'); // 마지막 칸(피드백)에는 '|'가 없어요
    }
    out.push({ section, text });
  }
  return out;
}

const firstCell = (line) => /^\| ((?:[^|\\]|\\.)*?) \|/.exec(line)?.[1] ?? '(칸 없음)';

/** 문서 보고서와 만든 보고서를 비교해 처음 다른 줄을 설명하는 메시지(같으면 null). */
function compareReport(docText, builtText, { today, staleDays }) {
  const a = normalizeReport(docText);
  const b = normalizeReport(builtText);
  const n = Math.max(a.length, b.length);
  let i = 0;
  while (i < n && a[i]?.text === b[i]?.text) i++;
  if (i === n) return null;
  const lines = a[i] ? a : b;
  const at = lines[i];
  let where;
  if (at.section === '요약') where = `요약 '${firstCell(at.text)}' 행`;
  else if (at.section === '현황') where = `레슨별 현황 레슨 ${firstCell(at.text)} 행`;
  else if (at.section === '목록') {
    // 개별 TODO 행에는 레슨 id·파일명이 없어요 — 위로 거슬러 가장 가까운 <details><summary> 줄에서 꺼내요.
    let j = i;
    while (j >= 0 && !lines[j].text.startsWith('<details><summary>')) j--;
    if (j < 0) where = 'TODO 목록(첫 <details> 앞)';
    else {
      const s = lines[j].text;
      const file = /^<details><summary><code>([^<]+)<\/code>/.exec(s)?.[1];
      const lesson = /^<details><summary>(\S+) /.exec(s)?.[1];
      where = file ? `TODO 목록 레슨 밖 파일 ${file}` : `TODO 목록 레슨 ${lesson}`;
    }
  } else where = '머리말';
  const stale = staleDays === DEFAULT_STALE_DAYS ? '' : ` --stale-days ${staleDays}`;
  const cmd = `npm run content:check -- --no-db --today ${today}${stale}`;
  return [
    `docs/CONTENT_REVIEW.md 보고서가 지금 파일과 달라요 — ${where} (${i + 1}번째 줄)`,
    `  문서: ${a[i]?.text ?? '(줄 없음)'}`,
    `  만든: ${b[i]?.text ?? '(줄 없음)'}`,
    `\`${cmd}\`로 다시 만드세요.`,
  ].join('\n');
}

const REVIEW_DOC = path.join(ROOT, 'docs', 'CONTENT_REVIEW.md');

function buildRealReport(params) {
  return buildReport({
    lessons: loadLessons(ROOT),
    extras: loadExtraContent(ROOT),
    today: params.today,
    staleDays: params.staleDays,
    feedback: { status: '건너뜀(--no-db)', counts: null },
  });
}

function readDocParams() {
  const report = docReport(fs.readFileSync(REVIEW_DOC, 'utf8'));
  const params = reportParams(report);
  assert.ok(params.today, '보고서 머리말에서 `_생성: YYYY-MM-DD`를 읽지 못했어요');
  assert.ok(Number.isInteger(params.staleDays), "요약에서 '오래된 updates(없음 또는 N일 넘음)'를 읽지 못했어요");
  return { report, params };
}

// ── 표시 검사(findMarkers)·덮어쓰기 거부·없는 날짜 ──────────────────────────
const START_NAME_ONLY = '<!--content-check:start-->';
const END_NAME_ONLY = '<!--content-check:end-->';
const PAIR = `${START}\n옛 결과\n${END}`;
const BROKEN_DOCS = {
  'START만': `앞\n${START}\n옛\n`,
  'END만': `앞\n${END}\n뒤\n`,
  'END가 START보다 앞': `${END}\n옛\n${START}\n`,
  'START 2개+END 1개': `${START}\n옛\n${START}\n새\n${END}\n`,
  'START 1개+END 2개': `${START}\n옛\n${END}\n${END}\n`,
  '온전한 쌍 2개': `${PAIR}\n\n${PAIR}\n`,
  'START 정상+공백 없는 END': `${START}\n옛\n${END_NAME_ONLY}\n`,
  '양쪽 다 공백 없는 변형': `${START_NAME_ONLY}\n옛\n${END_NAME_ONLY}\n`,
  '정상 쌍+공백 없는 START': `${PAIR}\n${START_NAME_ONLY}\n`,
  '정상 쌍+공백 없는 END': `${PAIR}\n${END_NAME_ONLY}\n`,
  '정상 쌍+본문에 이름만': `${PAIR}\n본문에 content-check:start 라고만 적음\n`,
};

test('findMarkers: 표시 없음은 null', () => {
  assert.equal(findMarkers(''), null);
  assert.equal(findMarkers('# 제목만\n본문\n'), null);
  assert.equal(findMarkers('content check end'), null);
});

test('findMarkers: 정상 한 쌍과 CRLF 쌍은 위치를 돌려줌', () => {
  const doc = `앞\n${PAIR}\n뒤`;
  assert.deepEqual(findMarkers(doc), { s: doc.indexOf(START), e: doc.indexOf(END) });
  const crlf = `앞\r\n${START}\r\n옛\r\n${END}\r\n뒤\r\n`;
  assert.deepEqual(findMarkers(crlf), { s: crlf.indexOf(START), e: crlf.indexOf(END) });
});

test('findMarkers: 망가진 표시는 모두 throw', () => {
  for (const [name, doc] of Object.entries(BROKEN_DOCS)) {
    assert.throws(() => findMarkers(doc), /표시가 망가졌어요/, name);
  }
});

test('mergeIntoDoc: 망가진 표시 문서는 모두 throw', () => {
  for (const [name, doc] of Object.entries(BROKEN_DOCS)) {
    assert.throws(() => mergeIntoDoc(doc, '새 보고서'), /표시가 망가졌어요/, name);
  }
});

test('mergeIntoDoc: 보고서 글에 표시가 들어 있으면 throw', () => {
  for (const bad of [START, END, 'content-check:start', 'content-check:end']) {
    assert.throws(() => mergeIntoDoc(`앞\n${PAIR}\n뒤`, `새 ${bad} 글`), /보고서 안에 content-check 표시가 들어 있어요/, bad);
  }
});

test('mergeIntoDoc: 정상 한 쌍은 앞뒤 글이 그대로 남고 옛 결과가 사라짐', () => {
  const out = mergeIntoDoc(`앞 글\r\n${PAIR}\r\n뒤 글\n`, '새 보고서');
  assert.equal(out, `앞 글\r\n${START}\n새 보고서\n${END}\r\n뒤 글\n`);
  assert.ok(!out.includes('옛 결과'));
  const plain = mergeIntoDoc('# 제목만', '새');
  assert.equal(plain, `# 제목만\n\n## 점검 결과\n\n${START}\n새\n${END}\n`);
  assert.ok(mergeIntoDoc(null, '새').includes(`${START}\n새\n${END}`));
  assert.ok(mergeIntoDoc(undefined, '새').includes(`${START}\n새\n${END}`));
  assert.equal(mergeIntoDoc('', '새'), `\n\n## 점검 결과\n\n${START}\n새\n${END}\n`);
});

/** cwd를 주지 않으면 지금 작업 폴더에서 실행해요. */
function runCli(args, { cwd } = {}) {
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, ...args], { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { status: 0, stdout, stderr: '' };
  } catch (err) {
    return { status: err.status, stdout: String(err.stdout ?? ''), stderr: String(err.stderr ?? '') };
  }
}

test('CLI: 망가진 표시 문서는 실패하고 파일을 건드리지 않음', () => {
  const cases = {
    'END만 지움': `# 문서\n${START}\n옛\n`,
    'START만 지움': `# 문서\n옛\n${END}\n`,
    '역순': `${END}\n옛\n${START}\n`,
    '쌍 2개': `${PAIR}\n\n${PAIR}\n`,
    '정상 쌍+공백 없는 END': `${PAIR}\n${END_NAME_ONLY}\n`,
  };
  for (const [name, content] of Object.entries(cases)) {
    const root = makeFixture();
    const out = path.join(root, 'review.md');
    fs.writeFileSync(out, content);
    for (let round = 0; round < 2; round++) {
      const r = runCli(['--root', root, '--out', out, '--today', '2026-12-04', '--no-db']);
      assert.equal(r.status, 1, `${name} ${round}`);
      assert.match(r.stderr, /표시가 망가졌어요/, name);
      assert.equal(fs.readFileSync(out, 'utf8'), content, name);
    }
  }
});

test('CLI: 보고서에 표시가 들어가면 실패하고 하위 폴더도 만들지 않음', () => {
  const root = makeFixture();
  fs.writeFileSync(
    path.join(root, 'content', 'lessons', '1', '1-1.json'),
    JSON.stringify({ id: '1-1', title: `가짜 ${START} 제목` }),
  );
  const sub = path.join(root, 'newdir', 'deeper');
  const out = path.join(sub, 'review.md');
  const r = runCli(['--root', root, '--out', out, '--today', '2026-12-04', '--no-db']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /보고서 안에 content-check 표시가 들어 있어요/);
  assert.equal(fs.existsSync(sub), false);
  assert.equal(fs.existsSync(path.join(root, 'newdir')), false);
  assert.equal(fs.existsSync(out), false);
});

test('updatesStatus: 달력에 없는 날짜는 무시', () => {
  const st = (dates) => updatesStatus({ updates: dates.map((date) => ({ date })) }, '2026-12-04', 90);
  assert.deepEqual(st(['2026-99-99', '2026-02-31']), { last: null, days: null, stale: true });
  assert.equal(st(['2026-99-99', '2026-06-01']).last, '2026-06-01');
  assert.equal(st(['2028-02-29']).last, '2028-02-29');
  assert.equal(st(['2027-02-29']).last, null);
});

test('CLI: 달력에 없는 --today는 실패하고 파일이 안 생김', () => {
  for (const bad of ['2026-13-45', '2026-02-31']) {
    const root = makeFixture();
    const out = path.join(root, 'review.md');
    const r = runCli(['--root', root, '--out', out, '--today', bad, '--no-db']);
    assert.notEqual(r.status, 0, bad);
    assert.equal(fs.existsSync(out), false, bad);
  }
});

test('docReport: 쌍이 2개이거나 표시가 없으면 throw', () => {
  const pair = `${START}\nx\n${END}`;
  assert.throws(() => docReport(`${pair}\n\n${pair}\n`), /표시가 망가졌어요/);
  assert.throws(() => docReport('# 표시 없음\n'), /표시가 있어야 해요/);
  assert.equal(docReport(`앞\n${pair}\n뒤`), 'x');
});

test('docs/CONTENT_REVIEW.md 보고서(요약·레슨별 현황·TODO 목록)가 지금 파일로 다시 만든 것과 같음', () => {
  const { report, params } = readDocParams();
  const msg = compareReport(report, buildRealReport(params), params);
  assert.equal(msg, null, msg ?? '');
});

// 메시지 형식은 고정 테스트 데이터(가짜 레슨·가짜 레슨 밖 파일)로 확인해요 — 실제 레슨을 지우거나
// TODO를 모두 해결해도 이 테스트는 그대로 통과해야 해요.
function fixtureReports() {
  const root = makeFixture();
  writeExtras(root, {
    providers: JSON.stringify({ providers: [{ id: 'fake-ai', plans: [{ id: 'free', note: `한도 ${TOKEN}` }] }] }),
    glossary: JSON.stringify({ terms: [{ term: '가짜 용어', short: `뜻 ${TOKEN}` }] }),
  });
  const params = { today: '2026-12-04', staleDays: DEFAULT_STALE_DAYS };
  const base = { lessons: loadLessons(root), extras: loadExtraContent(root), ...params };
  const skipped = buildReport({ ...base, feedback: { status: '건너뜀(--no-db)', counts: null } });
  const fromDb = buildReport({
    ...base,
    feedback: { status: 'DB에서 읽음(가짜)', counts: new Map([['1-1', { total: 3, byKind: { bug: 3 } }]]) },
  });
  const emptyDb = buildReport({ ...base, feedback: { status: 'DB에서 읽음(빈 결과)', counts: new Map() } });
  return { params, skipped, fromDb, emptyDb };
}

test('보고서 비교 메시지: 요약 항목명·레슨 id·가장 가까운 <details> 요약의 레슨/파일과 재생성 명령', () => {
  const { params, skipped: built, fromDb, emptyDb } = fixtureReports();
  const cmd = `npm run content:check -- --no-db --today ${params.today}`;
  const edit = (report, pred, fn, offset = 0) => {
    const lines = report.split('\n');
    const k = lines.findIndex(pred);
    assert.ok(k >= 0, '바꿀 줄을 찾아야 해요');
    lines[k + offset] = fn(lines[k + offset]);
    return lines.join('\n');
  };
  assert.equal(compareReport(built, built, params), null);
  // 피드백 수·피드백 칸만 다르면 같다고 봐요(DB로 만든 보고서끼리·건너뜀 보고서와 어느 쪽으로 비교해도)
  for (const [a, b] of [[fromDb, built], [built, fromDb], [emptyDb, built], [fromDb, emptyDb]]) {
    assert.notEqual(a, b);
    assert.equal(compareReport(a, b, params), null);
  }
  // ① 요약 행 → 항목명
  let m = compareReport(edit(built, (l) => l.startsWith('| 레슨 수 |'), () => '| 레슨 수 | 999 |'), built, params);
  assert.match(m, /요약 '레슨 수' 행/);
  assert.ok(m.includes('문서: | 레슨 수 | 999 |') && m.includes(cmd), m);
  // ② 레슨별 현황 칸 → 레슨 id
  m = compareReport(edit(built, (l) => l.startsWith('| 1-10 |'), (l) => l.replace(/\| \d{4}-\d{2}-\d{2} \|/, '| 2000-01-01 |')), built, params);
  assert.match(m, /레슨별 현황 레슨 1-10 행/);
  assert.ok(m.includes(cmd), m);
  // ③ 레슨 TODO 행 → 위의 가장 가까운 <details> 요약의 레슨 id (요약 줄·빈 줄·표 머리·구분 다음이 첫 TODO 행)
  const isLessonSummary = (l) => l.startsWith('<details><summary>1-1 ');
  m = compareReport(edit(built, isLessonSummary, (l) => l.replace(TOKEN, `${TOKEN} 바뀜`), 4), built, params);
  assert.ok(m.includes('TODO 목록 레슨 1-1') && m.includes(cmd), m);
  // 두 번째 TODO 행이 달라도 같은 레슨 id
  m = compareReport(edit(built, isLessonSummary, (l) => l.replace(TOKEN, `${TOKEN} 바뀜`), 5), built, params);
  assert.ok(m.includes('TODO 목록 레슨 1-1') && m.includes(cmd), m);
  // ③ 레슨 밖 파일 TODO 행 → 파일 이름 (providers·glossary 각각)
  for (const file of ['content/providers.json', 'content/glossary.json']) {
    const isSummary = (l) => l.startsWith(`<details><summary><code>${file}</code>`);
    m = compareReport(edit(built, isSummary, (l) => l.replace(TOKEN, `${TOKEN} 바뀜`), 4), built, params);
    assert.ok(m.includes(`TODO 목록 레슨 밖 파일 ${file}`) && m.includes(cmd), m);
    // summary 줄 자신이 다르면 그 줄에서 바로 꺼내요
    m = compareReport(edit(built, isSummary, (l) => l.replace(/ — \d+개/, ' — 0개')), built, params);
    assert.ok(m.includes(`TODO 목록 레슨 밖 파일 ${file}`), m);
  }
  // 기준 일수가 90이 아니면 --stale-days도 안내
  m = compareReport(edit(built, (l) => l.startsWith('| 레슨 수 |'), () => '| 레슨 수 | 0 |'), built, { ...params, staleDays: 30 });
  assert.ok(m.includes(`${cmd} --stale-days 30\``), m);
});

test('레슨이 하나도 없으면 실패하고 결과 파일을 만들지 않음', () => {
  const noDir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-empty-'));
  const emptyMod = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-emptymod-'));
  fs.mkdirSync(path.join(emptyMod, 'content', 'lessons', '1'), { recursive: true });
  for (const root of [noDir, emptyMod]) {
    let err;
    try {
      execFileSync(process.execPath, [SCRIPT, '--root', root, '--today', '2026-12-04', '--no-db'], { env, stdio: 'pipe', encoding: 'utf8' });
    } catch (e) {
      err = e;
    }
    assert.ok(err, '실패해야 해요');
    assert.notEqual(err.status, 0);
    assert.ok(String(err.stderr).includes('레슨을 하나도 찾지 못했어요'), err.stderr);
    assert.equal(fs.existsSync(path.join(root, 'docs', 'CONTENT_REVIEW.md')), false);
  }
  assert.deepEqual(loadLessons(noDir), []); // loadLessons 자체는 그대로 빈 배열
});

// ── 실패 기준 문구와 실제 문서 ───────────────────────────────
const BROKEN_MARKERS = '보고서 표시가 망가짐(한쪽 없음·중복·순서 뒤바뀜)';

/** 세 문서에 실패 기준 문구가 있는지 봐요. 빠진 곳을 모아요. */
function brokenMarkerProblems({ review, handoff, yml }) {
  const problems = [];
  const s = review.indexOf('## 정기 실행 메모');
  const e = review.indexOf('\n## ', s + 1);
  const memo = s >= 0 ? review.slice(s, e > s ? e : undefined) : '';
  if (!memo.includes(BROKEN_MARKERS)) problems.push('CONTENT_REVIEW 정기 실행 메모');
  const line = handoff.split('\n').find((l) => l.startsWith('- **월 1회 내용 점검')) ?? '';
  if (!line.includes(BROKEN_MARKERS)) problems.push('PM_HANDOFF 월 1회 내용 점검 줄');
  if (!yml.includes(BROKEN_MARKERS)) problems.push('content-check-monthly.example.yml');
  return problems;
}

test('월 1회 점검 실패 기준: 세 문서가 같은 문구를 가져요', () => {
  const docs = { review: readDoc('CONTENT_REVIEW.md'), handoff: readDoc('PM_HANDOFF.md'), yml: readDoc('content-check-monthly.example.yml') };
  assert.deepEqual(brokenMarkerProblems(docs), []);
  for (const key of Object.keys(docs)) {
    const fake = { ...docs, [key]: docs[key].replaceAll(BROKEN_MARKERS, '') };
    assert.equal(brokenMarkerProblems(fake).length, 1, `${key}에서 문구를 빼면 실패`);
  }
});

test('실제 docs/CONTENT_REVIEW.md: 표시 한 쌍·요약 추출·출력 기준 문구', () => {
  const review = readDoc('CONTENT_REVIEW.md');
  assert.notEqual(findMarkers(review), null);
  assert.doesNotThrow(() => extractSummary(review));
  assert.ok(!review.includes('179~193행'));
  assert.ok(review.includes('`buildReport()` 출력 기준'));
});

// ── 옵션 값 검사 ─────────────────────────────────────────────
// run()은 --out·--root를 process.cwd() 기준으로 풀어요. 그래서 run()을 직접 부르는 테스트는 모두 withTempCwd 안에서 돌려요.
const CWD_AT_START = process.cwd();
after(() => assert.equal(process.cwd(), CWD_AT_START, '테스트가 끝나면 cwd가 처음과 같아야 해요'));

/** 새 임시 폴더를 cwd로 fn을 실행하고, 성공·실패와 상관없이 원래 cwd로 돌아온 뒤 그 폴더를 지워요. */
async function withTempCwd(fn) {
  const before = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-cwd-'));
  try {
    process.chdir(dir);
    return await fn(dir);
  } finally {
    process.chdir(before);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** 폴더 안의 모든 파일·폴더 상대 경로(재귀, 정렬). */
function listFiles(dir) {
  return fs.readdirSync(dir, { recursive: true }).map(String).sort();
}

/** DATABASE_URL을 읽은 횟수를 세는 env. 빈 글자를 돌려줘서 실제 연결은 하지 않아요. */
function countingEnv() {
  const counter = { reads: 0 };
  const fakeEnv = {
    get DATABASE_URL() {
      counter.reads++;
      return '';
    },
  };
  return { fakeEnv, counter };
}

test('withTempCwd: fn이 throw해도 cwd를 복원하고 임시 폴더를 지움', async () => {
  const before = process.cwd();
  let dir;
  const failures = [
    (d) => {
      dir = d;
      assert.notEqual(process.cwd(), before);
      throw new Error('가짜 동기 실패');
    },
    async (d) => {
      dir = d;
      await null;
      throw new Error('가짜 비동기 실패');
    },
  ];
  for (const fail of failures) {
    await assert.rejects(withTempCwd(fail), /가짜 (동기|비동기) 실패/);
    assert.equal(process.cwd(), before);
    assert.equal(fs.existsSync(dir), false);
  }
  assert.equal(await withTempCwd(() => '값'), '값');
  assert.equal(process.cwd(), before);
});

test('requireOptionValue: 나쁜 값은 throw, 통과한 값은 그대로 반환', () => {
  for (const bad of [undefined, null, 7, '', '   ', '\t\n', '-', '--', '--no-db']) {
    assert.throws(() => requireOptionValue('--out', bad), /^Error: --out 뒤에 값이 필요해요.*\.\//, String(bad));
  }
  // 받은 값은 메시지에 넣지 않아요
  assert.throws(() => requireOptionValue('--out', '--fake-value'), (err) => !err.message.includes('fake-value'));
  for (const good of ['a', './-a', ' a', 'a ', 'a-b']) assert.equal(requireOptionValue('--out', good), good);
});

test('옵션 값 24경우: 값 필요 오류로 reject되고 DB도 파일도 건드리지 않음', async () => {
  const root = makeFixture();
  const rootBefore = listFiles(root);
  const normal = { '--root': root, '--out': 'result.md', '--today': '2026-12-04', '--stale-days': '90' };
  const badValues = [[], [''], ['   '], ['--no-db'], ['--unknown'], ['-x']]; // []는 값 없이 끝남
  let count = 0;
  for (const name of Object.keys(normal)) {
    const others = Object.entries(normal).filter(([k]) => k !== name).flat();
    for (const bad of badValues) {
      const label = `${name} ${JSON.stringify(bad)}`;
      await withTempCwd(async (cwd) => {
        const { fakeEnv, counter } = countingEnv();
        const before = listFiles(cwd);
        await assert.rejects(
          run([...others, name, ...bad], fakeEnv),
          (err) => {
            assert.ok(err.message.includes(`${name} 뒤에 값이 필요해요`), `${label}: ${err.message}`);
            return true;
          },
          label,
        );
        assert.equal(counter.reads, 0, label);
        assert.deepEqual(listFiles(cwd), before, label);
        if (name !== '--out') assert.equal(fs.existsSync(path.join(cwd, 'result.md')), false, label);
      });
      assert.deepEqual(listFiles(root), rootBefore, label);
      count++;
    }
  }
  assert.equal(count, 24);
});

test('CLI: 값 자리에 다음 옵션이 오면 어느 순서든 실패하고 파일이 안 생김', () => {
  const root = makeFixture();
  const rootBefore = listFiles(root);
  for (const args of [
    ['--out', '--no-db'],
    ['--no-db', '--out'],
    ['--out', '--today', '2026-12-04'],
    ['--today', '--out', 'result.md'],
  ]) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-cwd-'));
    const before = listFiles(cwd);
    const r = runCli(['--root', root, ...args], { cwd });
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, /값이 필요해요/, args.join(' '));
    assert.deepEqual(listFiles(cwd), before, args.join(' '));
    assert.deepEqual(listFiles(root), rootBefore, args.join(' '));
  }
});

test('CLI: --stale-days 빈 값이면 이미 있는 문서가 바이트까지 그대로', () => {
  const root = makeFixture();
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'content-check-cwd-'));
  const out = path.join(cwd, 'review.md');
  const content = Buffer.from(`# 문서\r\n${PAIR}\r\n꼬리 글 \n\n`);
  fs.writeFileSync(out, content);
  const r = runCli(['--root', root, '--out', out, '--today', '2026-12-04', '--no-db', '--stale-days', ''], { cwd });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--stale-days 뒤에 값이 필요해요/);
  assert.ok(fs.readFileSync(out).equals(content));
  assert.deepEqual(listFiles(cwd), ['review.md']);
});

test('--stale-days: 숫자만으로 된 안전한 정수만 받음', async () => {
  const root = makeFixture();
  const argsFor = (value) => ['--root', root, '--out', 'result.md', '--today', '2026-12-04', '--stale-days', value];
  const integerError = /--stale-days는 0 이상 정수여야 해요/;
  // 경계값은 16자리라 숫자로 적으면 개인정보 검사가 카드번호로 봐요. 그래서 상수에서 만들어요.
  const maxSafe = String(Number.MAX_SAFE_INTEGER);
  const overMaxSafe = String(Number.MAX_SAFE_INTEGER + 1);
  for (const [bad, message] of [
    ...['1.5', '1e2', '0x10', '+5', ' 90 ', 'abc', '99999999999999999999', overMaxSafe].map((v) => [v, integerError]),
    ['-1', /--stale-days 뒤에 값이 필요해요/],
  ]) {
    await withTempCwd(async (cwd) => {
      const { fakeEnv, counter } = countingEnv();
      const before = listFiles(cwd);
      await assert.rejects(run(argsFor(bad), fakeEnv), message, bad);
      assert.equal(counter.reads, 0, bad);
      assert.deepEqual(listFiles(cwd), before, bad);
    });
  }
  for (const [value, days] of [
    ['0', '0'],
    ['400', '400'],
    ['00000000000000000090', '90'],
    ['007', '7'],
    [maxSafe, maxSafe],
  ]) {
    await withTempCwd(async (cwd) => {
      const before = listFiles(cwd);
      await run(argsFor(value), countingEnv().fakeEnv);
      assert.deepEqual(listFiles(cwd), [...before, 'result.md'], value);
      assert.ok(fs.readFileSync('result.md', 'utf8').includes(`(없음 또는 ${days}일 넘음)`), value);
    });
  }
});

test('정상 옵션: --no-db는 맨 앞·맨 뒤 모두 DB를 읽지 않고, 없으면 읽음', async () => {
  const root = makeFixture();
  const base = ['--root', root, '--out', 'result.md', '--today', '2026-12-04', '--stale-days', '90'];
  for (const [args, usesDb] of [
    [['--no-db', ...base], false],
    [[...base, '--no-db'], false],
    [base, true],
  ]) {
    await withTempCwd(async (cwd) => {
      const { fakeEnv, counter } = countingEnv();
      const before = listFiles(cwd);
      const r = await run(args, fakeEnv);
      if (usesDb) assert.ok(counter.reads >= 1, '대조: 읽은 횟수가 실제로 세어져야 해요');
      else assert.equal(counter.reads, 0);
      assert.equal(r.feedbackStatus, usesDb ? '건너뜀(DATABASE_URL 없음)' : '건너뜀(--no-db)');
      assert.deepEqual(listFiles(cwd), [...before, 'result.md']);
    });
  }
});

test('정상 옵션: 공백이 든 경로와 ./-이름.md는 적은 그대로 파일이 생김', async () => {
  const root = makeFixture();
  for (const [value, file] of [
    ['가짜 점검 결과.md', '가짜 점검 결과.md'],
    ['./-이름.md', '-이름.md'],
    [' 앞 공백.md', ' 앞 공백.md'],
  ]) {
    await withTempCwd(async (cwd) => {
      const before = listFiles(cwd);
      await run(['--root', root, '--out', value, '--today', '2026-12-04', '--no-db'], countingEnv().fakeEnv);
      assert.deepEqual(listFiles(cwd), [...before, file], value);
    });
  }
});

test('정상 옵션: 같은 옵션을 두 번 주면 마지막 값', async () => {
  const root = makeFixture();
  await withTempCwd(async (cwd) => {
    const before = listFiles(cwd);
    const { report } = await run(
      ['--root', root, '--out', 'first.md', '--out', 'last.md', '--today', '2026-12-04', '--stale-days', 'abc', '--stale-days', '30', '--no-db'],
      countingEnv().fakeEnv,
    );
    assert.deepEqual(listFiles(cwd), [...before, 'last.md']);
    assert.ok(report.includes('(없음 또는 30일 넘음)'));
  });
});

test('점검 절차의 옵션 줄: 값을 빠뜨리면 실패한다는 안내가 있음', () => {
  const lines = readDoc('CONTENT_REVIEW.md').split('\n').filter((l) => l.trim().startsWith('- 옵션:'));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /값을 빠뜨리.*DB도 읽지 않고 파일도 쓰지 않고 실패해요/);
});
