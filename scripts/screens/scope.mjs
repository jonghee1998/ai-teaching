// 화면 검사 범위 고르기. 스텝 PR(base가 통합 브랜치 orch/run-<N>)에서는 바뀐 화면만,
// main으로 가는 PR·base를 모를 때·확실하지 않을 때는 항상 전체(full)를 찍어요.
// decideScope는 순수 함수라 tests/screens-scope.test.mjs에서 브라우저·git 없이 검사해요.
import { execFileSync } from 'node:child_process';
import { A11Y_EXTRA_PAGES } from './a11y.mjs';
import { PAGES } from './checks.mjs';

/** app/<이름>/** 가 곧바로 '/<이름>' 한 화면에 대응하는 이름(허용 목록) */
export const SCOPED_APP_DIRS = ['login', 'signup', 'start', 'about', 'glossary', 'progress', 'recover', 'privacy', 'terms'];

/** 쿼리·해시를 뗀 경로 */
function pathnameOf(path) {
  return String(path).split(/[?#]/)[0];
}

/** 화면 검사가 아는 모든 경로(PAGES + A11Y_EXTRA_PAGES, 쿼리 포함 원래 글자) */
function knownPaths(pages, extraPages) {
  return [...pages.map((p) => p.path), ...extraPages];
}

/** 화면과 상관없는 파일: docs/**, tests/**, 모든 *.md */
function isIgnored(file) {
  return file.startsWith('docs/') || file.startsWith('tests/') || file.endsWith('.md');
}

/**
 * 바뀐 파일 목록으로 찍을 화면을 골라요. 위에서부터 먼저 맞는 규칙을 써요.
 * 결과: {mode:'full', reason} | {mode:'scoped', paths, lessons, reason} | {mode:'none', reason}
 * pages·extraPages는 테스트용(기본값은 checks.mjs의 PAGES, a11y.mjs의 A11Y_EXTRA_PAGES).
 */
export function decideScope({ baseRef, changedFiles, forceFull = false, pages = PAGES, extraPages = A11Y_EXTRA_PAGES } = {}) {
  if (forceFull) return { mode: 'full', reason: 'SCREENS_FULL=1' };
  const base = String(baseRef ?? '').trim();
  if (base === '' || base === 'main' || base === 'refs/heads/main') {
    return { mode: 'full', reason: base === '' ? 'base 브랜치 없음' : 'main으로 가는 PR' };
  }
  if (!Array.isArray(changedFiles)) return { mode: 'full', reason: '바뀐 파일 목록을 구하지 못함' };

  const files = changedFiles.map((f) => String(f).trim().replace(/\\/g, '/')).filter((f) => f !== '');
  if (files.some((f) => f.startsWith('scripts/screens/'))) {
    return { mode: 'full', reason: '검사 코드 변경: scripts/screens' };
  }

  const known = knownPaths(pages, extraPages);
  const paths = [];
  const lessons = [];
  for (const file of files) {
    if (isIgnored(file)) continue;
    if (file === 'app/page.tsx') {
      paths.push('/');
      continue;
    }
    const appDir = file.match(/^app\/([^/]+)\/.+$/);
    if (appDir && SCOPED_APP_DIRS.includes(appDir[1])) {
      paths.push(`/${appDir[1]}`);
      continue;
    }
    if (appDir && appDir[1] === 'learn') {
      const learnPaths = pages.map((p) => p.path).filter((p) => p.startsWith('/learn/'));
      if (learnPaths.length === 0) return { mode: 'full', reason: `레슨 화면이 검사 목록에 없음: ${file}` };
      paths.push(...learnPaths);
      continue;
    }
    const lessonFile = file.match(/^content\/lessons\/(\d+)\/(\d+-\d+)\.json$/);
    if (lessonFile && lessonFile[2].startsWith(`${lessonFile[1]}-`)) {
      const id = lessonFile[2];
      lessons.push(id);
      paths.push(...known.filter((p) => pathnameOf(p) === `/learn/${id}`));
      continue;
    }
    return { mode: 'full', reason: `공용 파일: ${file}` };
  }

  const uniquePaths = [...new Set(paths)];
  const uniqueLessons = [...new Set(lessons)];
  // 고른 경로는 모두 검사 목록(쿼리 뗀 경로 기준)에 있어야 해요. 하나라도 없으면 안전하게 전체.
  const knownPathnames = new Set(known.map(pathnameOf));
  const unknown = uniquePaths.find((p) => !knownPathnames.has(pathnameOf(p)));
  if (unknown !== undefined) return { mode: 'full', reason: `검사 목록에 없는 화면: ${unknown}` };

  if (uniquePaths.length === 0 && uniqueLessons.length === 0) {
    return { mode: 'none', reason: '화면에 영향 없는 파일만 바뀜' };
  }
  return {
    mode: 'scoped',
    paths: uniquePaths,
    lessons: uniqueLessons,
    reason: `바뀐 화면만: ${[...uniquePaths, ...uniqueLessons.map((l) => `레슨 ${l}`)].join(', ')}`,
  };
}

/** 기본 명령 실행기: 셸 없이 실행하고 표준 출력을 글자로 돌려줘요. 실패하면 던져요. */
export function defaultExec(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

/**
 * base 브랜치와 HEAD 사이에 바뀐 파일 목록. checkout이 depth 1이라 base 커밋을 직접 받아요.
 * baseRef가 없거나 이상하거나 git 명령이 하나라도 실패하면 null(→ 전체 검사).
 */
export function getChangedFiles({ baseRef, exec = defaultExec } = {}) {
  const base = String(baseRef ?? '').trim();
  // 옵션처럼 보이거나 브랜치 이름에 안 쓰는 글자가 있으면 git에 넘기지 않아요.
  if (base === '' || base.startsWith('-') || !/^[\w./-]+$/.test(base)) return null;
  try {
    exec('git', ['fetch', '--depth=1', 'origin', base]);
    const out = exec('git', ['diff', '--name-only', 'FETCH_HEAD', 'HEAD']);
    return String(out ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l !== '');
  } catch {
    return null;
  }
}

/** 환경변수(GITHUB_BASE_REF·SCREENS_FULL)를 읽어 범위를 정해요. */
export function resolveScope({ env = process.env, exec = defaultExec } = {}) {
  const baseRef = String(env.GITHUB_BASE_REF ?? '').trim();
  const forceFull = env.SCREENS_FULL === '1';
  // 어차피 전체인 경우에는 git을 부르지 않아요.
  const needsDiff = !forceFull && baseRef !== '' && baseRef !== 'main' && baseRef !== 'refs/heads/main';
  const changedFiles = needsDiff ? getChangedFiles({ baseRef, exec }) : null;
  return decideScope({ baseRef, changedFiles, forceFull });
}
