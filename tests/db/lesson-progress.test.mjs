// 4단계: 실제 가입·이관 흐름 뒤 진도·퀴즈 값(CI db 잡 전용: npm run test:db, DATABASE_URL 필요, 가짜 데이터).
// 브라우저 저장 계층(lib/learner-store.ts)으로 로그인 전 기록(설문 + 레슨 1-1·1-2 seen)을 만들고, 그 스냅샷 묶음을
// 가입 핸들러 → profile GET → import 순서로 보낸 뒤 progress·profile GET이 같은 구성·진도를 돌려주는지 본다.
// 이어서 퀴즈를 저장하고 progress·quiz GET 값을 확인한다.
// 규칙: 테스트마다 고유 아이디·고유 주소, 자기가 만든 행만 확인·정리(TRUNCATE·전체 개수 세기 금지).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { query, closeDb } from '../../lib/db.ts';
import { SESSION_COOKIE } from '../../lib/auth/session.ts';
import { idKey, ipKey } from '../../lib/auth/rate-limit.ts';
import { lessonCatalog } from '../../lib/lesson-catalog.ts';
import { createBrowserStore, splitIntoBatches } from '../../lib/learner-store.ts';
import * as signupRoute from '../../app/api/auth/signup/route.ts';
import * as profileRoute from '../../app/api/me/profile/route.ts';
import * as progressRoute from '../../app/api/me/progress/route.ts';
import * as quizRoute from '../../app/api/me/quiz/route.ts';
import * as importRoute from '../../app/api/me/import/route.ts';

const BASE = 'http://localhost:3000';
const uid = () => `tprog${randomBytes(6).toString('hex')}`.slice(0, 20);
const uaddr = () => `2001:db8:${randomBytes(6).toString('hex').match(/.{4}/g).join(':')}::4`;
const PASSWORD = 'progress-pass-123';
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

const catalog = lessonCatalog();
const ago = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();

function sidFrom(res) {
  const sc = res.headers.get('set-cookie');
  if (!sc) return undefined;
  const m = sc.match(new RegExp(`^${SESSION_COOKIE}=([^;]*)`));
  return m && m[1] ? `${SESSION_COOKIE}=${m[1]}` : null;
}

async function call(fn, url, method, { cookie, body, addr } = {}) {
  const h = { origin: BASE };
  if (body !== undefined) h['content-type'] = 'application/json';
  if (cookie) h.cookie = cookie;
  if (addr) h['x-forwarded-for'] = addr;
  const res = await fn(new Request(`${BASE}${url}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }));
  assert.equal(res.headers.get('cache-control'), 'no-store', `${method} ${url} no-store`);
  const text = await res.text();
  return { status: res.status, text, data: text ? JSON.parse(text) : null, cookie: sidFrom(res) };
}

function memStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) };
}

test('가입 → profile GET → 설문·레슨 1-1·1-2 seen 스냅샷 import → progress·profile GET이 같은 값, 퀴즈 저장 뒤 progress·quiz GET', async () => {
  // 로그인 전 브라우저 기록(서버와 같은 모양): 설문 + 1-1·1-2 seen
  const local = createBrowserStore(memStorage());
  const survey = { level: 'beginner', ais: [{ ai: 'chatgpt', plan: 'free' }, { ai: 'gemini', plan: 'free' }], updatedAt: ago(30) };
  local.writeProfile(survey);
  local.markSeen('1-1', randomUUID(), ago(20));
  local.markSeen('1-2', randomUUID(), ago(10));
  const data = local.read();
  const batches = splitIntoBatches(data);
  assert.equal(batches.length, 1);

  // 가입(응답 구조 그대로) → profile GET
  const addr = uaddr();
  usedAddrs.add(addr);
  const loginId = uid();
  createdIds.add(loginId);
  const su = await call(signupRoute.POST, '/api/auth/signup', 'POST', {
    addr,
    body: { displayName: '테스트', loginId, password: PASSWORD, agreeTerms: true },
  });
  assert.equal(su.status, 201, su.text);
  assert.deepEqual(su.data.user, { loginId, displayName: '테스트' });
  const cookie = su.cookie;
  const g = await call(profileRoute.GET, '/api/me/profile', 'GET', { cookie });
  assert.equal(g.status, 200);
  assert.equal(g.data.loginId, loginId);
  assert.equal(g.data.profile, null);
  const ticket = g.data.sessionTicket;
  const epoch = g.data.progressEpoch;

  // 스냅샷 import
  const imp = await call(importRoute.POST, '/api/me/import', 'POST', { cookie, body: { ...batches[0], ticket, epoch } });
  assert.equal(imp.status, 200, imp.text);

  // progress·profile GET: 브라우저에 있던 것과 같은 구성·진도
  const pr = await call(progressRoute.GET, '/api/me/progress', 'GET', { cookie });
  assert.equal(pr.status, 200);
  assert.deepEqual(pr.data.progress, data.progress, '진도(1-1·1-2 seen)가 그대로');
  assert.deepEqual(Object.keys(pr.data.progress).sort(), ['1-1', '1-2']);
  assert.equal(pr.data.startedAt, data.startedAt);
  assert.equal(pr.data.progressEpoch, epoch);
  const prof = await call(profileRoute.GET, '/api/me/profile', 'GET', { cookie });
  assert.deepEqual(prof.data.profile, survey, '설문 구성이 그대로');

  // 퀴즈 저장(세 문제를 다 답한 결과 하나) → quiz GET, 같은 clientId로 다시 보내도 하나
  const total = catalog.get('1-2').beginner;
  const result = { clientId: randomUUID(), lessonId: '1-2', level: 'beginner', correct: 2, total, at: ago(5) };
  const q1 = await call(quizRoute.POST, '/api/me/quiz', 'POST', { cookie, body: { ...result, ticket, epoch } });
  assert.equal(q1.status, 200, q1.text);
  assert.equal(q1.data.added, true);
  const q2 = await call(quizRoute.POST, '/api/me/quiz', 'POST', { cookie, body: { ...result, ticket, epoch } });
  assert.equal(q2.status, 200, q2.text);
  assert.equal(q2.data.added, false, '재시도는 멱등');
  const qg = await call(quizRoute.GET, '/api/me/quiz', 'GET', { cookie });
  assert.equal(qg.status, 200);
  assert.deepEqual(qg.data.quiz, [result]);
  assert.equal(qg.data.progressEpoch, epoch);

  // 레슨을 끝냄(done) 뒤 progress GET: 1-2만 doneAt, seen 값은 그대로
  const done = await call(progressRoute.POST, '/api/me/progress', 'POST', { cookie, body: { ticket, epoch, lessonId: '1-2', done: true } });
  assert.equal(done.status, 200, done.text);
  const pr2 = await call(progressRoute.GET, '/api/me/progress', 'GET', { cookie });
  assert.equal(pr2.data.progress['1-1'].seenAt, data.progress['1-1'].seenAt);
  assert.equal(pr2.data.progress['1-1'].doneAt, null);
  assert.equal(pr2.data.progress['1-2'].seenAt, data.progress['1-2'].seenAt);
  assert.equal(typeof pr2.data.progress['1-2'].doneAt, 'string');
});
