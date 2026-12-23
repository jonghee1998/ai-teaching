// lib/post-json.ts: 제한 시간이 있는 postJsonTimed와, 지금 동작 그대로인 postJson·sendJson.
// 본문 예시는 모두 지어낸 값이에요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postJson, postJsonTimed, sendJson } from '../lib/post-json.ts';

const URL_ = '/api/example';
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('postJsonTimed: 제때 201이면 결과와 요청 모양', async () => {
  const payload = { body: '따옴표 "예시"와\n줄바꿈이 든 글', n: 1 };
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    return json(201, { ok: true });
  };
  const r = await postJsonTimed(URL_, payload, { fetch: fetchImpl, timeoutMs: 500 });
  assert.deepEqual(r, { status: 201, body: { ok: true } });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, URL_);
  const { init } = seen[0];
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['Content-Type'], 'application/json');
  assert.equal(init.headers.Accept, 'application/json');
  assert.equal(init.credentials, 'same-origin');
  assert.equal(init.cache, 'no-store');
  assert.equal(init.body, JSON.stringify(payload));
  assert.ok(init.signal instanceof AbortSignal);
});

async function rejectsFast(run, signalRef) {
  const t0 = Date.now();
  await assert.rejects(run(), (e) => e instanceof Error && e.message === 'timeout');
  assert.ok(Date.now() - t0 < 500, '제한 시간(20ms) 뒤 500ms 안에 reject');
  assert.equal(signalRef.signal?.aborted, true, '요청 signal이 abort됨');
}

test('postJsonTimed: 끝나지 않는 fetch는 제한 시간에 reject하고 abort', async () => {
  const ref = {};
  const fetchImpl = (url, init) => {
    ref.signal = init.signal; // signal을 보지 않고 영원히 안 끝남
    return new Promise(() => {});
  };
  await rejectsFast(() => postJsonTimed(URL_, { a: 1 }, { fetch: fetchImpl, timeoutMs: 20 }), ref);
});

test('postJsonTimed: 본문이 끝나지 않는 응답도 제한 시간에 reject하고 abort', async () => {
  const ref = {};
  const fetchImpl = async (url, init) => {
    ref.signal = init.signal;
    const stream = new ReadableStream({ start() {} }); // 헤더만 오고 본문은 끝나지 않음
    return new Response(stream, { status: 201 });
  };
  await rejectsFast(() => postJsonTimed(URL_, { a: 1 }, { fetch: fetchImpl, timeoutMs: 20 }), ref);
});

test('postJsonTimed: 본문이 빈 글자·HTML·JSON 배열이면 body null, status 그대로', async () => {
  for (const [status, text] of [
    [201, ''],
    [502, '<html><body>오류(가짜)</body></html>'],
    [200, '[1,2]'],
  ]) {
    const r = await postJsonTimed(URL_, {}, { fetch: async () => new Response(text, { status }), timeoutMs: 500 });
    assert.deepEqual(r, { status, body: null }, `${status} ${text}`);
  }
});

test('postJsonTimed: fetch가 TypeError로 거부하면 그 오류로 reject', async () => {
  const err = new TypeError('연결 실패(가짜)');
  await assert.rejects(postJsonTimed(URL_, {}, { fetch: async () => { throw err; }, timeoutMs: 500 }), (e) => e === err);
});

test('postJson·sendJson은 지금 동작 그대로(signal 없음)', async () => {
  const original = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push({ url, init });
    return json(200, { ok: true });
  };
  try {
    const a = await postJson(URL_, { x: '값' });
    const b = await sendJson('PATCH', URL_, { y: 2 });
    assert.deepEqual(a, { status: 200, body: { ok: true } });
    assert.deepEqual(b, { status: 200, body: { ok: true } });
  } finally {
    globalThis.fetch = original;
  }
  assert.equal(seen.length, 2);
  const want = (method, payload) => ({
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  assert.deepEqual(seen[0].init, want('POST', { x: '값' }));
  assert.deepEqual(seen[1].init, want('PATCH', { y: 2 }));
  assert.equal('signal' in seen[0].init, false);
  assert.equal('signal' in seen[1].init, false);
});
