// 실제 레슨 파일(content/lessons/**/*.json) 전부를 검사한다. 이후 모듈 레슨에도 그대로 쓰인다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AI_IDS, LEVELS, validateLesson } from '../lib/curriculum.ts';
import { glossaryIds } from '../lib/glossary.ts';
import { loadIconNames } from './helpers/icons.mjs';
import { bareV2, goodV2 } from './helpers/lesson-v2.mjs';

/** 이번까지 꼭 있어야 하는 레슨 id */
const REQUIRED_LESSON_IDS = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '3-4', '3-5', '4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '5-1', '5-2', '5-3', '5-4', '5-5', '5-6', '6-1', '6-2', '6-3', '6-4', '6-5', '6-6'];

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

const LESSONS = listJson(LESSON_DIR).map((path) => ({
  path,
  rel: relative(ROOT, path),
  folder: basename(dirname(path)),
  data: JSON.parse(readFileSync(path, 'utf8')),
}));

const isFilled = (x) => typeof x === 'string' && x.trim().length > 0;

test('레슨 파일이 하나 이상 있다', () => {
  assert.ok(LESSONS.length > 0, 'content/lessons 아래에 레슨 JSON이 없습니다');
});

test('모든 레슨이 validateLesson(용어사전·아이콘 포함)을 오류 0건으로 통과한다', () => {
  const errs = LESSONS.flatMap((l) => validateLesson(l.data, GLOSSARY, ICONS).map((e) => `${l.rel}: ${e}`));
  assert.deepEqual(errs, []);
});

test('레슨 id는 전체에서 유일하다', () => {
  const seen = new Map();
  for (const l of LESSONS) {
    const prev = seen.get(l.data.id);
    assert.ok(!prev, `id '${l.data.id}' 중복: ${prev} / ${l.rel}`);
    seen.set(l.data.id, l.rel);
  }
});

test('폴더 번호 = module, 파일명 = <id>.json', () => {
  for (const l of LESSONS) {
    assert.equal(l.folder, String(l.data.module), `${l.rel}: 폴더 '${l.folder}' ≠ module ${l.data.module}`);
    assert.equal(basename(l.path), `${l.data.id}.json`, `${l.rel}: 파일명이 '${l.data.id}.json'이 아닙니다`);
  }
});

test('필수 레슨이 모두 있다', () => {
  const ids = new Set(LESSONS.map((l) => l.data.id));
  for (const id of REQUIRED_LESSON_IDS) assert.ok(ids.has(id), `필수 레슨 '${id}'가 없습니다`);
});

/** 옛 형식 레슨(format 없음). 새 형식(format 2)은 도식·AI별 블록이 선택이라 아래 두 검사에서 빠지고 tests/lesson-v2.test.mjs가 봐요. */
const LEGACY = LESSONS.filter((l) => l.data.format === undefined);

test('옛 형식 레슨에는 도식(diagram)이 있고 노드가 2개 이상이다', () => {
  for (const l of LEGACY) {
    const d = l.data.diagram;
    assert.ok(d && typeof d === 'object', `${l.rel}: diagram이 없습니다`);
    assert.ok(Array.isArray(d.nodes) && d.nodes.length >= 2, `${l.rel}: diagram.nodes가 2개 미만입니다`);
  }
});

/** 네 수준 × 네 AI의 steps·prompt 빈 값 목록(어느 레슨·수준·AI인지 적음) */
function practiceProblems(data, label) {
  const problems = [];
  for (const lv of LEVELS) {
    const byAi = data.byLevel?.[lv]?.practice?.byAi;
    for (const ai of AI_IDS) {
      const where = `${data.id ?? label} · ${lv} · ${ai}`;
      const b = byAi?.[ai];
      if (!b) {
        problems.push(`${where}: AI 블록 없음`);
        continue;
      }
      if (!Array.isArray(b.steps) || b.steps.length === 0) problems.push(`${where}: steps가 비어 있음`);
      else
        b.steps.forEach((s, i) => {
          if (!isFilled(s)) problems.push(`${where}: steps[${i}]가 비어 있음`);
        });
      if (!isFilled(b.prompt)) problems.push(`${where}: prompt가 비어 있음`);
    }
  }
  return problems;
}

test('옛 형식 레슨의 네 수준 × 네 AI에 steps(1개 이상, 공백 아님)와 prompt(공백 아님)가 있다', () => {
  assert.deepEqual(LEGACY.flatMap((l) => practiceProblems(l.data, l.rel)), []);
});

/** 새 형식 실습 계약: 공통 steps(1개 이상)·check는 한 번, prompt는 있으면 공백 아님, AI별 블록은 차이만(prompt·check·공통 단계 복사 없음) */
function practiceV2Problems(data, label) {
  const problems = [];
  for (const lv of LEVELS) {
    const p = data.byLevel?.[lv]?.practice ?? {};
    const where = `${data.id ?? label} · ${lv}`;
    if (!Array.isArray(p.steps) || p.steps.length === 0 || !p.steps.every(isFilled)) problems.push(`${where}: 공통 steps가 비어 있음`);
    if (p.prompt !== undefined && !isFilled(p.prompt)) problems.push(`${where}: prompt가 비어 있음`);
    if (!isFilled(p.check)) problems.push(`${where}: check가 비어 있음`);
    for (const [ai, b] of Object.entries(p.byAi ?? {})) {
      if ('prompt' in b || 'check' in b) problems.push(`${where} · ${ai}: 공통 prompt·check를 AI 블록에 다시 씀`);
      for (const st of b.steps ?? []) if ((p.steps ?? []).includes(st)) problems.push(`${where} · ${ai}: 공통 단계를 복사함`);
    }
  }
  return problems;
}

test('새 형식 레슨(실제 + 도식·AI별 블록 없는 픽스처)은 공통 실습을 한 번만 쓰고 AI 블록에는 차이만 둔다', () => {
  const v2 = [...LESSONS.filter((l) => l.data.format === 2).map((l) => l.data), goodV2(), bareV2()];
  assert.deepEqual(v2.flatMap((d) => practiceV2Problems(d, d.id)), []);
  for (const d of [goodV2(), bareV2()]) assert.deepEqual(validateLesson(d, new Set(['server']), ICONS), [], d.id);
  // 가짜 변형: 공통 단계를 AI 블록에 복사하면 잡아요
  const dup = goodV2();
  dup.byLevel.beginner.practice.byAi.claude = { steps: [dup.byLevel.beginner.practice.steps[0]] };
  assert.deepEqual(practiceV2Problems(dup, 'x'), [`${dup.id} · beginner · claude: 공통 단계를 복사함`]);
});

test('빈 steps·prompt가 있으면 어느 레슨·수준·AI인지 알려 준다(가짜 변형)', () => {
  const l = structuredClone(LEGACY[0].data);
  l.byLevel.beginner.practice.byAi.gemini.steps = ['  '];
  l.byLevel.intermediate.practice.byAi.claude.steps = [];
  l.byLevel.advanced.practice.byAi.none.prompt = '';
  delete l.byLevel.beginner0.practice.byAi.chatgpt.prompt;
  assert.deepEqual(practiceProblems(l, 'x'), [
    `${l.id} · beginner0 · chatgpt: prompt가 비어 있음`,
    `${l.id} · beginner · gemini: steps[0]가 비어 있음`,
    `${l.id} · intermediate · claude: steps가 비어 있음`,
    `${l.id} · advanced · none: prompt가 비어 있음`,
  ]);
});

test('2-3(환각) 레슨은 형식 3이고, 해 보기에서 출처를 받아 직접 확인하게 한다(예시 자료 칸 없음)', () => {
  const l = LESSONS.find((x) => x.data.id === '2-3');
  assert.ok(l, "레슨 '2-3'이 없습니다");
  assert.equal(l.data.format, 3);
  const p = l.data.practice;
  assert.ok(p, '2-3: 해 보기가 있어야 해요');
  assert.equal(p.material, undefined);
  assert.match(p.prompt, /출처/);
  assert.match(p.check, /출처/);
});

test('3모듈 레슨(3-1~3-5)은 네 수준 × 네 AI의 prompt에 나쁜 예와 좋은 예가 함께 있다', () => {
  const missing = [];
  for (const id of ['3-1', '3-2', '3-3', '3-4', '3-5']) {
    const l = LESSONS.find((x) => x.data.id === id);
    assert.ok(l, `레슨 '${id}'가 없습니다`);
    for (const lv of LEVELS)
      for (const ai of AI_IDS) {
        const p = l.data.byLevel?.[lv]?.practice?.byAi?.[ai]?.prompt ?? '';
        if (!p.includes('나쁜') || !p.includes('좋은')) missing.push(`${id} · ${lv} · ${ai}`);
      }
  }
  assert.deepEqual(missing, []);
});

test('3-1·3-2 레슨은 일반 대화만 쓰므로 무료로 된다(minPlan free, paidOnly 없음, none.via 있음)', () => {
  for (const id of ['3-1', '3-2']) {
    const l = LESSONS.find((x) => x.data.id === id);
    assert.ok(l, `레슨 '${id}'가 없습니다`);
    for (const lv of LEVELS) {
      const p = l.data.byLevel[lv].practice;
      assert.equal(p.minPlan, 'free', `${id} · ${lv}: minPlan이 free가 아닙니다`);
      for (const ai of AI_IDS) assert.notEqual(p.byAi[ai].paidOnly, true, `${id} · ${lv} · ${ai}: paidOnly`);
      assert.ok(['chatgpt', 'claude', 'gemini'].includes(p.byAi.none.via), `${id} · ${lv}: none.via 없음`);
    }
  }
});

test('2·3모듈 레슨의 학습자용 문장은 해요체다(합니다·습니다·입니다 어미 없음)', () => {
  const BAD = /(합니다|습니다|입니다|됩니다)[.?!\s]*$/;
  const found = [];
  const walk = (x, path) => {
    if (typeof x === 'string') {
      for (const sentence of x.split(/(?<=[.?!])\s+|\n/)) if (BAD.test(sentence.trim())) found.push(`${path}: ${sentence.trim()}`);
    } else if (Array.isArray(x)) x.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) walk(v, `${path}.${k}`);
  };
  for (const l of LESSONS.filter((x) => x.data.module === 2 || x.data.module === 3)) walk(l.data, l.data.id);
  assert.deepEqual(found, []);
});

test('3-3(긴 자료) 레슨은 네 수준 모두 지어낸 예시 자료(practice.material)가 있고, 개인 자료 대신 그걸 쓰라고 안내한다', () => {
  const l = LESSONS.find((x) => x.data.id === '3-3');
  assert.ok(l, "레슨 '3-3'이 없습니다");
  for (const lv of LEVELS) {
    const p = l.data.byLevel?.[lv]?.practice;
    assert.ok(isFilled(p?.material), `3-3 · ${lv}: practice.material이 비어 있습니다`);
    assert.ok(p.material.includes('지어낸'), `3-3 · ${lv}: material에 '지어낸' 자료라는 표시가 없습니다`);
    assert.ok(p.common.includes('예시 자료'), `3-3 · ${lv}: common에 '예시 자료'를 쓰라는 안내가 없습니다`);
  }
});

/** paidOnly 블록인데 steps에 TODO(확인 필요)가 없는 곳 목록 */
function paidOnlyWithoutTodo(data) {
  const out = [];
  for (const lv of LEVELS)
    for (const ai of AI_IDS) {
      const b = data.byLevel?.[lv]?.practice?.byAi?.[ai];
      if (b?.paidOnly === true && !(b.steps ?? []).some((s) => s.includes('TODO(확인 필요)')))
        out.push(`${data.id} · ${lv} · ${ai}`);
    }
  return out;
}

test('3-3~3-5에서 paidOnly 블록(첨부·메모리·프로젝트 등)은 steps에 TODO(확인 필요)를 적고, 무료 대안이 있다', () => {
  const missing = [];
  for (const id of ['3-3', '3-4', '3-5']) {
    const l = LESSONS.find((x) => x.data.id === id);
    assert.ok(l, `레슨 '${id}'가 없습니다`);
    missing.push(...paidOnlyWithoutTodo(l.data));
    for (const lv of LEVELS) {
      const p = l.data.byLevel[lv].practice;
      if (AI_IDS.some((ai) => p.byAi[ai].paidOnly === true))
        assert.ok(isFilled(p.freeAlt), `${id} · ${lv}: paidOnly 블록이 있는데 freeAlt가 없습니다`);
      assert.ok(['chatgpt', 'claude', 'gemini'].includes(p.byAi.none.via), `${id} · ${lv}: none.via 없음`);
    }
  }
  assert.deepEqual(missing, []);
});

test('paidOnly 블록에 TODO가 없으면 어느 레슨·수준·AI인지 알려 준다(가짜 변형)', () => {
  const l = structuredClone(LESSONS.find((x) => x.data.id === '3-4').data);
  l.byLevel.beginner.practice.byAi.claude = { paidOnly: true, steps: ['설정을 열어요.'], prompt: 'x' };
  assert.ok(paidOnlyWithoutTodo(l).includes('3-4 · beginner · claude'));
});

test('3-5(사용량) 레슨은 일반 대화만 쓰므로 무료로 된다(minPlan free, paidOnly 없음)', () => {
  const l = LESSONS.find((x) => x.data.id === '3-5');
  assert.ok(l, "레슨 '3-5'가 없습니다");
  for (const lv of LEVELS) {
    const p = l.data.byLevel[lv].practice;
    assert.equal(p.minPlan, 'free', `3-5 · ${lv}: minPlan이 free가 아닙니다`);
    for (const ai of AI_IDS) assert.notEqual(p.byAi[ai].paidOnly, true, `3-5 · ${lv} · ${ai}: paidOnly`);
  }
});
