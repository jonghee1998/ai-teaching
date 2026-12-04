// 로그인·가입·복구 직후 이관, 재시도 판정, 설문 저장, 로그아웃·탈퇴 정리(lib/learner-sync.ts) 검사
// — 브라우저·DB 없이(가짜 저장소·가짜 fetch). 화면 파일은 소스 구조로 확인해요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  STORAGE_KEYS,
  beginImport,
  createBrowserStore,
  createServerStore,
  readImportPending,
  runImport,
  splitIntoBatches,
} from '../lib/learner-store.ts';
import {
  IMPORT_WAIT_MS,
  authLoginId,
  retryPendingImport,
  saveSurveyProfile,
  settleWithin,
  signOutAndClear,
  startAuthImport,
  waitThenGo,
} from '../lib/learner-sync.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// ---------- 가짜 저장소·fetch ----------
function memStorage() {
  const m = new Map();
  return {
    map: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    get: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null),
  };
}
function jsonRes(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}
function fakeFetch(route) {
  const calls = [];
  const fn = async (url, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, method: init.method, body });
    const [status, out] = await route(init.method, url, body, calls.length);
    return jsonRes(status, out);
  };
  fn.calls = calls;
  return fn;
}
function gate() {
  let open;
  const p = new Promise((r) => (open = r));
  return { wait: () => p, open };
}
const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(cond) {
  for (let i = 0; i < 200 && !cond(); i++) await tick();
  assert.ok(cond(), '조건을 기다리다 시간 초과');
}

const TA = 'a'.repeat(64);
const TA2 = 'c'.repeat(64);
const TB = 'b'.repeat(64);
const prof = (loginId, sessionTicket, progressEpoch = 0) => [200, { profile: null, progressEpoch, startedAt: null, loginId, sessionTicket }];

let n = 0;
const seqId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const T = (d) => new Date(Date.UTC(2026, 0, d)).toISOString();
const profile = (level, updatedAt) => ({ level, ais: [{ ai: 'claude', plan: 'free' }], updatedAt });
const quiz = (clientId) => ({ clientId, lessonId: '1-1', level: 'beginner0', correct: 1, total: 2, at: T(2) });

function seed(s, quizId = seqId()) {
  const st = createBrowserStore(s);
  st.writeProfile(profile('intermediate', T(2)));
  st.markSeen('1-1', 'a', T(1));
  st.markDone('1-1', T(1));
  st.markSeen('1-2', 'b', T(2));
  st.addQuiz(quiz(quizId));
  return st;
}
function seeded() {
  const s = memStorage();
  return { s, st: seed(s) };
}
const learnerKeys = (s) =>
  [STORAGE_KEYS.progress, STORAGE_KEYS.quiz, STORAGE_KEYS.startedAt, STORAGE_KEYS.visits, STORAGE_KEYS.importPending].filter((k) => s.map.has(k));
const imports = (f) => f.calls.filter((c) => c.url === '/api/me/import');

// ---------- 세 경로의 이관 시작 ----------
const BODIES = {
  login: { user: { loginId: 'tester1', displayName: '테스트' } },
  signup: { user: { loginId: 'tester1', displayName: '테스트' }, recoveryCode: 'XXXX-XXXX' },
  recover: { user: { loginId: 'tester1', displayName: '테스트' }, recoveryCode: 'XXXX-XXXX' },
};

for (const [kind, body] of Object.entries(BODIES)) {
  test(`이관 시작(${kind}): 응답 user.loginId로 첫 await 전에 owner 고정, profile loginId가 같으면 그 ticket·epoch로 보냄`, async () => {
    const { s } = seeded();
    let atFirstFetch;
    const f = fakeFetch((method, url, b) => {
      if (atFirstFetch === undefined) atFirstFetch = s.get(STORAGE_KEYS.importPending);
      if (url === '/api/me/profile') return prof('tester1', TA, 3);
      return [200, { batchId: b.batchId }];
    });
    const p = startAuthImport(body, { storage: s, fetch: f });
    const snap = s.get(STORAGE_KEYS.importPending);
    assert.deepEqual(snap.owner, { loginId: 'tester1', ticket: null }, '동기 구간에서 owner 고정');
    assert.equal(snap.epoch, null);
    assert.equal(await p, 'done');
    assert.deepEqual(atFirstFetch.owner, { loginId: 'tester1', ticket: null });
    assert.equal(f.calls[0].url, '/api/me/profile', '먼저 profile GET');
    const sent = imports(f);
    assert.ok(sent.length >= 1);
    assert.ok(sent.every((c) => c.body.ticket === TA && c.body.epoch === 3));
    assert.equal(readImportPending(s), null);
    const left = createBrowserStore(s).read();
    assert.deepEqual([left.profile, left.progress, left.quiz, left.startedAt], [null, {}, [], null], '옮긴 기록은 지움');
  });
}

test('응답 본문에 user.loginId가 없으면 이관하지 않음', async () => {
  const { s } = seeded();
  const f = fakeFetch(() => [200, {}]);
  assert.equal(authLoginId({ user: { displayName: 'x' } }), null);
  assert.equal(authLoginId(null), null);
  assert.equal(await startAuthImport({ ok: true }, { storage: s, fetch: f }), 'logged-out');
  assert.equal(f.calls.length, 0);
  assert.equal(readImportPending(s), null);
});

// ---------- 실패 후 이동 ----------
test('이관이 정해진 시간 안에 안 끝나면 그대로 이동하고, 남은 묶음은 지우지 않음', async () => {
  const { s } = seeded();
  const g = gate();
  const f = fakeFetch(async (method, url) => {
    if (url === '/api/me/profile') return prof('tester1', TA);
    await g.wait();
    return [500, { error: 'x' }];
  });
  let went = 0;
  const importing = startAuthImport(BODIES.login, { storage: s, fetch: f });
  await waitThenGo(importing, () => went++, 20);
  assert.equal(went, 1, '이관을 기다리지 않고 이동');
  assert.ok(readImportPending(s), '스냅샷은 남아 다음 페이지에서 재시도');
  g.open();
  assert.equal(await importing, 'retry-later');
  assert.ok(readImportPending(s).batches.length > 0);
  assert.equal(createBrowserStore(s).read().progress['1-1'].doneAt, T(1), '실패하면 브라우저 값 유지');
  // 이관 약속이 실패해도 이동은 해요
  let went2 = 0;
  await waitThenGo(Promise.reject(new Error('x')), () => went2++, IMPORT_WAIT_MS);
  assert.equal(went2, 1);
  assert.equal(await settleWithin(new Promise(() => {}), 5), 'timeout');
  assert.equal(await settleWithin(Promise.resolve('done'), 1000), 'done');
});

// ---------- 재시도 판정 ----------
test('재시도: 같은 loginId면 새 sessionTicket으로 ticket만 갈아 끼우고 epoch·batchId·내용은 그대로', async () => {
  const { s } = seeded();
  const batches = splitIntoBatches(createBrowserStore(s).read(), { maxBytes: 600 });
  assert.ok(batches.length >= 2);
  s.setItem(STORAGE_KEYS.importPending, JSON.stringify({ owner: { loginId: 'tester1', ticket: TA }, epoch: 2, batches }));
  const f = fakeFetch((method, url) => (url === '/api/me/profile' ? prof('tester1', TA2, 7) : [200, {}]));
  assert.equal(await retryPendingImport({ storage: s, fetch: f }), 'done');
  const sent = imports(f);
  assert.deepEqual(sent.map((c) => c.body.batchId), batches.map((b) => b.batchId));
  for (const [i, c] of sent.entries()) {
    assert.equal(c.body.ticket, TA2, '새 ticket');
    assert.equal(c.body.epoch, 2, 'epoch는 처음 값 그대로');
    const { ticket, epoch, ...content } = c.body;
    assert.deepEqual(content, JSON.parse(JSON.stringify(batches[i])), '같은 내용');
  }
});

test('재시도: epoch가 비어 있을 때만 profile GET의 progressEpoch로 채움, 대기 스냅샷이 없으면 요청 없음', async () => {
  const { s } = seeded();
  beginImport('tester1', { storage: s });
  const f0 = fakeFetch(() => {
    throw new Error('profile GET 실패');
  });
  assert.equal(await retryPendingImport({ storage: s, fetch: f0 }), 'logged-out');
  assert.equal(readImportPending(s).epoch, null);
  const f = fakeFetch((method, url) => (url === '/api/me/profile' ? prof('tester1', TA, 4) : [200, {}]));
  assert.equal(await retryPendingImport({ storage: s, fetch: f }), 'done');
  assert.ok(imports(f).every((c) => c.body.epoch === 4 && c.body.ticket === TA));

  const empty = memStorage();
  const f2 = fakeFetch(() => [200, {}]);
  assert.equal(await retryPendingImport({ storage: empty, fetch: f2 }), 'done');
  assert.equal(f2.calls.length, 0, '대기 스냅샷이 없으면 profile GET도 안 함');
});

test('재시도: profile GET loginId가 다르면(다른 계정 로그인) 보내지 않고 남은 미이관 기록·pending을 지움', async () => {
  const { s } = seeded();
  beginImport('tester1', { storage: s });
  const f = fakeFetch((method, url) => (url === '/api/me/profile' ? prof('tester2', TB) : [200, {}]));
  assert.equal(await retryPendingImport({ storage: s, fetch: f }), 'owner-mismatch');
  assert.equal(imports(f).length, 0);
  assert.deepEqual(learnerKeys(s), []);
});

// ---------- A 로그인 뒤 profile GET 실패 → B 로그인 ----------
test('A 로그인 뒤 profile GET 실패 → B 로그인: A 스냅샷·브라우저 기록이 지워지고 B로 import가 가지 않음', async () => {
  const { s } = seeded();
  const fa = fakeFetch(() => [500, { error: 'x' }]);
  assert.equal(await startAuthImport({ user: { loginId: 'tester1' } }, { storage: s, fetch: fa }), 'logged-out');
  assert.deepEqual(readImportPending(s).owner, { loginId: 'tester1', ticket: null }, '스냅샷 owner는 A로 남음');
  assert.equal(imports(fa).length, 0);

  const fb = fakeFetch((method, url) => (url === '/api/me/profile' ? prof('tester2', TB) : [200, {}]));
  const p = startAuthImport({ user: { loginId: 'tester2' } }, { storage: s, fetch: fb });
  // B 응답을 받은 그 자리(동기 구간)에서 이미 지워져 있어요
  assert.equal(readImportPending(s), null);
  assert.deepEqual(learnerKeys(s), []);
  await p;
  assert.equal(imports(fb).length, 0, 'B 계정으로 import 요청 없음');
  assert.deepEqual(learnerKeys(s), []);
});

// ---------- 지연된 200·409 ----------
test('지연된 200: 응답이 왔을 때 pending owner가 다른 계정으로 바뀌었으면 아무것도 안 지움', async () => {
  const { s } = seeded();
  const g = gate();
  const f = fakeFetch(async (method, url) => {
    if (url === '/api/me/profile') return prof('tester1', TA);
    await g.wait();
    return [200, {}];
  });
  const p = startAuthImport({ user: { loginId: 'tester1' } }, { storage: s, fetch: f });
  await until(() => imports(f).length === 1);
  // 다른 탭: B로 로그인 → A의 미이관 기록을 지우고, B가 같은 값의 새 기록을 남기고 B 스냅샷
  beginImport('tester2', { storage: s });
  const qid = imports(f)[0].body.quiz[0].clientId;
  seed(s, qid);
  beginImport('tester2', { storage: s });
  const before = JSON.stringify([...s.map.entries()]);
  g.open();
  assert.equal(await p, 'owner-changed');
  assert.equal(JSON.stringify([...s.map.entries()]), before, 'B의 기록·스냅샷 그대로');
  assert.equal(readImportPending(s).owner.loginId, 'tester2');
  assert.equal(imports(f).length, 1, '남은 묶음도 보내지 않음');
});

test('지연된 200: 같은 아이디라도 pending ticket이 바뀌었으면(다른 세션) 아무것도 안 지움', async () => {
  const { s } = seeded();
  const g = gate();
  const f = fakeFetch(async (method, url) => {
    if (url === '/api/me/profile') return prof('tester1', TA);
    await g.wait();
    return [200, {}];
  });
  beginImport('tester1', { storage: s });
  const p = runImport({ storage: s, fetch: f });
  await until(() => imports(f).length === 1);
  const pend = readImportPending(s);
  pend.owner.ticket = TA2;
  s.setItem(STORAGE_KEYS.importPending, JSON.stringify(pend));
  const before = JSON.stringify([...s.map.entries()]);
  g.open();
  assert.equal(await p, 'owner-changed');
  assert.equal(JSON.stringify([...s.map.entries()]), before);
});

test('409 account_mismatch(이관): 아무것도 안 지움', async () => {
  const { s } = seeded();
  const f = fakeFetch((method, url) => (url === '/api/me/profile' ? prof('tester1', TA) : [409, { error: 'account_mismatch' }]));
  const p = startAuthImport(BODIES.login, { storage: s, fetch: f });
  const before = JSON.stringify([...s.map.entries()]);
  assert.equal(await p, 'account-mismatch');
  const after = JSON.parse(JSON.stringify([...s.map.entries()]));
  // ticket이 채워진 것 말고는 그대로
  const pend = readImportPending(s);
  assert.equal(pend.owner.ticket, TA);
  const strip = (entries) => entries.filter(([k]) => k !== STORAGE_KEYS.importPending);
  assert.deepEqual(strip(after), strip(JSON.parse(before)));
  assert.deepEqual(pend.batches, JSON.parse(new Map(JSON.parse(before)).get(STORAGE_KEYS.importPending)).batches);
});

// ---------- 설문 저장(일반 쓰기) ----------
test('설문 저장: 로그인 전(401)이면 브라우저, 로그인 상태면 세션 티켓을 붙여 계정에', async () => {
  const s = memStorage();
  const p = profile('beginner', T(3));
  const out = fakeFetch(() => [401, { error: 'x' }]);
  assert.equal(await saveSurveyProfile(p, { storage: s, fetch: out }), 'browser');
  assert.deepEqual(createBrowserStore(s).readProfile(), p);

  const s2 = memStorage();
  const inn = fakeFetch((method, url, body) => (method === 'GET' ? prof('tester1', TA) : [200, { profile: body.profile }]));
  assert.equal(await saveSurveyProfile(p, { storage: s2, fetch: inn }), 'server');
  const put = inn.calls.find((c) => c.method === 'PUT');
  assert.equal(put.url, '/api/me/profile');
  assert.equal(put.body.ticket, TA);
  assert.deepEqual(put.body.profile, p);
  assert.equal(s2.map.size, 0, '로그인 상태면 브라우저에 쓰지 않음');
});

test('일반 쓰기 409 account_mismatch: 이 쓰기와 대기 중 쓰기는 버리고 브라우저로 옮기지 않음', async () => {
  const s = memStorage();
  const g = gate();
  const f = fakeFetch(async (method, url) => {
    if (method === 'GET') return prof('tester1', TA);
    await g.wait();
    return [409, { error: 'account_mismatch' }];
  });
  const server = createServerStore({ fetch: f });
  const saving = saveSurveyProfile(profile('beginner', T(3)), { storage: s, server });
  await until(() => f.calls.some((c) => c.method === 'PUT'));
  const w1 = server.markDone('1-1');
  const w2 = server.addQuiz(quiz(seqId()));
  g.open();
  assert.equal(await saving, 'account-mismatch');
  assert.deepEqual([(await w1).reason, (await w2).reason], ['dropped', 'dropped']);
  assert.equal(f.calls.filter((c) => c.method === 'POST').length, 0, '대기 중 쓰기는 보내지 않음');
  assert.equal(s.map.size, 0, '브라우저에 프로필·진도·퀴즈를 쓰지 않음');
  assert.equal(f.calls.filter((c) => c.method === 'GET').length, 2, '상태를 다시 읽음');
});

// ---------- 로그아웃·탈퇴 정리 ----------
test('로그아웃·탈퇴: 200 뒤에만 브라우저 학습 기록을 지우고, 실패 응답·네트워크 오류면 남김(프로필은 남김)', async () => {
  for (const status of [500, 401, 429]) {
    const { s } = seeded();
    beginImport('tester1', { storage: s });
    const before = JSON.stringify([...s.map.entries()]);
    const r = await signOutAndClear(async () => ({ status, body: null }), s);
    assert.equal(r.status, status);
    assert.equal(JSON.stringify([...s.map.entries()]), before, `${status}면 그대로`);
  }
  {
    const { s } = seeded();
    const before = JSON.stringify([...s.map.entries()]);
    await assert.rejects(signOutAndClear(async () => { throw new Error('network'); }, s));
    assert.equal(JSON.stringify([...s.map.entries()]), before, '네트워크 오류면 그대로');
  }
  {
    const { s } = seeded();
    beginImport('tester1', { storage: s });
    let clearedBeforeReturn;
    const r = await signOutAndClear(async () => ({ status: 200, body: { ok: true } }), s);
    clearedBeforeReturn = learnerKeys(s);
    assert.equal(r.status, 200);
    assert.deepEqual(clearedBeforeReturn, []);
    assert.ok(s.map.has(STORAGE_KEYS.profile), '프로필은 남김');
  }
});

test('MeActions: 로그아웃·탈퇴 모두 signOutAndClear로 보내고, 성공하면 그 뒤에 이동', () => {
  const src = read('app/me/MeActions.tsx');
  assert.match(src, /signOutAndClear\(\(\) => postJson\('\/api\/auth\/logout', \{\}\)\)/);
  assert.match(src, /signOutAndClear\(\(\) => sendJson\('DELETE', '\/api\/auth\/me', \{ password \}\)\)/);
  assert.doesNotMatch(src, /clearLearnerBrowserData/, '지우기는 signOutAndClear 한 곳에서(200일 때만)');
});

// ---------- 화면 연결(소스 구조) ----------
test('로그인·가입·복구 화면: 성공 분기의 첫 줄에서 startAuthImport(res.body), 이동은 waitThenGo 뒤', () => {
  const cases = [
    ['app/login/LoginForm.tsx', 200],
    ['app/signup/SignupForm.tsx', 201],
    ['app/recover/RecoverForm.tsx', 200],
  ];
  for (const [f, status] of cases) {
    const src = read(f);
    const m = src.match(new RegExp(`if \\(res\\.status === ${status}\\) \\{\\n\\s*([^\\n]+)`));
    assert.ok(m, f);
    assert.match(m[1], /startAuthImport\(res\.body\);$/, `${f}: 응답 직후 어떤 await보다 먼저`);
    assert.match(src, /waitThenGo\(/, f);
    assert.match(src, /IMPORT_WAIT_MS/, f);
  }
  const login = read('app/login/LoginForm.tsx');
  assert.match(login, /await waitThenGo\(importing, \(\) => window\.location\.assign\(safeNext\(next\)\), IMPORT_WAIT_MS\)/);
  for (const f of ['app/signup/SignupForm.tsx', 'app/recover/RecoverForm.tsx']) {
    const src = read(f);
    assert.match(src, /waitThenGo\(importing\.current, \(\) => window\.location\.assign\(target\), IMPORT_WAIT_MS\)/, f);
    assert.match(src, /setFlow\(\(f\) => onSuccess\(f, res\.body\?\.recoveryCode, next\)\)/, `${f}: 복구 코드 확인 단계 유지`);
  }
});

test('페이지 로드 재시도는 레이아웃의 클라이언트 컴포넌트(ImportRetry)가 하고 서버 세션 코드를 쓰지 않음', () => {
  const layout = read('app/layout.tsx');
  assert.match(layout, /<ImportRetry \/>/);
  const comp = read('components/ImportRetry.tsx');
  assert.match(comp, /^'use client';/);
  assert.match(comp, /retryPendingImport\(\)/);
  const sync = read('lib/learner-sync.ts');
  assert.doesNotMatch(sync, /server-session|lib\/db|auth\/session|next\/headers/);
});

test('설문 완료: 저장 뒤 surveyHref(첫 레슨)로 이동, 완료 링크(a.btn) 유지', () => {
  const src = read('app/start/StartSurvey.tsx');
  assert.match(src, /saveSurveyProfile\(\{ level, ais: profile\.ais, updatedAt: new Date\(\)\.toISOString\(\) \}\)/);
  assert.match(src, /waitThenGo\(saving\$, \(\) => window\.location\.assign\(href\), SAVE_WAIT_MS\)/);
  assert.match(src, /<Link className="btn" href=\{href\} onClick=\{finish\}/);
});
