import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A11Y_EXTRA_PAGES } from '../scripts/screens/a11y.mjs';
import { PAGES } from '../scripts/screens/checks.mjs';
import ts from 'typescript';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { decideScope, getChangedFiles, resolveScope, IGNORED_CLI_SCRIPTS } from '../scripts/screens/scope.mjs';

const RUN = 'orch/run-9';
const lesson13Paths = PAGES.map((p) => p.path).filter((p) => p.split('?')[0] === '/learn/1-3');

// 표: [이름, baseRef, changedFiles, 기대(mode와 확인할 값)]
const TABLE = [
  ['main으로 가는 PR은 전체', 'main', ['app/login/page.tsx'], { mode: 'full' }],
  ['base가 비면 전체', '', ['app/login/page.tsx'], { mode: 'full' }],
  ['로그인 화면만 바뀜', RUN, ['app/login/page.tsx'], { mode: 'scoped', paths: ['/login'], lessons: [] }],
  ['로그인 + 전역 CSS', RUN, ['app/login/page.tsx', 'app/globals.css'], { mode: 'full', reason: '공용 파일: app/globals.css' }],
  ['로그인 + lib', RUN, ['app/login/page.tsx', 'lib/ui-text.ts'], { mode: 'full', reason: '공용 파일: lib/ui-text.ts' }],
  ['문서만 바뀜', RUN, ['docs/x.md'], { mode: 'none' }],
  ['레슨 JSON 하나', RUN, ['content/lessons/1/1-3.json'], { mode: 'scoped', lessons: ['1-3'], pathsInclude: lesson13Paths }],
  ['API', RUN, ['app/api/me/route.ts'], { mode: 'full' }],
  ['관리자 화면', RUN, ['app/admin/page.tsx'], { mode: 'full' }],
  ['404 화면', RUN, ['app/not-found.tsx'], { mode: 'full' }],
  ['개인정보 처리방침(A11Y_EXTRA_PAGES)', RUN, ['app/privacy/page.tsx'], { mode: 'scoped', paths: ['/privacy'], lessons: [] }],
  ['내 정보 화면', RUN, ['app/me/page.tsx'], { mode: 'full' }],
  ['검사 코드 변경', RUN, ['scripts/screens/run.mjs'], { mode: 'full', reason: '검사 코드 변경: scripts/screens' }],
];

for (const [name, baseRef, changedFiles, want] of TABLE) {
  test(`decideScope 표: ${name} (base '${baseRef}', ${JSON.stringify(changedFiles)}) → ${want.mode}`, () => {
    const got = decideScope({ baseRef, changedFiles, forceFull: false });
    assert.equal(got.mode, want.mode, JSON.stringify(got));
    assert.equal(typeof got.reason, 'string');
    if (want.reason) assert.equal(got.reason, want.reason);
    if (want.paths) assert.deepEqual(got.paths, want.paths);
    if (want.lessons) assert.deepEqual(got.lessons, want.lessons);
    if (want.pathsInclude) {
      assert.ok(want.pathsInclude.length > 0, 'PAGES에 /learn/1-3 경로가 있어야 해요');
      for (const p of want.pathsInclude) assert.ok(got.paths.includes(p), `${p} 빠짐: ${JSON.stringify(got)}`);
    }
  });
}

test('SCREENS_FULL=1이면 scoped가 될 입력도 전체', () => {
  for (const [, baseRef, changedFiles] of TABLE) {
    assert.equal(decideScope({ baseRef, changedFiles, forceFull: true }).mode, 'full');
  }
  const exec = () => 'app/login/page.tsx\n';
  assert.equal(resolveScope({ env: { GITHUB_BASE_REF: RUN, SCREENS_FULL: '1' }, exec }).mode, 'full');
});

test('바뀐 파일 목록을 못 구하면(null) 전체', () => {
  assert.equal(decideScope({ baseRef: RUN, changedFiles: null }).mode, 'full');
});

test('경로·레슨은 중복 없이 모아요', () => {
  const got = decideScope({
    baseRef: RUN,
    changedFiles: ['app/login/page.tsx', 'app/login/LoginForm.tsx', 'content/lessons/1/1-3.json', 'content/lessons/1/1-3.json', 'README.md'],
  });
  assert.equal(got.mode, 'scoped');
  assert.deepEqual(got.lessons, ['1-3']);
  assert.equal(new Set(got.paths).size, got.paths.length);
  assert.ok(got.paths.includes('/login'));
});

test('app/learn/** 은 PAGES의 레슨 경로 전부', () => {
  const got = decideScope({ baseRef: RUN, changedFiles: ['app/learn/[id]/page.tsx'] });
  assert.equal(got.mode, 'scoped');
  const want = PAGES.map((p) => p.path).filter((p) => p.startsWith('/learn/'));
  assert.deepEqual([...got.paths].sort(), [...new Set(want)].sort());
});

test('A11Y_EXTRA_PAGES에만 있는 레슨 경로도 레슨 JSON 변경에서 골라요', () => {
  const extra = A11Y_EXTRA_PAGES.find((p) => p.startsWith('/learn/1-1'));
  assert.ok(extra);
  const got = decideScope({ baseRef: RUN, changedFiles: ['content/lessons/1/1-1.json'] });
  assert.equal(got.mode, 'scoped');
  assert.deepEqual(got.lessons, ['1-1']);
  assert.ok(got.paths.includes(extra));
});

test('공용 content 파일·이상한 레슨 파일 이름은 전체', () => {
  for (const f of ['content/curriculum.json', 'content/providers.json', 'content/lessons/1/x.json', 'content/lessons/2/1-3.json', 'package.json']) {
    assert.equal(decideScope({ baseRef: RUN, changedFiles: [f] }).mode, 'full', f);
  }
});

test('고른 경로가 검사 목록에 없으면 전체', () => {
  const pages = PAGES.filter((p) => p.path !== '/login');
  const got = decideScope({ baseRef: RUN, changedFiles: ['app/login/page.tsx'], pages, extraPages: [] });
  assert.equal(got.mode, 'full');
});

test('getChangedFiles: fetch 뒤 diff, 실패하면 null', () => {
  const calls = [];
  const ok = (cmd, args) => {
    calls.push([cmd, ...args].join(' '));
    return args[0] === 'diff' ? 'app/login/page.tsx\n\n' : '';
  };
  assert.deepEqual(getChangedFiles({ baseRef: RUN, exec: ok }), ['app/login/page.tsx']);
  assert.deepEqual(calls, [`git fetch --depth=1 origin ${RUN}`, 'git diff --name-only FETCH_HEAD HEAD']);
  const fail = () => {
    throw new Error('git 실패');
  };
  assert.equal(getChangedFiles({ baseRef: RUN, exec: fail }), null);
  assert.equal(getChangedFiles({ baseRef: '', exec: ok }), null);
  assert.equal(getChangedFiles({ baseRef: '--upload-pack=x', exec: ok }), null);
});

test('resolveScope: git이 실패하는 가짜 exec면 전체', () => {
  const fail = () => {
    throw new Error('git 실패');
  };
  assert.equal(resolveScope({ env: { GITHUB_BASE_REF: RUN }, exec: fail }).mode, 'full');
});

test('resolveScope: diff가 app/login/page.tsx인 가짜 exec면 scoped', () => {
  const exec = (cmd, args) => (args[0] === 'diff' ? 'app/login/page.tsx\n' : '');
  const got = resolveScope({ env: { GITHUB_BASE_REF: RUN }, exec });
  assert.equal(got.mode, 'scoped');
  assert.deepEqual(got.paths, ['/login']);
});

test('resolveScope: main이나 base 없음이면 git을 부르지 않고 전체', () => {
  const exec = () => {
    throw new Error('부르면 안 돼요');
  };
  assert.equal(resolveScope({ env: { GITHUB_BASE_REF: 'main' }, exec }).mode, 'full');
  assert.equal(resolveScope({ env: {}, exec }).mode, 'full');
});

// ── 화면과 무관한 명령줄 스크립트 ──

const CLI = [
  'scripts/admin-account.mjs',
  'scripts/content-check.mjs',
  'scripts/content-check-issue.mjs',
  'scripts/lesson-v3-warnings.mjs',
];

test('명령줄 스크립트만 바뀌면 none, scripts/screens는 full', () => {
  const one = decideScope({ baseRef: 'orch/run-1', changedFiles: ['scripts/content-check-issue.mjs'] });
  assert.equal(one.mode, 'none', JSON.stringify(one));
  assert.equal(decideScope({ baseRef: 'orch/run-1', changedFiles: CLI }).mode, 'none');
  assert.equal(decideScope({ baseRef: 'orch/run-1', changedFiles: ['scripts/screens/run.mjs'] }).mode, 'full');
});

test("명령줄 스크립트 네 개와 app/start/page.tsx 함께: scoped ['/start']", () => {
  for (const files of [[...CLI, 'app/start/page.tsx'], ['app/start/page.tsx', ...[...CLI].reverse()]]) {
    const got = decideScope({ baseRef: 'orch/run-1', changedFiles: files });
    assert.equal(got.mode, 'scoped', JSON.stringify(got));
    assert.deepEqual(got.paths, ['/start']);
  }
});

test('docs/impact-map.json이 바뀌면 full, 다른 문서만이면 none', () => {
  const MAP = 'docs/impact-map.json';
  const want = { mode: 'full', reason: '화면 검사 기준 변경: docs/impact-map.json' };
  for (const files of [[MAP], [MAP, 'docs/x.md'], [MAP, 'app/login/page.tsx']]) {
    const got = decideScope({ baseRef: RUN, changedFiles: files });
    assert.equal(got.mode, want.mode, JSON.stringify(files));
    assert.equal(got.reason, want.reason);
  }
  assert.equal(decideScope({ baseRef: RUN, changedFiles: ['docs/x.md'] }).mode, 'none');
  assert.equal(decideScope({ baseRef: RUN, changedFiles: ['docs/impact-map.json.bak'] }).mode, 'none');
});

test('명령줄 스크립트 경계: base가 main이면 full', () => {
  assert.equal(decideScope({ baseRef: 'main', changedFiles: CLI }).mode, 'full');
});

test('명령줄 스크립트 경계: 다른 공용 파일과 함께면 full', () => {
  assert.equal(decideScope({ baseRef: RUN, changedFiles: [...CLI, 'lib/ui-text.ts'] }).mode, 'full');
  assert.equal(decideScope({ baseRef: RUN, changedFiles: [...CLI, 'scripts/screens/run.mjs'] }).mode, 'full');
});

test('명령줄 스크립트 경계: 목록에 없는 스크립트는 full', () => {
  for (const f of ['scripts/new-tool.mjs', 'scripts/content-check-extra.mjs', 'x/scripts/content-check.mjs', 'scripts/content-check.mjs.bak']) {
    assert.equal(decideScope({ baseRef: RUN, changedFiles: [f] }).mode, 'full', f);
  }
});

test('명령줄 스크립트 경계: changedFiles가 null이면 full', () => {
  assert.equal(decideScope({ baseRef: RUN, changedFiles: null }).mode, 'full');
});

test('무시 상수는 정확히 화면과 무관한 네 경로', () => {
  assert.deepEqual([...IGNORED_CLI_SCRIPTS].sort(), [...CLI].sort());
  for (const p of IGNORED_CLI_SCRIPTS) {
    assert.ok(!p.includes('*'), p);
    assert.ok(!/^(scripts\/screens\/|app\/|components\/|lib\/|content\/)/.test(p), p);
  }
});

test('무시 상수와 impact-map screensSkipPaths의 scripts/ 항목이 같아요', () => {
  const map = JSON.parse(readFileSync(new URL('../docs/impact-map.json', import.meta.url), 'utf8'));
  const fromMap = map.screensSkipPaths.filter((p) => p.startsWith('scripts/'));
  assert.deepEqual([...fromMap].sort(), [...IGNORED_CLI_SCRIPTS].sort());
});

// ── 가져다 쓰기 검사 ──

const PROCESS_CALLS = new Set(['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']);

/** 글자가 무시 목록 경로 또는 파일 이름을 '이름 경계'에서 담는지(my-content-check.mjs 같은 비슷한 이름은 아님) */
function mentionsIgnored(text, names = IGNORED_CLI_SCRIPTS) {
  return names.some((p) =>
    [p, p.split('/').pop()].some((k) => new RegExp(`(^|[\\s/\\\\'"=:])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[\\s'"&;|)])`).test(text)),
  );
}

/** 구문 트리로 import·export from·동적 import()·require()·spawn/exec 류 인자만 봐요. 주석·정규식·JSX 글자·안내 문자열은 세지 않아요. */
function usesIgnoredScript(src, { tsx = true, names = IGNORED_CLI_SCRIPTS } = {}) {
  const sf = ts.createSourceFile('x.tsx', src, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const texts = (node) => {
    const out = [];
    const walk = (n) => {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) out.push(n.text);
      ts.forEachChild(n, walk);
    };
    walk(node);
    return out;
  };
  let used = false;
  const visit = (n) => {
    if (used) return;
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier) {
      if (mentionsIgnored(n.moduleSpecifier.text, names)) used = true;
    } else if (ts.isCallExpression(n)) {
      const e = n.expression;
      const callee = ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : '';
      if (e.kind === ts.SyntaxKind.ImportKeyword || callee === 'require' || PROCESS_CALLS.has(callee)) {
        if (n.arguments.some((a) => texts(a).some((t) => mentionsIgnored(t, names)))) used = true;
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return used;
}

/** package.json scripts 객체에서 build·dev·… 각각의 pre·본·post 명령 중 무시 목록 스크립트를 쓰는 이름들 */
function scriptsUsingIgnored(scripts, mains = ['build', 'dev', 'start', 'screens', 'screens:quality', 'screens:admin', 'test:build']) {
  return mains.flatMap((m) => [`pre${m}`, m, `post${m}`]).filter((k) => typeof scripts[k] === 'string' && mentionsIgnored(scripts[k]));
}

test('가져다 쓰기 검사 함수: 가짜 소스는 씀으로 판정', () => {
  const fakes = [
    "import { x } from '../scripts/content-check.mjs'",
    "const m = await import('./scripts/admin-account.mjs')",
    "const r = require('scripts/content-check-issue.mjs')",
    "spawn('node', ['scripts/lesson-v3-warnings.mjs'])",
    "export * from './content-check.mjs'",
    "export { a } from '../scripts/admin-account.mjs'",
    "execFileSync('node', [path.join('scripts', 'x'), `scripts/content-check.mjs`])",
    // 정규식·JSX 뒤에 있어도 구문 트리라 놓치지 않아요
    "export const q = /'/;\nexport const load = () => import('../scripts/admin-account.mjs');",
    "const t = /^https?:\\/\\//.test(u) ? null : import('../scripts/admin-account.mjs')",
    "const r = /^print\\((['\"])(.*)\\1\\)$/;\nvoid import('../scripts/content-check.mjs');",
    "const a = <p>Don't</p>;\nimport('../scripts/content-check.mjs');",
    "const a = <p>http://x {require('scripts/content-check.mjs')}</p>;",
  ];
  for (const f of fakes) assert.equal(usesIgnoredScript(f), true, f);
});

test('가져다 쓰기 검사 함수: package.json 가짜 명령(pre·post 훅 포함)은 씀', () => {
  assert.deepEqual(scriptsUsingIgnored({ build: 'node scripts/content-check.mjs && next build' }), ['build']);
  assert.deepEqual(scriptsUsingIgnored({ prebuild: 'node scripts/content-check.mjs', build: 'next build' }), ['prebuild']);
  assert.deepEqual(scriptsUsingIgnored({ build: 'next build', postbuild: 'node scripts/admin-account.mjs' }), ['postbuild']);
  assert.deepEqual(scriptsUsingIgnored({ build: 'next build', 'content:check': 'node scripts/content-check.mjs' }), []);
});

test('가져다 쓰기 검사 함수: 안내 문자열·비슷한 이름은 안 씀', () => {
  const fakes = [
    "export const HINT = 'scripts/admin-account.mjs로 발급해요';",
    "export const load = () => import('./my-content-check.mjs');",
    "import x from '../scripts/content-check.mjs.bak'",
    "const log = console.log('scripts/content-check.mjs');",
  ];
  for (const f of fakes) assert.equal(usesIgnoredScript(f), false, f);
});

test('가져다 쓰기 검사 함수: 주석 속 경로는 안 씀', () => {
  const fakes = [
    '// scripts/admin-account.mjs 로 만들어요\nconst a = 1;',
    "/* import x from 'scripts/content-check.mjs' */ const a = 1;",
    '',
    "const url = 'http://x'; // scripts/content-check-issue.mjs",
    "const r = /^print\\((['\"])(.*)\\1\\)$/;\n  // scripts/content-check.mjs 참고\nconst a = 1;",
    'const a = `${/* scripts/content-check.mjs */ 1}`;',
  ];
  for (const f of fakes) assert.equal(usesIgnoredScript(f), false, f);
});

function sourceFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx|mjs)$/.test(e.name))
    .map((e) => `${e.parentPath ?? e.path}/${e.name}`);
}

test('앱·검사 코드·빌드 명령은 무시 목록 스크립트를 가져다 쓰지 않아요', () => {
  const root = new URL('..', import.meta.url).pathname;
  const files = ['app', 'components', 'lib', 'scripts/screens'].flatMap((d) => sourceFiles(`${root}${d}`));
  files.push(...readdirSync(root).filter((n) => n.startsWith('next.config.')).map((n) => `${root}${n}`));
  assert.ok(files.length > 20, `검사 대상이 너무 적어요: ${files.length}`);
  for (const f of files) assert.equal(usesIgnoredScript(readFileSync(f, 'utf8'), { tsx: !f.endsWith('.ts') }), false, f);

  const scripts = JSON.parse(readFileSync(`${root}package.json`, 'utf8')).scripts;
  assert.ok(scripts.build, 'build 명령이 있어야 해요');
  assert.deepEqual(scriptsUsingIgnored(scripts), []);
});

test('문서: ORCH_MANUAL 화면 검사 범위와 PM_HANDOFF', () => {
  const manual = readFileSync(new URL('../docs/ORCH_MANUAL.md', import.meta.url), 'utf8');
  const start = manual.indexOf('## 화면 검사 범위');
  assert.ok(start >= 0);
  const rest = manual.slice(start + 1);
  const next = rest.indexOf('\n## ');
  const section = next === -1 ? rest : rest.slice(0, next);
  for (const p of CLI) assert.ok(section.includes(p), `${p}가 화면 검사 범위 절에 없어요`);
  const handoff = readFileSync(new URL('../docs/PM_HANDOFF.md', import.meta.url), 'utf8');
  assert.ok(handoff.includes('IGNORED_CLI_SCRIPTS'));
});
