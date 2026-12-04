// 가입·로그인 직후 이관과 두 탭 겹침 검사(CI db 잡 전용: npm run test:db, DATABASE_URL 필요, 가짜 데이터).
// 실제 가입·로그인 라우트 핸들러와 /api/me/** 핸들러를 차례로 불러요. 브라우저 쪽은 lib/learner-sync.ts를
// 그대로 쓰고, fetch만 '공유 쿠키 한 개'를 쓰는 가짜로 바꿔 라우트 핸들러로 보내요.
// 규칙: 테스트마다 고유 아이디·고유 주소, 자기가 만든 행만 확인·정리(TRUNCATE·전체 개수 세기 금지).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { query, closeDb } from '../../lib/db.ts';
import { SESSION_COOKIE } from '../../lib/auth/session.ts';
import { idKey, ipKey } from '../../lib/auth/rate-limit.ts';
import { STORAGE_KEYS, beginImport, createBrowserStore, readImportPending } from '../../lib/learner-store.ts';
import { retryPendingImport, saveSurveyProfile, startAuthImport } from '../../lib/learner-sync.ts';
import * as signupRoute from '../../app/api/auth/signup/route.ts';
import * as loginRoute from '../../app/api/auth/login/route.ts';
import * as profileRoute from '../../app/api/me/profile/route.ts';
import * as progressRoute from '../../app/api/me/progress/route.ts';
import * as quizRoute from '../../app/api/me/quiz/route.ts';
import * as importRoute from '../../app/api/me/import/route.ts';

const BASE = 'http://localhost:3000';
const PASSWORD = 'sample-pass-123';
const uid = () => `tflow${randomBytes(6).toString('hex')}`.slice(0, 20);
const uaddr = () => `2001:db8:${randomBytes(6).toString('hex').match(/.{4}/g).join(':')}::3`;
const createdIds = new Set();
const usedAddrs = new Set();

after(async () => {
  try {
    if (createdIds.size) {
      await query('DELETE FROM users WHERE login_id = ANY($1)', [[...createdIds]]);
      await query('DELETE FROM login_attempts WHERE key = ANY($1)', [[...createdIds].map(idKey)]);
    }
    if (usedAddrs.size) await query('DELETE FROM login_attempts WHERE key = ANY($1)', [[...usedAddrs].map(ipKey)]);
  } finally {
    await closeDb();
  }
});

const ROUTES = {
  '/api/auth/signup': signupRoute,
  '/api/auth/login': loginRoute,
  '/api/me/profile': profileRoute,
  '/api/me/progress': progressRoute,
  '/api/me/quiz': quizRoute,
  '/api/me/import': importRoute,
};

/** 브라우저 하나: 쿠키 한 개를 여러 탭이 같이 써요(Set-Cookie가 오면 바뀜). */
function browser() {
  const addr = uaddr();
  usedAddrs.add(addr);
  const jar = { cookie: null };
  const fetch = async (url, init = {}) => {
    const mod = ROUTES[url];
    assert.ok(mod, `알 수 없는 주소 ${url}`);
    const method = init.method ?? 'GET';
    const headers = { origin: BASE, 'x-forwarded-for': addr, ...(init.headers ?? {}) };
    if (jar.cookie) headers.cookie = jar.cookie;
    const res = await mod[method](new Request(`${BASE}${url}`, { method, headers, body: init.body }));
    const sc = res.headers.get('set-cookie');
    const m = sc && sc.match(new RegExp(`^${SESSION_COOKIE}=([^;]*)`));
    if (m && m[1]) jar.cookie = `${SESSION_COOKIE}=${m[1]}`;
    return res;
  };
  const send = async (method, url, body) => {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (url.startsWith('/api/me/')) assert.equal(res.headers.get('cache-control'), 'no-store');
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null };
  };
  return { jar, fetch, send };
}

function memStorage() {
  const m = new Map();
  return { map: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) };
}

async function signup(b, loginId = uid()) {
  createdIds.add(loginId);
  const r = await b.send('POST', '/api/auth/signup', { displayName: '테스트', loginId, password: PASSWORD, agreeTerms: true });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return { loginId, body: r.data };
}
async function login(b, loginId) {
  const r = await b.send('POST', '/api/auth/login', { loginId, password: PASSWORD });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data;
}

const iso = (v) => (v === null || v === undefined ? null : new Date(v).toISOString());
async function dbState(loginId) {
  const { rows } = await query('SELECT id FROM users WHERE login_id = $1', [loginId]);
  const userId = rows[0].id;
  const one = async (sql) => (await query(sql, [userId])).rows;
  return {
    profile: (await one('SELECT level, ais, updated_at, progress_epoch, started_at FROM profiles WHERE user_id = $1')).map((r) => ({
      ...r,
      updated_at: iso(r.updated_at),
      started_at: iso(r.started_at),
    })),
    progress: (await one('SELECT lesson_id, seen_at, done_at FROM progress WHERE user_id = $1 ORDER BY lesson_id')).map((r) => ({
      lesson_id: r.lesson_id,
      seen_at: iso(r.seen_at),
      done_at: iso(r.done_at),
    })),
    quiz: await one('SELECT client_id, lesson_id, correct, total FROM quiz_results WHERE user_id = $1 ORDER BY client_id'),
    visits: await one('SELECT lesson_id, visit_id FROM progress_visits WHERE user_id = $1 ORDER BY lesson_id, visit_id'),
    receipts: await one('SELECT batch_id FROM import_receipts WHERE user_id = $1 ORDER BY batch_id'),
  };
}

const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();
const surveyProfile = (updatedAt = ago(1)) => ({ level: 'beginner', ais: [{ ai: 'claude', plan: 'free' }], updatedAt });

test('가입 → (브라우저의 설문 값) → profile GET → import: 설문 값이 계정 profile에 들어감', async () => {
  const b = browser();
  const storage = memStorage();
  // 로그인 전 설문: profile GET이 401이라 브라우저에 저장
  const p = surveyProfile();
  assert.equal(await saveSurveyProfile(p, { storage, fetch: b.fetch }), 'browser');
  createBrowserStore(storage).markSeen('1-1', randomUUID(), ago(1));

  const { loginId, body } = await signup(b);
  assert.deepEqual(Object.keys(body.user).sort(), ['displayName', 'loginId']);
  const importing = startAuthImport(body, { storage, fetch: b.fetch });
  assert.equal(readImportPending(storage).owner.loginId, loginId, '응답 직후 owner 고정');
  assert.equal(await importing, 'done');

  const g = await b.send('GET', '/api/me/profile');
  assert.equal(g.status, 200);
  assert.equal(g.data.loginId, loginId);
  assert.deepEqual(g.data.profile, { level: p.level, ais: p.ais, updatedAt: iso(p.updatedAt) });
  const prog = await b.send('GET', '/api/me/progress');
  assert.ok(prog.data.progress['1-1']?.seenAt, '진도도 옮겨짐');
  assert.equal(readImportPending(storage), null);
  assert.equal(storage.map.has(STORAGE_KEYS.profile), false, '옮긴 프로필은 브라우저에서 지움');

  // 로그인 상태의 설문 저장은 계정으로(티켓을 붙인 PUT)
  const p2 = { ...surveyProfile(new Date().toISOString()), level: 'intermediate' };
  assert.equal(await saveSurveyProfile(p2, { storage, fetch: b.fetch }), 'server');
  assert.equal((await b.send('GET', '/api/me/profile')).data.profile.level, 'intermediate');
  assert.equal(storage.map.has(STORAGE_KEYS.profile), false);
});

test('두 탭 겹침: A 로그인 → A ticket 받음 → B 로그인(쿠키 B) → A ticket의 import·PUT·progress·quiz는 409, A·B 변화 없음', async () => {
  const setup = browser();
  const { loginId: idA } = await signup(setup);
  const { loginId: idB } = await signup(setup);

  const b = browser(); // 두 탭이 같이 쓰는 브라우저
  await login(b, idA);
  const ga = await b.send('GET', '/api/me/profile');
  assert.equal(ga.data.loginId, idA);
  const ticketA = ga.data.sessionTicket;
  assert.equal(ga.data.progressEpoch, 0);

  await login(b, idB); // 다른 탭에서 B 로그인 → 공유 쿠키가 B로 바뀜
  const gb = await b.send('GET', '/api/me/profile');
  assert.equal(gb.data.loginId, idB);
  assert.equal(gb.data.progressEpoch, 0, '두 계정 epoch 같음');
  assert.notEqual(gb.data.sessionTicket, ticketA);

  const beforeA = await dbState(idA);
  const beforeB = await dbState(idB);

  const imp = await b.send('POST', '/api/me/import', {
    ticket: ticketA,
    batchId: randomUUID(),
    epoch: 0,
    profile: surveyProfile(),
    startedAt: ago(2),
    progress: [{ lessonId: '1-1', seenAt: ago(1), doneAt: ago(1) }],
    quiz: [],
  });
  assert.equal(imp.status, 409);
  assert.equal(imp.data.error, 'account_mismatch');

  const put = await b.send('PUT', '/api/me/profile', { ticket: ticketA, profile: surveyProfile(new Date().toISOString()) });
  assert.deepEqual([put.status, put.data.error], [409, 'account_mismatch']);
  const seen = await b.send('POST', '/api/me/progress', { ticket: ticketA, lessonId: '1-1', seen: true, visitId: randomUUID(), epoch: 0 });
  assert.deepEqual([seen.status, seen.data.error], [409, 'account_mismatch']);
  const done = await b.send('POST', '/api/me/progress', { ticket: ticketA, lessonId: '1-2', done: true, epoch: 0 });
  assert.deepEqual([done.status, done.data.error], [409, 'account_mismatch']);
  const quiz = await b.send('POST', '/api/me/quiz', {
    ticket: ticketA,
    epoch: 0,
    clientId: randomUUID(),
    lessonId: '1-1',
    level: 'beginner0',
    correct: 0,
    total: 1,
    at: ago(1),
  });
  assert.deepEqual([quiz.status, quiz.data.error], [409, 'account_mismatch']);

  assert.deepEqual(await dbState(idA), beforeA, 'A 계정 변화 없음');
  assert.deepEqual(await dbState(idB), beforeB, 'B 계정 변화 없음');
});

test('두 탭 겹침(브라우저 코드): A 탭이 ticket을 채운 뒤 B 로그인 → A의 이관 재시도는 B로 가지 않고 기록을 지움', async () => {
  const setup = browser();
  const { loginId: idA } = await signup(setup);
  const { loginId: idB } = await signup(setup);
  const b = browser();
  const storage = memStorage();
  createBrowserStore(storage).markSeen('1-3', randomUUID(), ago(1));

  // A 로그인 응답 → 스냅샷(owner A). 이관은 아직 보내지 않은 상태로 B가 로그인
  const bodyA = await login(b, idA);
  beginImport(bodyA.user.loginId, { storage });
  await login(b, idB);
  const beforeB = await dbState(idB);
  assert.equal(await retryPendingImport({ storage, fetch: b.fetch }), 'owner-mismatch');
  assert.equal(readImportPending(storage), null);
  assert.deepEqual(createBrowserStore(storage).read().progress, {});
  assert.deepEqual(await dbState(idB), beforeB, 'B 계정에 A 기록이 들어가지 않음');
});
