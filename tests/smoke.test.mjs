// 기본 점검: 로드맵·구조 문서가 상황판 형식을 지키는지 (check-projects D3와 같은 기준).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

test('roadmap.json: setup·phases 배열', () => {
  const r = json('docs/roadmap.json');
  assert.equal(r.version, 1);
  assert.ok(Array.isArray(r.setup) && r.setup.length > 0);
  assert.ok(Array.isArray(r.phases) && r.phases.length > 0);
  for (const p of r.phases) assert.match(p.note ?? '', /AI: /);
});

test('지원 AI는 네 가지(ChatGPT·Claude·Gemini·안 써봄)', () => {
  const plan = fs.readFileSync('docs/PROJECT_PLAN.md', 'utf8');
  for (const ai of ['ChatGPT', 'Claude', 'Gemini', '안 써봄']) assert.ok(plan.includes(ai), ai);
});
