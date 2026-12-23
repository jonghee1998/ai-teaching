// 월 1회 내용 점검 Issue 판단 — `node scripts/content-check-issue.mjs --body-file <경로>`
// 원칙: '모름'(명령 실패·시간 초과·예외·형식 오류·잘린 목록·추적 안 되는 파일)은 언제나 실패(종료 코드 1)이고 Issue를 만들지 않아요.
// 순서: git ls-files(추적 확인) → git diff(변경 확인) → 요약 꺼내기 → gh issue list(중복 확인) → gh issue create.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { START, findMarkers, kstToday, requireOptionValue } from './content-check.mjs';

const DOC = 'docs/CONTENT_REVIEW.md';
const isObj = (v) => v !== null && typeof v === 'object';

/** 대상 파일이 Git 추적 중일 때만 통과해요. */
export function assertTracked(result) {
  if (!isObj(result) || result.status !== 0 || result.error) {
    throw new Error(`git ls-files 확인에 실패했어요: ${DOC}가 Git에 추적되지 않거나 명령이 실패했어요`);
  }
}

/** git diff --quiet 결과를 'unchanged' | 'changed'로. 그 밖은 throw. */
export function classifyDiff(result) {
  if (isObj(result) && !result.error) {
    if (result.status === 0) return 'unchanged';
    if (result.status === 1) return 'changed';
  }
  throw new Error('git diff 확인에 실패했어요 (오류·시간 초과·알 수 없는 종료 코드)');
}

const NOTICE =
  '전체 결과는 npm run content:check 를 직접 돌려 docs/CONTENT_REVIEW.md에서 봐요. 절차는 docs/CONTENT_REVIEW.md 점검 절차를 따라요.';

/** 문서의 표시 사이에서 요약 표를 꺼내 Issue 본문을 만들어요. 모양이 다르면 throw. */
export function extractSummary(doc) {
  const bad = (why) => new Error(`요약 표를 찾지 못했어요: ${why}`);
  if (typeof doc !== 'string' || doc === '') throw bad('문서가 비었어요');
  let found;
  try {
    found = findMarkers(doc);
  } catch (err) {
    throw bad(err?.message ?? '표시를 읽지 못했어요');
  }
  if (found === null) throw bad('표시가 없어요');
  const block = doc.slice(found.s + START.length, found.e);
  const sums = [...block.matchAll(/^### 요약[ \t\r]*$/gm)];
  if (sums.length === 0) throw bad("'### 요약'이 없어요");
  if (sums.length > 1) throw bad("'### 요약'이 여러 개예요");
  const lessonHeads = [...block.matchAll(/^### 레슨별 현황[ \t\r]*$/gm)];
  if (lessonHeads.length === 0) throw bad("'### 레슨별 현황'이 없어요");
  if (lessonHeads.length > 1) throw bad("'### 레슨별 현황'이 여러 개예요");
  const sumAt = sums[0].index;
  const lessonAt = lessonHeads[0].index;
  if (lessonAt < sumAt) throw bad("'### 레슨별 현황'이 '### 요약'보다 앞이에요");
  const summary = block.slice(sumAt, lessonAt).trim();
  const lines = summary.split('\n').map((l) => l.trim());
  const heads = lines.flatMap((l, i) => (l === '| 항목 | 값 |' ? [i] : []));
  const rules = lines.filter((l) => l === '| --- | --- |').length;
  if (heads.length === 0) throw bad('표 머리가 없어요');
  if (heads.length > 1) throw bad('표 머리가 여러 개예요');
  if (rules !== 1) throw bad(`구분선이 ${rules}개예요 (하나여야 해요)`);
  const head = heads[0];
  if (lines[head + 1] !== '| --- | --- |') throw bad('구분선이 머리 바로 다음 줄에 없어요');
  const countLines = lines.filter((l) => l.startsWith('| 레슨 수 |'));
  if (countLines.length !== 1) throw bad(`'레슨 수' 행이 ${countLines.length}개예요 (하나여야 해요)`);
  if (lines[head + 2] !== countLines[0]) throw bad("'레슨 수' 행이 표의 구분선 바로 다음 줄에 없어요");
  const m = /^\| 레슨 수 \| (\d+) \|$/.exec(countLines[0]);
  if (!m) throw bad("'레슨 수' 값이 숫자가 아니에요");
  const count = m[1];
  if (!/^[1-9]\d*$/.test(count)) throw bad('레슨 수가 1 이상이 아니에요');
  return [summary, '', NOTICE].join('\n');
}

/** 한국 날짜 기준 월 Issue 제목. */
export function issueTitle(now = new Date()) {
  return `[content] 월 1회 점검 ${kstToday(now).slice(0, 7)}`;
}

/** 열린 Issue 목록으로 'skip' | 'create'를 정해요. 모르면 throw. */
export function decideIssue(listResult, title, limit) {
  if (!Number.isInteger(limit) || limit < 1) throw new Error('limit은 1 이상의 정수여야 해요');
  if (!isObj(listResult) || listResult.status !== 0 || listResult.error) {
    throw new Error('gh issue list 조회에 실패했어요 (오류·시간 초과)');
  }
  const out = listResult.stdout;
  if (typeof out !== 'string' || out.trim() === '') throw new Error('gh issue list 출력이 비었어요');
  let list;
  try {
    list = JSON.parse(out);
  } catch {
    throw new Error('gh issue list 출력을 JSON으로 읽을 수 없어요');
  }
  if (!Array.isArray(list)) throw new Error('gh issue list 출력이 배열이 아니에요');
  for (const item of list) {
    if (!isObj(item) || Array.isArray(item) || typeof item.title !== 'string') {
      throw new Error('gh issue list 출력의 원소 모양이 달라요 (title 문자열 필요)');
    }
  }
  if (list.some((item) => item.title === title)) return 'skip';
  if (list.length >= limit) throw new Error(`열린 Issue 목록이 ${limit}개 한도에 닿아 잘렸을 수 있어요 (중복 여부를 모름)`);
  return 'create';
}

/** 월 1회 실행 전체. 실패·예외는 그대로 throw돼요(재시도 없음). */
export function runMonthly({ exec, readFile, writeFile, now, bodyPath, limit = 200 }) {
  assertTracked(exec('git', ['ls-files', '--error-unmatch', '--', DOC]));
  if (classifyDiff(exec('git', ['diff', '--quiet', '--', DOC])) === 'unchanged') return { action: 'unchanged' };
  const body = extractSummary(readFile(DOC));
  writeFile(bodyPath, body);
  const title = issueTitle(now);
  const list = exec('gh', ['issue', 'list', '--state', 'open', '--limit', String(limit), '--json', 'title']);
  if (decideIssue(list, title, limit) === 'skip') return { action: 'skip', title };
  const created = exec('gh', ['issue', 'create', '--title', title, '--body-file', bodyPath]);
  if (!isObj(created) || created.status !== 0 || created.error) throw new Error('gh issue create에 실패했어요');
  return { action: 'created', title };
}

function parseCli(argv) {
  if (argv.length !== 2 || argv[0] !== '--body-file') {
    throw new Error('사용법: node scripts/content-check-issue.mjs --body-file <경로> (--body-file이 필요해요)');
  }
  return requireOptionValue('--body-file', argv[1]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const bodyPath = parseCli(process.argv.slice(2));
    const exec = (cmd, args) => {
      const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 60000 });
      return { status: r.status, stdout: r.stdout, stderr: r.stderr, error: r.error };
    };
    const result = runMonthly({
      exec,
      readFile: (p) => fs.readFileSync(p, 'utf8'),
      writeFile: (p, d) => fs.writeFileSync(p, d, 'utf8'),
      now: new Date(),
      bodyPath,
    });
    console.log(result.action, result.title ?? '');
  } catch (err) {
    console.error(`content-check-issue 실패: ${err?.message ?? err}`);
    process.exitCode = 1;
  }
}
