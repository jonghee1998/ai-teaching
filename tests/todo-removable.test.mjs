// TODO(확인 필요) 표시는 있어도 되고 지워도 돼요. 표시를 지운 사본도 검증을 통과하는지, 레슨 테스트가 표시를 다시 강제하지 않는지 감시해요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isLessonV3, validateLesson } from '../lib/curriculum.ts';
import { glossaryIds } from '../lib/glossary.ts';
import { lessonStyleProblems, v3StructureProblems } from '../lib/lesson-style.ts';
import { loadIconNames } from './helpers/icons.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LESSON_DIR = join(ROOT, 'content', 'lessons');
const GLOSSARY = glossaryIds(JSON.parse(readFileSync(join(ROOT, 'content', 'glossary.json'), 'utf8')));
const ICONS = loadIconNames();

function listJson(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...listJson(p));
    else if (e.isFile() && e.name.endsWith('.json')) out.push(p);
  }
  return out.sort();
}

const MARK = 'TODO(확인 필요)';

function problems(l) {
  return [
    ...validateLesson(l, GLOSSARY, ICONS),
    ...lessonStyleProblems(l),
    ...(isLessonV3(l) ? v3StructureProblems(l) : []),
  ];
}

test('모든 레슨: TODO(확인 필요) 표시를 지운 사본도 같은 검사를 통과해요', () => {
  const files = listJson(LESSON_DIR);
  assert.ok(files.length > 0, 'content/lessons 아래에 레슨 JSON이 없어요');
  for (const f of files) {
    const rel = relative(ROOT, f);
    const raw = readFileSync(f, 'utf8');
    const orig = JSON.parse(raw);
    const stripped = JSON.parse(JSON.stringify(orig).split(' ' + MARK).join('').split(MARK).join(''));
    assert.ok(!JSON.stringify(stripped).includes('TODO'), `${rel}: 사본에 TODO가 남았어요`);
    const before = problems(orig);
    const after = problems(stripped);
    const added = after.filter((p) => !before.includes(p));
    assert.deepEqual(added, [], `${rel}: 표시를 지우자 새 문제가 생겼어요`);
    if (before.length === 0) assert.deepEqual(after, [], rel);
  }
});

/**
 * 줄 단위로 'TODO가 있어야 통과'하는 꼴을 찾아 줄 번호(1부터)를 돌려줘요.
 * 지원 범위: 한 줄 안의 (a) assert.match/assert.ok + /TODO\(확인, (b) assert.ok + .includes(TODO)이면서
 * 첫 assert.ok( 바로 뒤 표현식이 !로 시작하지 않는 꼴뿐이에요.
 * 여러 줄에 걸친 단언, 변수에 담은 정규식, 표현식 가운데에서 부정하는 꼴(assert.ok(a && !b.includes(TODO)))은 감시하지 않아요.
 */
function todoRequiringLines(text) {
  const hits = [];
  text.split('\n').forEach((line, i) => {
    if (line.trimStart().startsWith('//')) return;
    if ((line.includes('assert.match(') || line.includes('assert.ok(')) && line.includes('/TODO\\(확인')) {
      hits.push(i + 1);
      return;
    }
    const k = line.indexOf('assert.ok(');
    if (k >= 0 && line.includes('.includes(TODO)')) {
      const expr = line.slice(k + 'assert.ok('.length).trimStart();
      if (!expr.startsWith('!')) hits.push(i + 1);
    }
  });
  return hits;
}

test('todoRequiringLines 고정 예시', () => {
  assert.deepEqual(todoRequiringLines('assert.ok(b.note.includes(TODO), ai);'), [1]);
  assert.deepEqual(todoRequiringLines('assert.match(x, /TODO\\(확인 필요\\)/);'), [1]);
  assert.deepEqual(todoRequiringLines("assert.ok(roles.rows.filter((r) => r[3].includes(TODO)).length >= 2, 'x');"), [1]);
  assert.deepEqual(todoRequiringLines('assert.ok(!html.includes(TODO));'), []);
  assert.deepEqual(todoRequiringLines('assert.doesNotMatch(x, /TODO/);'), []);
  assert.deepEqual(todoRequiringLines('  // assert.ok(x.includes(TODO))'), []);
});

test('레슨 테스트는 실제 레슨의 TODO 표시를 강제하지 않아요', () => {
  const dir = join(ROOT, 'tests');
  const names = readdirSync(dir).filter((n) => n === 'lessons.test.mjs' || /^lesson-ch.*\.test\.mjs$/.test(n));
  assert.ok(names.length > 0, '감시할 레슨 테스트 파일이 없어요');
  const bad = [];
  for (const n of names) {
    for (const ln of todoRequiringLines(readFileSync(join(dir, n), 'utf8'))) bad.push(`tests/${n}:${ln}`);
  }
  assert.deepEqual(bad, [], `TODO 표시를 강제하는 줄: ${bad.join(', ')}`);
});
