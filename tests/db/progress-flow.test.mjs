// 4단계: 레슨 진도·퀴즈 저장(CI db 잡 전용: npm run test:db, DATABASE_URL 필요, 가짜 데이터).
// 실제 가입·이관 흐름을 라우트 핸들러를 차례로 불러 확인한다(화면 검사 ②의 '가입 뒤 상태'를 DB로 재현).
// 규칙: 테스트마다 고유 아이디·고유 주소, 자기가 만든 행만 확인·정리(TRUNCATE·전체 개수 세기 금지).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { query, closeDb } from '../../lib/db.ts';
import { SESSION_COOKIE } from '../../lib/auth/session.ts';
import { idKey, ipKey } from '../../lib/auth/rate-limit.ts';
import { lessonCatalog } from '../../lib/lesson-catalog.ts';
import { moduleProgress, pickContinue } from '../../lib/progress-view.ts';
import * as signupRoute from '../../app/api/auth/signup/route.ts';
import * as profileRoute from '../../app/api/me/profile/route.ts';
import * as progressRoute from '../../app/api/me/progress/route.ts';
import * as quizRoute from '../../app/api/me/quiz/route.ts';
import * as importRoute from '../../app/api/me/import/route.ts';

const BASE = 'http://localhost:3000';
const uid = () => `tprog${randomBytes(6).toString('hex')}`.slice(0, 20);
const uaddr = () => `2001:db8:${randomBytes(6).toString('hex').match(/.{4}/g).join(':')}::4`;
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
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString();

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

test('가입 → profile GET → 설문·1-1·1-2 seen 스냅샷 import → progress·profile GET이 같은 구성·진도, 퀴즈 저장 뒤 progress·quiz GET', async () => {
  const addr = uaddr();
  usedAddrs.add(addr);
  const loginId = uid();
  createdIds.add(loginId);
  const su = await call(signupRoute.POST, '/api/auth/signup', 'POST', {
    addr,
    body: { displayName: '테스트', loginId, password: 'progress-pass-123', agreeTerms: true },
  });
  assert.equal(su.status, 201, su.text);
  assert.deepEqual(su.data.user, { loginId, displayName: '테스트' });
  const cookie = su.cookie;

  const g = await call(profileRoute.GET, '/api/me/profile', 'GET', { cookie });
  assert.equal(g.status, 200, g.text);
  assert.equal(g.data.loginId, loginId);
  assert.equal(g.data.profile, null);

  // 브라우저에 남아 있던 기록(화면 검사 ①과 같은 모양): 설문 + 1-1·1-2 seen(1-2가 더 최근)
  const survey = { level: 'beginner', ais: [{ ai: 'chatgpt', plan: 'free' }], updatedAt: ago(3) };
  const seen11 = ago(2);
  const seen12 = ago(1);
  const im = await call(importRoute.POST, '/api/me/import', 'POST', {
    cookie,
    body: {
      ticket: g.data.sessionTicket,
      epoch: g.data.progressEpoch,
      batchId: randomUUID(),
      profile: survey,
      startedAt: seen11,
      progress: [
        { lessonId: '1-1', seenAt: seen11, doneAt: null },
        { lessonId: '1-2', seenAt: seen12, doneAt: null },
      ],
      quiz: [],
    },
  });
  assert.equal(im.status, 200, im.text);

  const p2 = await call(profileRoute.GET, '/api/me/profile', 'GET', { cookie });
  assert.equal(p2.status, 200);
  assert.equal(p2.data.profile.level, 'beginner');
  assert.deepEqual(p2.data.profile.ais, survey.ais);

  const pr = await call(progressRoute.GET, '/api/me/progress', 'GET', { cookie });
  assert.equal(pr.status, 200, pr.text);
  assert.deepEqual(Object.keys(pr.data.progress).sort(), ['1-1', '1-2']);
  assert.equal(new Date(pr.data.progress['1-2'].seenAt).toISOString(), seen12);
  assert.equal(pr.data.progress['1-1'].doneAt, null);
  assert.equal(pr.data.progressEpoch, g.data.progressEpoch);

  // 화면이 쓰는 계산에 넣으면 브라우저 기록과 같은 결과(이어서 하기 1-2, 1모듈 2/전체)
  const ids = [...catalog.keys()];
  assert.equal(pickContinue({ hasSettings: true, progress: pr.data.progress, lessonIds: ids }).href, '/learn/1-2');
  const m1 = moduleProgress(ids, pr.data.progress).get(1);
  assert.equal(m1.seen, 2);
  assert.equal(m1.total, ids.filter((id) => id.startsWith('1-')).length);

  // 레슨 끝냄 + 퀴즈 저장
  const done = await call(progressRoute.POST, '/api/me/progress', 'POST', {
    cookie,
    body: { ticket: g.data.sessionTicket, epoch: pr.data.progressEpoch, lessonId: '1-1', done: true },
  });
  assert.equal(done.status, 200, done.text);
  const total = catalog.get('1-1').beginner;
  const clientId = randomUUID();
  const quiz = { clientId, lessonId: '1-1', level: 'beginner', correct: 2, total, at: ago(0) };
  const q1 = await call(quizRoute.POST, '/api/me/quiz', 'POST', {
    cookie,
    body: { ticket: g.data.sessionTicket, epoch: pr.data.progressEpoch, ...quiz },
  });
  assert.equal(q1.status, 200, q1.text);
  assert.equal(q1.data.added, true);
  // 같은 clientId 재시도는 한 번만 저장
  const q2 = await call(quizRoute.POST, '/api/me/quiz', 'POST', {
    cookie,
    body: { ticket: g.data.sessionTicket, epoch: pr.data.progressEpoch, ...quiz },
  });
  assert.equal(q2.status, 200, q2.text);
  assert.equal(q2.data.added, false);

  const pr2 = await call(progressRoute.GET, '/api/me/progress', 'GET', { cookie });
  assert.equal(pr2.status, 200);
  assert.ok(pr2.data.progress['1-1'].doneAt, '1-1 done');
  assert.ok(pr2.data.progress['1-2'].seenAt);
  assert.equal(pr2.data.progress['1-2'].doneAt, null);
  const m1b = moduleProgress(ids, pr2.data.progress).get(1);
  assert.equal(m1b.seen, 2);
  assert.equal(m1b.done, 1);

  const qz = await call(quizRoute.GET, '/api/me/quiz', 'GET', { cookie });
  assert.equal(qz.status, 200);
  const mine = qz.data.quiz.filter((r) => r.clientId === clientId);
  assert.equal(mine.length, 1);
  assert.equal(mine[0].lessonId, '1-1');
  assert.equal(mine[0].level, 'beginner');
  assert.equal(mine[0].correct, 2);
  assert.equal(mine[0].total, total);
});
