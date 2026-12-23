// 내 정보 '진도 처음부터 다시'(7단계)와 '내 AI 구성' 칸 — DB 없이 도는 npm test.
// - 확인 취소면 아무 요청도 없음, 성공하면 브라우저 진도·퀴즈·startedAt·방문·import-pending 비움(프로필은 남김)
// - 대기 중 쓰기는 reset 전에 버리고, reset이 409(account_mismatch)·401이면 대기 쓰기를 버리고 브라우저 기록은 남김
// - MeProgressView·MeAiConfigView가 가짜 응답(초기화 뒤 빈 진도, AI 두 개)을 그대로 그림
// - 제한 시간·모름: 두 칸 읽기와 reset이 멈추거나 200 본문 모양이 틀리면 실패(다시 시도 가능)로 끝나고 아무것도 지우지 않음
// 실제 삭제·잠금·겹침은 tests/db/progress-reset.test.mjs(CI db 잡).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { STORAGE_KEYS, meProfileState } from '../lib/learner-store.ts';
import { createProgressStore, meProgressState } from '../lib/progress-store.ts';
import { confirmAndResetProgress, loadMeProfile } from '../lib/learner-actions.ts';
import { MeProgressView, resetMessage } from '../components/MeProgressView.ts';
import { MeAiConfigView, meAiRows, shouldRefreshAi } from '../components/MeAiConfigView.ts';
import { createSettingsStore } from '../lib/learner-settings-store.ts';
import { ME_TEXT } from '../lib/me-account.ts';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const src = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const PROVIDERS = JSON.parse(src('content/providers.json'));
const LESSON_IDS = fs
  .readdirSync(path.join(ROOT, 'content/lessons'))
  .flatMap((d) => fs.readdirSync(path.join(ROOT, 'content/lessons', d)))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5));
const MODULES = JSON.parse(src('content/curriculum.json')).map((m) => ({ id: m.id, title: m.title }));

const T = (d, h = 0) => new Date(Date.UTC(2026, 0, d, h)).toISOString();
const TICKET_A = 'a'.repeat(64);
const TICKET_B = 'b'.repeat(64);
const OWNER_A = { loginId: 'tester1', sessionTicket: TICKET_A };

function memStorage(init = {}) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    map: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    get: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null),
  };
}
const jsonRes = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
function fakeFetch(route) {
  const calls = [];
  const fn = async (url, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, method: init.method, body, signal: init.signal });
    const out = await route(init.method, url, body, init);
    if (out === 'network') throw new TypeError('Failed to fetch');
    if (out instanceof Response) return out;
    return jsonRes(out[0], out[1]);
  };
  fn.calls = calls;
  return fn;
}
function deferred() {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
}
const meIn = [200, { user: { loginId: 'tester1', displayName: '테스트' } }];
const profileOf = (epoch = 0) => [200, { profile: null, progressEpoch: epoch, startedAt: null, loginId: 'tester1', sessionTicket: TICKET_A }];

const PROFILE = { level: 'beginner', ais: [{ ai: 'claude', plan: 'free' }], updatedAt: T(1) };
/** 로그인 전에 쌓였다가 남은 브라우저 기록(진도·퀴즈·startedAt·방문·이관 대기)과 프로필 */
const browserData = () =>
  memStorage({
    [STORAGE_KEYS.profile]: PROFILE,
    [STORAGE_KEYS.progress]: { '1-1': { seenAt: T(1), doneAt: T(1, 1) } },
    [STORAGE_KEYS.quiz]: [{ clientId: 'q1', lessonId: '1-1', level: 'beginner', correct: 1, total: 3, at: T(1) }],
    [STORAGE_KEYS.startedAt]: T(1),
    [STORAGE_KEYS.visits]: { '1-1': { v1: null } },
    [STORAGE_KEYS.importPending]: { owner: { loginId: 'tester1', ticket: null }, epoch: 0, batches: [] },
  });
const LEARNER_KEYS = [STORAGE_KEYS.progress, STORAGE_KEYS.quiz, STORAGE_KEYS.startedAt, STORAGE_KEYS.visits, STORAGE_KEYS.importPending];

/** 로그인 상태 서버: reset은 resetOut(기본 200 epoch 1), 그 뒤 progress GET은 새 epoch의 빈 진도 */
function loggedInServer({ resetOut, progressPost } = {}) {
  let epoch = 0;
  return fakeFetch(async (m, url, body) => {
    if (url === '/api/auth/me') return meIn;
    if (url === '/api/me/profile') return profileOf(epoch);
    if (url === '/api/me/progress' && m === 'GET')
      return [200, { progress: epoch === 0 ? { '1-1': { seenAt: T(1), doneAt: T(1, 1) } } : {}, progressEpoch: epoch, startedAt: epoch === 0 ? T(1) : null }];
    if (url === '/api/me/progress' && m === 'POST') {
      if (progressPost) return progressPost(body);
      return [200, { lessonId: body.lessonId, progress: { seenAt: T(2), doneAt: null }, previousSeenAt: null, startedAt: T(1) }];
    }
    if (url === '/api/me/progress/reset') {
      const out = resetOut ? await resetOut(body) : [200, { progressEpoch: 1, startedAt: null }];
      if (out !== 'network' && out[0] === 200) epoch = out[1].progressEpoch;
      return out;
    }
    return [500, {}];
  });
}

// 브라우저 전역 fetch가 불리면 실패하게(가짜 fetch만 써야 함)
let savedFetch;
before(() => {
  savedFetch = globalThis.fetch;
  globalThis.fetch = () => {
    throw new Error('실제 fetch를 부르면 안 돼요');
  };
});
after(() => {
  globalThis.fetch = savedFetch;
});

// ---------- 흐름 ----------
test('확인을 취소하면 아무 요청도 보내지 않고 브라우저 기록도 그대로', async () => {
  const storage = browserData();
  const before = new Map(storage.map);
  const f = loggedInServer();
  const store = createProgressStore({ storage, fetch: f });
  assert.equal(await confirmAndResetProgress(() => false, store, OWNER_A), 'cancelled');
  assert.equal(await confirmAndResetProgress(async () => false, store, OWNER_A), 'cancelled');
  assert.equal(
    await confirmAndResetProgress(() => {
      throw new Error('대화상자 오류');
    }, store, OWNER_A),
    'cancelled',
  );
  assert.equal(f.calls.length, 0, '요청 없음');
  assert.deepEqual(storage.map, before);
});

test('성공: 세션 티켓과 confirm:true로 reset → 브라우저 진도·퀴즈·startedAt·방문·import-pending 비움(프로필은 남김) → 새 epoch로 다시 읽음', async () => {
  const storage = browserData();
  const f = loggedInServer();
  const store = createProgressStore({ storage, fetch: f });
  const s0 = await store.load();
  assert.equal(s0.auth, 'in');
  assert.deepEqual(Object.keys(s0.progress), ['1-1']);

  assert.equal(await confirmAndResetProgress(() => true, store, OWNER_A), 'reset');
  const reset = f.calls.filter((c) => c.url === '/api/me/progress/reset');
  assert.equal(reset.length, 1);
  assert.equal(reset[0].method, 'POST');
  assert.deepEqual(reset[0].body, { confirm: true, ticket: TICKET_A });
  for (const k of LEARNER_KEYS) assert.equal(storage.getItem(k), null, `${k} 지움`);
  assert.deepEqual(storage.get(STORAGE_KEYS.profile), PROFILE, '프로필은 그대로');

  const s1 = await store.load();
  assert.equal(s1.status, 'ready');
  assert.deepEqual(s1.progress, {}, '초기화 뒤 빈 진도(앞 진도와 합치지 않음)');
  assert.equal(s1.startedAt, null);
  // 다음 쓰기는 새 epoch로
  await store.markDone('1-2');
  const post = f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'POST').at(-1);
  assert.equal(post.body.epoch, 1);
});

test('reset 전에 줄 선 쓰기는 보내지 않고 버림(대기 중 쓰기 중지)', async () => {
  const storage = memStorage();
  const gate = deferred();
  let posts = 0;
  const f = loggedInServer({
    progressPost: async (body) => {
      posts++;
      if (posts === 1) await gate.promise; // 첫 쓰기는 응답이 늦게 와요
      return [200, { lessonId: body.lessonId, progress: { seenAt: T(2), doneAt: null }, previousSeenAt: null, startedAt: T(1) }];
    },
  });
  const store = createProgressStore({ storage, fetch: f });
  await store.load();
  const first = store.markSeen('1-1', '00000000-0000-4000-8000-000000000001');
  await new Promise((r) => setTimeout(r, 0));
  const queued = store.markDone('1-2'); // 첫 쓰기 뒤에 줄 섬
  await new Promise((r) => setTimeout(r, 0));
  const resetP = confirmAndResetProgress(() => true, store, OWNER_A);
  gate.resolve();
  assert.equal(await queued, 'dropped', '대기 쓰기는 버려짐');
  await first;
  assert.equal(await resetP, 'reset');
  const progressPosts = f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'POST');
  assert.equal(progressPosts.length, 1, '줄 서 있던 done은 보내지 않음');
  assert.equal(progressPosts[0].body.seen, true);
});

test('reset이 409 account_mismatch면 대기 중 쓰기를 버리고 브라우저 기록은 남김 · 401은 로그인 풀림 · 5xx는 실패', async () => {
  const storage = browserData();
  const before = new Map(storage.map);
  const gate = deferred();
  const f = loggedInServer({
    resetOut: async () => {
      await gate.promise;
      return [409, { error: 'account_mismatch' }];
    },
  });
  const store = createProgressStore({ storage, fetch: f });
  await store.load();
  const resetP = confirmAndResetProgress(() => true, store, OWNER_A);
  await new Promise((r) => setTimeout(r, 0));
  const queued = store.markDone('1-2'); // reset 응답을 기다리는 사이 줄 섬
  await new Promise((r) => setTimeout(r, 0));
  gate.resolve();
  assert.equal(await resetP, 'account-changed');
  assert.equal(await queued, 'dropped');
  assert.equal(f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'POST').length, 0, '대기 쓰기를 보내지 않음');
  assert.deepEqual(storage.map, before, '실패면 브라우저 기록 그대로');

  for (const [out, want] of [
    [[401, { error: '로그인이 필요해요.' }], 'logged-out'],
    [[500, { error: 'x' }], 'failed'],
    ['network', 'failed'],
  ]) {
    const st = browserData();
    const snap = new Map(st.map);
    const s = createProgressStore({ storage: st, fetch: loggedInServer({ resetOut: () => out }) });
    await s.load();
    assert.equal(await confirmAndResetProgress(() => true, s, OWNER_A), want);
    assert.deepEqual(st.map, snap, `${want}: 브라우저 기록 그대로`);
  }
});

test('보인 계정에 묶음: A로 진도를 읽은 뒤 다른 탭에서 B로 바뀌면 reset은 A의 티켓으로 가서 409 — B 진도는 그대로', async () => {
  // 서버: 쿠키 주인이 바뀔 수 있고, reset은 본문 ticket이 지금 쿠키의 티켓과 다르면 409 account_mismatch(아무것도 안 지움)
  let current = { loginId: 'tester1', ticket: TICKET_A };
  let bProgressDeleted = false;
  const f = fakeFetch(async (m, url, body) => {
    if (url === '/api/auth/me') return meIn;
    if (url === '/api/me/profile')
      return [200, { profile: null, progressEpoch: 0, startedAt: null, loginId: current.loginId, sessionTicket: current.ticket }];
    if (url === '/api/me/progress' && m === 'GET') return [200, { progress: { '1-1': { seenAt: T(1), doneAt: null } }, progressEpoch: 0, startedAt: T(1) }];
    if (url === '/api/me/progress/reset') {
      if (body.ticket !== current.ticket) return [409, { error: 'account_mismatch' }];
      if (current.ticket === TICKET_B) bProgressDeleted = true;
      return [200, { progressEpoch: 1, startedAt: null }];
    }
    return [500, {}];
  });
  const shown = await meProgressState(f);
  assert.equal(shown.status, 'ready');
  assert.deepEqual(shown.owner, OWNER_A, '화면에 보인 진도의 주인은 A');
  current = { loginId: 'tester2', ticket: TICKET_B }; // 다른 탭에서 B로 로그인
  const storage = browserData();
  const before = new Map(storage.map);
  const store = createProgressStore({ storage, fetch: f }); // 이 저장소는 아직 세션을 안 읽음(지연 load)
  assert.equal(await confirmAndResetProgress(() => true, store, shown.owner), 'account-changed');
  const reset = f.calls.filter((c) => c.url === '/api/me/progress/reset');
  assert.equal(reset.length, 1);
  assert.equal(reset[0].body.ticket, TICKET_A, '확인하는 순간 B의 티켓을 새로 얻지 않음');
  assert.equal(bProgressDeleted, false, 'B의 진도를 지우지 않음');
  assert.deepEqual(storage.map, before, '브라우저 기록도 그대로');
});

test('주인을 모르면(읽기 전·실패) 요청 없이 실패 · 진도를 읽는 사이 계정이 바뀌면 error(다시 불러오기)', async () => {
  const f = loggedInServer();
  const store = createProgressStore({ storage: memStorage(), fetch: f });
  assert.equal(await confirmAndResetProgress(() => true, store, null), 'failed');
  assert.equal(f.calls.length, 0);
  let n = 0;
  const g = fakeFetch((m, url) => {
    if (url === '/api/me/profile')
      return [200, { profile: null, progressEpoch: 0, startedAt: null, loginId: n++ === 0 ? 'tester1' : 'tester2', sessionTicket: n === 1 ? TICKET_A : TICKET_B }];
    return [200, { progress: {}, progressEpoch: 0, startedAt: null }];
  });
  assert.deepEqual(await meProgressState(g), { status: 'error' });
  assert.deepEqual(g.calls.map((c) => `${c.method} ${c.url}`), ['GET /api/me/profile', 'GET /api/me/progress', 'GET /api/me/profile']);
});

test('결과 문구: 성공·실패·계정 바뀜·로그인 풀림(해요체), 취소는 문구 없음', () => {
  assert.deepEqual(resetMessage('reset'), { kind: 'ok', text: ME_TEXT.resetDone });
  assert.equal(resetMessage('failed').kind, 'err');
  assert.equal(resetMessage('account-changed').text, ME_TEXT.resetAccountChanged);
  assert.equal(resetMessage('logged-out').text, ME_TEXT.sessionGone);
  assert.equal(resetMessage('cancelled'), null);
});

// ---------- 컴포넌트 ----------
test('진도 칸: 초기화 뒤 가짜 응답(빈 진도)을 그대로 — 모든 장 0/전체, 완료 문구와 다시 버튼', async () => {
  const f = fakeFetch((m, url) =>
    url === '/api/me/profile' ? profileOf(1) : [200, { progress: {}, progressEpoch: 1, startedAt: null }],
  );
  const state = await meProgressState(f);
  assert.deepEqual(state, { status: 'ready', progress: {}, owner: OWNER_A });
  const html = renderToStaticMarkup(
    createElement(MeProgressView, {
      state,
      modules: MODULES,
      lessonIds: LESSON_IDS,
      reset: { phase: 'idle', message: resetMessage('reset'), onOpen() {} },
    }),
  );
  assert.match(html, /아직 연 레슨이 없어요/);
  const counts = [...html.matchAll(/data-module-progress="\d+"[^>]*>(\d+)\/(\d+)</g)];
  const withLessons = new Set(LESSON_IDS.map((id) => Number(id.split('-')[0])));
  assert.equal(counts.length, withLessons.size, '레슨이 있는 장마다 한 줄');
  for (const c of counts) assert.equal(c[1], '0', '모든 장 0개');
  assert.match(html, new RegExp(ME_TEXT.resetDone));
  assert.match(html, new RegExp(`>${ME_TEXT.resetOpen}</button>`));
  assert.match(html, /role="status"/);
});

test('진도 칸: 확인 상자(제목·되돌릴 수 없음·확인·취소), 지우는 중엔 두 버튼 잠금, 읽기 실패면 다시 버튼 없음', () => {
  const ready = { status: 'ready', progress: { '1-1': { seenAt: T(1), doneAt: null } } };
  const confirm = renderToStaticMarkup(
    createElement(MeProgressView, { state: ready, modules: MODULES, lessonIds: LESSON_IDS, reset: { phase: 'confirm' } }),
  );
  assert.match(confirm, /data-reset-phase="confirm"/);
  assert.match(confirm, new RegExp(ME_TEXT.resetTitle.replace('?', '\\?')));
  assert.match(confirm, /되돌릴 수 없어요/);
  assert.match(confirm, new RegExp(`>${ME_TEXT.resetConfirm}</button>`));
  assert.match(confirm, new RegExp(`>${ME_TEXT.cancel}</button>`));
  const busy = renderToStaticMarkup(
    createElement(MeProgressView, {
      state: ready,
      modules: MODULES,
      lessonIds: LESSON_IDS,
      reset: { phase: 'busy', message: null },
    }),
  );
  assert.equal((busy.match(/disabled=""/g) ?? []).length, 2);
  assert.match(busy, new RegExp(ME_TEXT.resetting));
  const err = renderToStaticMarkup(
    createElement(MeProgressView, { state: { status: 'error' }, modules: MODULES, lessonIds: LESSON_IDS, reset: { phase: 'idle' } }),
  );
  assert.doesNotMatch(err, new RegExp(ME_TEXT.resetOpen));
});

test('내 AI 구성 칸: 가짜 profile 응답(AI 두 개)을 그대로 — 수준·AI 이름·요금제', async () => {
  const profile = { level: 'intermediate', ais: [{ ai: 'chatgpt', plan: 'plus' }, { ai: 'claude', plan: 'free' }], updatedAt: T(3) };
  const f = fakeFetch(() => [200, { profile, progressEpoch: 1, startedAt: null, loginId: 'tester1', sessionTicket: TICKET_A }]);
  const state = await meProfileState(f);
  assert.deepEqual(state, { status: 'ready', profile });
  assert.deepEqual(f.calls.map((c) => [c.method, c.url]), [['GET', '/api/me/profile']]);
  const html = renderToStaticMarkup(createElement(MeAiConfigView, { state, providers: PROVIDERS }));
  assert.match(html, /data-ai-status="ready"/);
  assert.match(html, /data-me-level="intermediate"[^>]*>보통</);
  assert.equal((html.match(/data-me-ai=/g) ?? []).length, 2);
  assert.match(html, /data-me-ai="chatgpt"><b>ChatGPT<\/b><span> · Plus<\/span>/);
  assert.match(html, /data-me-ai="claude"><b>Claude<\/b><span> · 무료<\/span>/);
  assert.doesNotMatch(html, /곧 저장돼요/);
});

test('내 AI 구성 칸: 프로필 없음은 고르기 안내, 확인 중 요금제 표시, 401·5xx 상태', async () => {
  const none = renderToStaticMarkup(createElement(MeAiConfigView, { state: { status: 'ready', profile: null }, providers: PROVIDERS }));
  assert.match(none, /아직 고른 AI가 없어요/);
  // 고정 예시: 이름 TODO → 확인 중, 이름 확인(설명만 TODO여도) → 확인 중 아님
  const FIXED = [
    {
      ai: 'chatgpt',
      plans: [
        { id: 'a-todo', label: 'Aa TODO(확인 필요)', paid: true, desc: '설명이에요.' },
        { id: 'a-ok', label: 'Bb', paid: true, desc: '설명이에요.' },
        { id: 'a-desc', label: 'Cc', paid: true, desc: '설명이에요. TODO(확인 필요)' },
      ],
    },
  ];
  const fixedRow = (plan) => meAiRows({ level: 'beginner0', ais: [{ ai: 'chatgpt', plan }, { ai: 'none' }], updatedAt: T(1) }, FIXED);
  assert.deepEqual(fixedRow('a-todo')[0], { ai: 'chatgpt', name: 'ChatGPT', plan: 'Aa', planPending: true });
  assert.deepEqual(fixedRow('a-ok')[0], { ai: 'chatgpt', name: 'ChatGPT', plan: 'Bb', planPending: false });
  assert.deepEqual(fixedRow('a-desc')[0], { ai: 'chatgpt', name: 'ChatGPT', plan: 'Cc', planPending: false });
  // 실제 데이터: Go가 지금 TODO인지 계산해 비교(TODO가 지워져도 통과)
  const goLabel = PROVIDERS.find((p) => p.ai === 'chatgpt').plans.find((pl) => pl.id === 'go').label;
  const rows = meAiRows({ level: 'beginner0', ais: [{ ai: 'chatgpt', plan: 'go' }, { ai: 'none' }], updatedAt: T(1) }, PROVIDERS);
  assert.deepEqual(rows[0], {
    ai: 'chatgpt',
    name: 'ChatGPT',
    plan: goLabel.replace('TODO(확인 필요)', '').replace(/\s+/g, ' ').trim(),
    planPending: goLabel.includes('TODO(확인 필요)'),
  });
  assert.equal(rows[1].name, ME_TEXT.aiNone);
  for (const [out, want] of [
    [[401, { error: 'x' }], 'logged-out'],
    [[500, { error: 'x' }], 'error'],
    ['network', 'error'],
  ]) {
    const s = await meProfileState(fakeFetch(() => out));
    assert.equal(s.status, want);
    const html = renderToStaticMarkup(createElement(MeAiConfigView, { state: s, providers: PROVIDERS, onRetry() {} }));
    assert.doesNotMatch(html, /data-me-ai=/);
    if (want === 'error') assert.match(html, /다시 불러오기/);
  }
});

test('내 AI 구성 칸: 상단 시트에서 저장하면 다시 읽음(shouldRefreshAi) — 공유 설정 저장소 알림', async () => {
  const saved = { level: 'intermediate', ais: [{ ai: 'chatgpt', plan: 'plus' }, { ai: 'claude', plan: 'free' }], updatedAt: T(4) };
  let serverProfile = PROFILE;
  const f = fakeFetch((m, url, body) => {
    if (url === '/api/auth/me') return meIn;
    if (url === '/api/me/profile' && m === 'GET')
      return [200, { profile: serverProfile, progressEpoch: 0, startedAt: null, loginId: 'tester1', sessionTicket: TICKET_A }];
    if (url === '/api/me/profile' && m === 'PUT') {
      serverProfile = body.profile;
      return [200, { profile: body.profile, applied: true }];
    }
    return [500, {}];
  });
  const store = createSettingsStore({ storage: memStorage(), fetch: f });
  await store.load();
  let last = store.getSnapshot();
  let refreshes = 0;
  store.subscribe(() => {
    const next = store.getSnapshot();
    if (shouldRefreshAi(last, next)) refreshes++;
    last = next;
  });
  assert.equal(await store.save(saved), 'server');
  assert.equal(refreshes, 1, '저장 알림 한 번에 다시 읽기 한 번');
  const state = await meProfileState(f);
  assert.deepEqual(state, { status: 'ready', profile: saved }, '다시 읽으면 새 AI 구성');
  const html = renderToStaticMarkup(createElement(MeAiConfigView, { state, providers: PROVIDERS }));
  assert.match(html, /data-me-ai="chatgpt"/);
  assert.equal(shouldRefreshAi({ status: 'loading', saved }, { status: 'loading', saved: PROFILE }), false, '읽는 중엔 기다림');
  assert.equal(shouldRefreshAi({ status: 'ready', saved }, { status: 'ready', saved }), false, '같은 값이면 안 읽음');
  assert.match(src('components/MeAiConfig.tsx'), /sharedSettingsStore\(\)/);
  assert.match(src('components/MeAiConfig.tsx'), /shouldRefreshAi\(last, next\)/);
});

test('/me 화면 연결: 두 칸은 클라이언트 컴포넌트, 진도 칸이 확인 흐름(confirmAndResetProgress)을 씀, 탈퇴 API와 별개', () => {
  assert.match(src('components/MeAiConfig.tsx'), /^'use client';/);
  assert.match(src('components/MeAiConfig.tsx'), /loadMeProfile\(\)/);
  assert.match(src('components/MeAiConfig.tsx'), /import \{ loadMeProfile \} from '\.\.\/lib\/learner-actions'/);
  assert.doesNotMatch(src('components/MeAiConfig.tsx'), /meProfileState/);
  const mp = src('components/MeProgress.tsx');
  assert.match(mp, /confirmAndResetProgress\(\(\) => true, sharedProgressStore\(\), owner\)/);
  assert.match(mp, /read\(\);/);
  assert.doesNotMatch(mp, /\/api\/auth\/me/);
  const route = src('app/api/me/progress/reset/route.ts');
  assert.match(route, /guardMutation\(req\)/);
  assert.match(route, /ticketMismatch\(/);
  assert.match(route, /confirm !== true/);
});

// ---------- 제한 시간·모름 ----------
const within = (p, ms = 1000) => {
  let timer;
  const late = new Promise((_, rej) => (timer = setTimeout(() => rej(new Error('끝나지 않음')), ms)));
  return Promise.race([p, late]).finally(() => clearTimeout(timer));
};
const tick = () => new Promise((r) => setTimeout(r, 0));
/** 응답이 오지 않는 요청(중단 신호를 받으면 실제 fetch처럼 거부) */
const noResponse = (init) =>
  new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new Error('abort'))));
/** 헤더(200)는 오고 본문이 끝나지 않는 응답(중단 신호를 받으면 본문 스트림 오류) */
const stuckBody = (init) =>
  new Response(
    new ReadableStream({
      start(c) {
        init.signal?.addEventListener('abort', () => c.error(new Error('abort')));
      },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
const STUCK = [['응답이 안 옴', noResponse], ['본문이 끝나지 않음', stuckBody]];
/** 글자 그대로의 200 본문(JSON이 아닌 글자·아주 큰 수를 넣을 때) */
const raw200 = (text) => new Response(text, { status: 200, headers: { 'content-type': 'application/json' } });

/**
 * 로그인 상태 서버. reset은 steps를 차례로 쓰고(다 쓰면 정상: epoch + 1), 다른 응답은 지금 srv.epoch를 따라가요
 * (epoch 0이면 1-1을 끝낸 진도, 그 뒤엔 빈 진도, 옛 epoch로 온 기록은 409).
 */
function resetServer(...steps) {
  const srv = { epoch: 0 };
  const f = fakeFetch((m, url, body, init) => {
    if (url === '/api/auth/me') return meIn;
    if (url === '/api/me/profile') return profileOf(srv.epoch);
    if (url === '/api/me/progress' && m === 'GET')
      return [200, { progress: srv.epoch === 0 ? { '1-1': { seenAt: T(1), doneAt: T(1, 1) } } : {}, progressEpoch: srv.epoch, startedAt: null }];
    if (url === '/api/me/progress' && m === 'POST') {
      if (body.epoch !== srv.epoch) return [409, { error: 'epoch_mismatch', progressEpoch: srv.epoch }];
      return [200, { lessonId: body.lessonId, progress: { seenAt: T(2), doneAt: T(6) } }];
    }
    if (url === '/api/me/progress/reset') {
      const step = steps.shift();
      return step ? step(init) : [200, { progressEpoch: ++srv.epoch, startedAt: null }];
    }
    return [404, {}];
  });
  const resets = () => f.calls.filter((c) => c.url === '/api/me/progress/reset');
  const records = () => f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'POST');
  return { srv, f, resets, records };
}
const reset = (store) => confirmAndResetProgress(() => true, store, OWNER_A);

test('진도 칸 읽기: 세 요청 중 어느 것이 멈춰도 error, 다시 불러오기가 있고 진도 숫자는 없음', async () => {
  for (const [nth, target] of [[1, 'GET /api/me/profile'], [2, 'GET /api/me/progress'], [3, 'GET /api/me/profile']]) {
    for (const [how, stuck] of STUCK) {
      const label = `${nth}번째 ${target} ${how}`;
      let n = 0;
      const f = fakeFetch((m, url, body, init) => {
        if (++n === nth) return stuck(init);
        return url === '/api/me/profile' ? profileOf() : [200, { progress: { '1-1': { seenAt: T(1), doneAt: null } }, progressEpoch: 0, startedAt: null }];
      });
      const state = await within(meProgressState(f, 20));
      assert.deepEqual(state, { status: 'error' }, label);
      assert.equal(f.calls.length, nth, `${label}: 뒤 요청은 보내지 않음`);
      assert.equal(`${f.calls.at(-1).method} ${f.calls.at(-1).url}`, target);
      assert.equal(f.calls.at(-1).signal.aborted, true, `${label}: 멈춘 요청을 중단`);
      const html = renderToStaticMarkup(
        createElement(MeProgressView, { state, modules: MODULES, lessonIds: LESSON_IDS, onRetry() {}, reset: { phase: 'idle' } }),
      );
      assert.match(html, />다시 불러오기<\/button>/, label);
      assert.doesNotMatch(html, /data-module-progress/, label);
    }
  }
});

test('진도 칸 읽기: 시간을 안 넘겨도 세 요청 모두 AbortSignal이 붙음', async () => {
  const { f } = resetServer();
  assert.equal((await within(meProgressState(f))).status, 'ready');
  assert.equal(f.calls.length, 3);
  for (const c of f.calls) assert.ok(c.signal instanceof AbortSignal, c.url);
});

test('내 AI 구성 읽기(loadMeProfile): 모름은 error(다시 불러오기), 401은 logged-out, 200은 ready와 그 profile', async () => {
  for (const [label, out] of [
    ...STUCK,
    ['500', () => [500, { error: 'x' }]],
    ['503', () => [503, { error: 'x' }]],
    ['연결 실패', () => 'network'],
    ['본문 {}', () => [200, {}]],
    ['JSON 아님', () => raw200('<html></html>')],
  ]) {
    const f = fakeFetch((m, url, body, init) => out(init));
    const state = await within(loadMeProfile({ fetch: f, timeoutMs: 20 }));
    assert.deepEqual(state, { status: 'error' }, label);
    assert.equal(f.calls.length, 1, label);
    const html = renderToStaticMarkup(createElement(MeAiConfigView, { state, providers: PROVIDERS, onRetry() {} }));
    assert.match(html, />다시 불러오기<\/button>/, label);
    assert.doesNotMatch(html, /data-me-ai=/, label);
  }
  assert.deepEqual(await loadMeProfile({ fetch: fakeFetch(() => [401, { error: 'x' }]), timeoutMs: 20 }), { status: 'logged-out' });
  const ok = fakeFetch(() => [200, { ...profileOf()[1], profile: PROFILE }]);
  assert.deepEqual(await loadMeProfile({ fetch: ok, timeoutMs: 20 }), { status: 'ready', profile: PROFILE });
  assert.deepEqual(ok.calls.map((c) => `${c.method} ${c.url}`), ['GET /api/me/profile']);
});

test('내 AI 구성 읽기(loadMeProfile): fetch를 안 넘기면 부르는 시점의 전역 fetch, 시간을 안 넘겨도 AbortSignal', async () => {
  const passed = fakeFetch(() => profileOf());
  assert.equal((await loadMeProfile({ fetch: passed })).status, 'ready');
  assert.ok(passed.calls[0].signal instanceof AbortSignal);
  const prev = globalThis.fetch;
  const g = fakeFetch(() => [200, { ...profileOf()[1], profile: PROFILE }]);
  globalThis.fetch = g; // 모듈을 읽은 뒤에 바꿔도 이 fetch를 써야 해요
  try {
    assert.deepEqual(await loadMeProfile(), { status: 'ready', profile: PROFILE });
  } finally {
    globalThis.fetch = prev;
  }
  assert.equal(g.calls.length, 1);
  assert.ok(g.calls[0].signal instanceof AbortSignal);
});

test('다시 불러오기: 멈춘 읽기 뒤에 다시 부르면 새 요청으로 ready', async () => {
  let broken = false;
  const f = fakeFetch((m, url, body, init) => {
    if (broken) return noResponse(init);
    return url === '/api/me/profile' ? [200, { ...profileOf()[1], profile: PROFILE }] : [200, { progress: {}, progressEpoch: 0, startedAt: null }];
  });
  for (const [label, read] of [
    ['진도', (ms) => meProgressState(f, ms)],
    ['내 AI 구성', (ms) => loadMeProfile({ fetch: f, timeoutMs: ms })],
  ]) {
    broken = false;
    assert.equal((await within(read())).status, 'ready', label);
    broken = true;
    assert.deepEqual(await within(read(20)), { status: 'error' }, `${label}: 앞에 읽은 값을 남기지 않음`);
    broken = false;
    assert.equal((await within(read())).status, 'ready', `${label}: 다시 읽음`);
  }
});

test('초기화 실패: 응답 없음·끝나지 않는 본문·이상한 200 본문이면 failed, 브라우저 기록과 화면 값 그대로', async () => {
  for (const [label, out] of [
    ...STUCK,
    ['{}', () => [200, {}]],
    ["'1'", () => [200, { progressEpoch: '1' }]],
    ['-1', () => [200, { progressEpoch: -1 }]],
    ['1.5', () => [200, { progressEpoch: 1.5 }]],
    ['null', () => [200, { progressEpoch: null }]],
    ['아주 큰 수', () => raw200('{"progressEpoch":1e400}')],
    ['배열', () => [200, []]],
    ['JSON 아님', () => raw200('<html></html>')],
  ]) {
    const storage = browserData();
    const before = new Map(storage.map);
    const { f, resets } = resetServer(out);
    const store = createProgressStore({ storage, fetch: f, timeoutMs: 20 });
    const shown = await store.load();
    assert.deepEqual(Object.keys(shown.progress), ['1-1']);
    assert.equal(await within(reset(store)), 'failed', label);
    for (let i = 0; i < 5; i++) await tick();
    assert.equal(resets().length, 1, label);
    assert.deepEqual(storage.map, before, `${label}: 브라우저 진도·퀴즈·startedAt·방문·import-pending·프로필 그대로`);
    assert.equal(store.getSnapshot(), shown, `${label}: 화면 값 그대로`);
    assert.deepEqual(store.getSnapshot().progress, { '1-1': { seenAt: T(1), doneAt: T(1, 1) } }, label);
  }
});

test('초기화(경계): 새 epoch는 0부터 받고, 브라우저 기록을 비움', async () => {
  for (const progressEpoch of [0, 1]) {
    const storage = browserData();
    const { f } = resetServer(() => [200, { progressEpoch, startedAt: null }]);
    const store = createProgressStore({ storage, fetch: f });
    await store.load();
    assert.equal(await within(reset(store)), 'reset', String(progressEpoch));
    for (const k of LEARNER_KEYS) assert.equal(storage.getItem(k), null, `${progressEpoch}: ${k} 지움`);
    assert.deepEqual(storage.get(STORAGE_KEYS.profile), PROFILE);
  }
});

test('초기화(알려진 한계): 이상한 epoch로 failed가 된 뒤 load()를 부르면 서버의 정상 epoch로 기록함', async () => {
  const { srv, f, records } = resetServer(() => {
    srv.epoch = 1; // 서버에서는 지워졌는데 응답 본문이 이상함
    return [200, { progressEpoch: -1 }];
  });
  const store = createProgressStore({ storage: browserData(), fetch: f });
  await store.load();
  assert.equal(await within(reset(store)), 'failed');
  const s = await within(store.load());
  assert.equal(s.status, 'ready');
  assert.deepEqual(s.progress, {}, '서버가 돌려준 새 epoch의 진도');
  assert.equal(await within(store.markDone('1-2')), 'saved');
  assert.deepEqual(records().map((c) => c.body.epoch), [1]);
});

test('초기화(되풀이): 시간 초과로 failed가 된 뒤 다시 누르면 같은 티켓으로 보내고 새 epoch로 이어짐', async () => {
  const storage = browserData();
  const { srv, f, resets, records } = resetServer((init) => {
    srv.epoch = 1; // 서버에서는 이미 지워졌지만 응답이 오지 않음
    return noResponse(init);
  });
  const store = createProgressStore({ storage, fetch: f, timeoutMs: 100 });
  await store.load();
  assert.equal(await within(reset(store)), 'failed');
  for (const k of LEARNER_KEYS) assert.notEqual(storage.getItem(k), null, `${k}: 실패면 남김`);
  assert.equal(await within(reset(store)), 'reset');
  assert.deepEqual(resets().map((c) => c.body), [
    { confirm: true, ticket: TICKET_A },
    { confirm: true, ticket: TICKET_A },
  ]);
  assert.equal(srv.epoch, 2);
  for (const k of LEARNER_KEYS) assert.equal(storage.getItem(k), null, `${k} 지움`);
  assert.deepEqual(storage.get(STORAGE_KEYS.profile), PROFILE, '프로필은 그대로');
  assert.equal(await within(store.markDone('1-2')), 'saved');
  assert.deepEqual(records().map((c) => c.body.epoch), [2]);
});

test('초기화(순서): 시간 초과 뒤 늦게 온 200으로는 브라우저 기록을 지우지 않음', async () => {
  const late = deferred();
  const storage = browserData();
  const before = new Map(storage.map);
  // 중단 신호를 무시하고 나중에 정상 200을 돌려주는 서버
  const { f } = resetServer(() => late.promise.then(() => [200, { progressEpoch: 1, startedAt: null }]));
  const store = createProgressStore({ storage, fetch: f, timeoutMs: 20 });
  const shown = await store.load();
  assert.equal(await within(reset(store)), 'failed');
  late.resolve();
  for (let i = 0; i < 5; i++) await tick();
  assert.deepEqual(storage.map, before);
  assert.equal(store.getSnapshot(), shown);
});

test('초기화(겹침): 멈춘 reset 뒤에 줄 선 reset은 이어서 보내지고, 사이에 줄 선 완료 기록은 실패 뒤 보내짐', async () => {
  const two = resetServer(noResponse);
  const storage = browserData();
  const store = createProgressStore({ storage, fetch: two.f, timeoutMs: 100 });
  await store.load();
  const first = reset(store);
  await tick();
  assert.equal(two.resets().length, 1, '첫 reset은 이미 보내짐');
  const second = reset(store);
  await tick();
  assert.equal(two.resets().length, 1, '앞 reset이 끝날 때까지 두 번째는 보내지 않음');
  assert.equal(await within(first), 'failed');
  assert.equal(await within(second), 'reset');
  assert.equal(two.resets().length, 2);
  for (const k of LEARNER_KEYS) assert.equal(storage.getItem(k), null, `${k} 지움`);

  const one = resetServer(noResponse);
  const store2 = createProgressStore({ storage: browserData(), fetch: one.f, timeoutMs: 100 });
  await store2.load();
  const stuck = reset(store2);
  await tick();
  const done = store2.markDone('1-2');
  await tick();
  assert.equal(one.records().length, 0, 'reset이 끝날 때까지 기다림');
  assert.equal(await within(stuck), 'failed');
  assert.equal(await within(done), 'saved');
  assert.deepEqual(one.records().map((c) => c.body.epoch), [0]);
});

test('초기화 실패 뒤 확인 칸: confirm으로 남아 실패 문구와 다시 누를 수 있는 버튼', () => {
  assert.match(src('components/MeProgress.tsx'), /setPhase\(result === 'failed' \? 'confirm' : 'idle'\)/);
  const html = renderToStaticMarkup(
    createElement(MeProgressView, {
      state: { status: 'ready', progress: { '1-1': { seenAt: T(1), doneAt: null } }, owner: OWNER_A },
      modules: MODULES,
      lessonIds: LESSON_IDS,
      reset: { phase: 'confirm', message: resetMessage('failed') },
    }),
  );
  assert.match(html, /data-reset-phase="confirm"/);
  assert.ok(html.includes(ME_TEXT.resetFailed));
  assert.match(html, new RegExp(`>${ME_TEXT.resetConfirm}</button>`));
  assert.doesNotMatch(html, /disabled=""/);
});
