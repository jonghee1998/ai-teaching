// 4단계: 레슨 진도·퀴즈 채점과 홈·목차·내 정보 진도.
// - 퀴즈: 고르면 채점, 레슨·수준이 바뀌면 초기화, 세 답일 때만 한 번 저장(같은 clientId)
// - seen/done 판정: 첫 렌더·복원 스크롤·짧은 화면은 done 아님, 입력 뒤 끝 표시가 보이게 되면 한 번
// - 이어서 하기 대상(안 본 상태·설정 없음 포함), 모듈별 'n/전체'
// - 진도 저장소: 로그인 전 브라우저, 로그인 뒤 epoch·세션 티켓을 붙여 POST, 409·401이면 버리고 다시 읽기, 저장 막힘
// - 내 정보 진도 칸: 가짜 /api/me/progress 응답(1-1·1-2 seen, 1-1 done)으로 1장 진도 렌더
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  INITIAL_DONE_GATE,
  USER_INPUT_EVENTS,
  answerQuiz,
  attemptFor,
  initialQuiz,
  moduleProgress,
  pickContinue,
  progressText,
  quizComplete,
  quizKey,
  quizScore,
  shouldSaveQuiz,
  stepDoneGate,
  syncQuiz,
} from '../lib/progress-view.ts';
import { createProgressStore } from '../lib/progress-store.ts';
import { createSettingsStore } from '../lib/learner-settings-store.ts';
import { STORAGE_KEYS } from '../lib/learner-store.ts';
import { MeProgressView, fetchMeProgress } from '../components/MeProgress.ts';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const src = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const LESSON_IDS = fs
  .readdirSync(path.join(ROOT, 'content/lessons'))
  .flatMap((d) => fs.readdirSync(path.join(ROOT, 'content/lessons', d)))
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.slice(0, -5));
const MODULE1_TOTAL = LESSON_IDS.filter((id) => id.startsWith('1-')).length;
const T = (d) => new Date(Date.UTC(2026, 0, d)).toISOString();

// ---------- 퀴즈 ----------

test('퀴즈: 고르면 바로 채점, 한 번 고른 문제는 바뀌지 않음', () => {
  const key = quizKey('1-1', 'beginner');
  let s = initialQuiz(key, 3);
  s = answerQuiz(s, 0, 2);
  assert.deepEqual(s.answers, [2, null, null]);
  assert.equal(quizScore(s, [2, 0, 1]), 1);
  const again = answerQuiz(s, 0, 1);
  assert.equal(again, s, '이미 답한 문제는 그대로');
  assert.equal(answerQuiz(s, 5, 0), s, '범위 밖 문제는 그대로');
  s = answerQuiz(s, 1, 3);
  assert.equal(quizScore(s, [2, 0, 1]), 1);
  assert.equal(quizComplete(s), false);
  s = answerQuiz(s, 2, 1);
  assert.equal(quizComplete(s), true);
  assert.equal(quizScore(s, [2, 0, 1]), 2);
});

test('퀴즈: 레슨·수준이 바뀌면 답 상태 초기화', () => {
  let s = initialQuiz(quizKey('1-1', 'beginner'), 3);
  s = answerQuiz(answerQuiz(s, 0, 1), 1, 1);
  assert.equal(syncQuiz(s, quizKey('1-1', 'beginner'), 3), s, '같은 key면 그대로');
  const lv = syncQuiz(s, quizKey('1-1', 'advanced'), 3);
  assert.deepEqual(lv.answers, [null, null, null], '수준이 바뀌면 처음으로');
  const ls = syncQuiz(s, quizKey('1-2', 'beginner'), 3);
  assert.deepEqual(ls.answers, [null, null, null], '레슨이 바뀌면 처음으로');
  assert.equal(ls.key, '1-2:beginner');
});

test('퀴즈: 세 문제를 다 답했을 때만 한 번 저장, 같은 시도는 같은 clientId', () => {
  let n = 0;
  const newId = () => `id-${++n}`;
  const key = quizKey('1-1', 'beginner');
  let a = attemptFor(null, key, newId);
  let s = initialQuiz(key, 3);
  const saves = [];
  const render = () => {
    // 컴포넌트가 렌더마다 하는 일(ref에 고정된 시도 → 저장할지 판단)
    a = attemptFor(a, s.key, newId);
    if (shouldSaveQuiz(a, s)) {
      a.sent = true;
      saves.push(a.clientId);
    }
  };
  render();
  s = answerQuiz(s, 0, 0);
  render();
  s = answerQuiz(s, 1, 0);
  render();
  assert.deepEqual(saves, [], '두 문제까지는 저장 안 함');
  s = answerQuiz(s, 2, 0);
  render();
  render();
  render();
  assert.deepEqual(saves, ['id-1'], '세 답이면 한 번만(재렌더에도)');
  // 재시도(전송 실패로 sent를 풂)는 같은 clientId
  a.sent = false;
  render();
  assert.deepEqual(saves, ['id-1', 'id-1']);
  // 수준이 바뀌면 새 시도(새 clientId), 다시 세 답이어야 저장
  s = syncQuiz(s, quizKey('1-1', 'advanced'), 3);
  render();
  assert.equal(a.clientId, 'id-2');
  assert.equal(saves.length, 2);
});

test('퀴즈 화면: 저장은 live일 때만, clientId는 ref, fallback 본문은 live 아님', () => {
  const quiz = src('app/learn/[lesson]/LessonQuiz.tsx');
  assert.match(quiz, /useRef<QuizAttempt \| null>/);
  assert.match(quiz, /attemptFor\(attempt\.current, key, newUuid\)/);
  assert.match(quiz, /shouldSaveQuiz\(a, state\)/);
  const body = src('app/learn/[lesson]/LessonBody.tsx');
  assert.match(body, /live = false/);
  assert.match(body, /<LessonQuiz/);
  assert.doesNotMatch(body, /<details>/, '정답 펼치기(details)는 바로 채점으로 바뀜');
  const fromQuery = src('app/learn/[lesson]/LessonFromQuery.tsx');
  assert.match(fromQuery, /<LessonBody \{\.\.\.props\} level=\{level\} profile=\{profile\} live \/>/);
  const page = src('app/learn/[lesson]/page.tsx');
  assert.match(page, /fallback=\{<LessonBody \{\.\.\.shared\} level=\{DEFAULT_LEVEL\} profile=\{null\} \/>\}/);
});

// ---------- seen/done ----------

test('done 판정: 첫 렌더에 끝 표시가 보여도(짧은 화면) done 아님', () => {
  let r = stepDoneGate(INITIAL_DONE_GATE, { type: 'visible', visible: true });
  assert.equal(r.fire, false);
  // 그다음 입력이 있어도 '보임'이 그대로면 기록 안 함(버튼으로)
  r = stepDoneGate(r.state, { type: 'input' });
  assert.equal(r.fire, false);
  r = stepDoneGate(r.state, { type: 'visible', visible: true });
  assert.equal(r.fire, false);
});

test('done 판정: 뒤로 가기 스크롤 복원(입력 없이 보임)은 done 아님', () => {
  let r = stepDoneGate(INITIAL_DONE_GATE, { type: 'visible', visible: false });
  r = stepDoneGate(r.state, { type: 'visible', visible: true }); // 복원 스크롤로 끝이 보임
  assert.equal(r.fire, false);
  r = stepDoneGate(r.state, { type: 'visible', visible: false });
  assert.equal(r.fire, false);
});

test('done 판정: 입력 뒤 끝 표시가 보이게 되면 한 번만', () => {
  let r = stepDoneGate(INITIAL_DONE_GATE, { type: 'visible', visible: false });
  r = stepDoneGate(r.state, { type: 'input' });
  r = stepDoneGate(r.state, { type: 'visible', visible: true });
  assert.equal(r.fire, true);
  r = stepDoneGate(r.state, { type: 'visible', visible: false });
  r = stepDoneGate(r.state, { type: 'visible', visible: true });
  assert.equal(r.fire, false, '두 번째는 기록 안 함');
  assert.ok(!USER_INPUT_EVENTS.includes('scroll'), 'scroll 이벤트만으로는 입력이 아님');
  for (const ev of ['wheel', 'touchstart', 'keydown']) assert.ok(USER_INPUT_EVENTS.includes(ev));
});

test('seen 기록: 실제 레슨(LessonFromQuery)에서만, 레슨당 한 번, visitId는 ref', () => {
  const tracker = src('app/learn/[lesson]/LessonTracker.tsx');
  assert.match(tracker, /visit\.current = \{ lessonId, id: newUuid\(\) \}/);
  assert.match(tracker, /if \(seenFor\.current === lessonId/);
  assert.match(tracker, /store\.markSeen\(lessonId, visit\.current\.id\)/);
  assert.match(tracker, /stepDoneGate/);
  assert.match(src('app/learn/[lesson]/LessonFromQuery.tsx'), /<LessonTracker lessonId=\{props\.lesson\.id\}/);
  assert.doesNotMatch(src('app/learn/[lesson]/page.tsx'), /LessonTracker/, 'fallback 쪽(page)에는 없음');
  assert.doesNotMatch(src('app/learn/[lesson]/LessonBody.tsx'), /LessonTracker|markSeen/);
});

// ---------- 이어서 하기·모듈 진도 ----------

test('이어서 하기: 설정 없으면 시작하기, 안 봤으면 첫 레슨, 봤으면 가장 최근 seenAt', () => {
  assert.deepEqual(pickContinue({ hasSettings: false, progress: {}, lessonIds: LESSON_IDS }), { kind: 'start', href: '/start' });
  assert.deepEqual(
    pickContinue({ hasSettings: false, progress: { '1-2': { seenAt: T(2), doneAt: null } }, lessonIds: LESSON_IDS }).kind,
    'start',
    '설정이 없으면 기록이 있어도 시작하기',
  );
  const fresh = pickContinue({ hasSettings: true, progress: {}, lessonIds: LESSON_IDS });
  assert.equal(fresh.href, '/learn/1-1');
  assert.equal(fresh.fresh, true);
  const seen = {
    '1-1': { seenAt: T(1), doneAt: T(1) },
    '1-2': { seenAt: T(3), doneAt: null },
    '2-1': { seenAt: T(2), doneAt: null },
  };
  const c = pickContinue({ hasSettings: true, progress: seen, lessonIds: LESSON_IDS });
  assert.equal(c.href, '/learn/1-2');
  assert.equal(c.fresh, false);
  // 목록에 없는 레슨 기록은 무시
  const ghost = pickContinue({ hasSettings: true, progress: { '9-9': { seenAt: T(9), doneAt: null } }, lessonIds: LESSON_IDS });
  assert.equal(ghost.href, '/learn/1-1');
});

test('모듈 진도: 본 레슨 수 / 전체, 끝낸 수', () => {
  const m = moduleProgress(LESSON_IDS, {
    '1-1': { seenAt: T(1), doneAt: T(1) },
    '1-2': { seenAt: T(2), doneAt: null },
    '9-9': { seenAt: T(2), doneAt: null },
  });
  const m1 = m.get(1);
  assert.deepEqual(m1, { seen: 2, done: 1, total: MODULE1_TOTAL });
  assert.equal(progressText(m1), `2/${MODULE1_TOTAL}`);
  assert.equal(progressText(m.get(2)), `0/${LESSON_IDS.filter((id) => id.startsWith('2-')).length}`);
  assert.equal(m.has(9), false);
});

// ---------- 진도 저장소 ----------

function memoryStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

const TICKET = 'a'.repeat(64);
const jsonRes = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function fakeServer({ loggedIn = true, progress = {}, epoch = 3, onPost } = {}) {
  const calls = [];
  const fetch = async (url, init) => {
    const method = init?.method ?? 'GET';
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, method, body });
    if (url === '/api/auth/me') return jsonRes(200, { user: loggedIn ? { loginId: 'sample01', displayName: '샘플' } : null });
    if (!loggedIn) return jsonRes(401, { error: '로그인이 필요해요.' });
    if (url === '/api/me/profile') {
      return jsonRes(200, { profile: { level: 'beginner', ais: [{ ai: 'chatgpt', plan: 'free' }], updatedAt: T(1) }, progressEpoch: epoch, startedAt: null, loginId: 'sample01', sessionTicket: TICKET });
    }
    if (url === '/api/me/progress' && method === 'GET') return jsonRes(200, { progress, progressEpoch: epoch, startedAt: null });
    if (onPost) return onPost(url, body);
    return jsonRes(200, { lessonId: body.lessonId, progress: { seenAt: T(5), doneAt: body.done ? T(5) : null } });
  };
  return { fetch, calls };
}

function stores(storage, fetch) {
  const settings = createSettingsStore({ storage, fetch });
  const progress = createProgressStore({ storage, fetch, settings, server: settings.server });
  return { settings, progress };
}

test('진도 저장소(로그인 전): 브라우저에 seen·done·퀴즈, /api/me 쓰기 없음', async () => {
  const storage = memoryStorage();
  const f = fakeServer({ loggedIn: false });
  const { progress } = stores(storage, f.fetch);
  const s = await progress.load();
  assert.equal(s.loggedIn, false);
  assert.equal(await progress.markSeen('1-1', '11111111-1111-4111-8111-111111111111'), 'browser');
  assert.equal(await progress.markDone('1-1'), 'browser');
  const quiz = { clientId: '22222222-2222-4222-8222-222222222222', lessonId: '1-1', level: 'beginner', correct: 2, total: 3, at: T(4) };
  assert.equal(await progress.addQuiz(quiz), 'browser');
  assert.equal(await progress.addQuiz(quiz), 'browser');
  const saved = JSON.parse(storage.m.get(STORAGE_KEYS.progress));
  assert.ok(saved['1-1'].seenAt && saved['1-1'].doneAt);
  assert.equal(JSON.parse(storage.m.get(STORAGE_KEYS.quiz)).length, 1, '같은 clientId는 한 번');
  assert.ok(progress.getSnapshot().progress['1-1'].doneAt);
  assert.equal(f.calls.filter((c) => c.method !== 'GET').length, 0);
});

test('진도 저장소(저장 막힘): 오류 없이 빈 기록으로 동작', async () => {
  const f = fakeServer({ loggedIn: false });
  const { progress } = stores(null, f.fetch);
  const s = await progress.load();
  assert.deepEqual(s.progress, {});
  assert.equal(await progress.markSeen('1-1', '11111111-1111-4111-8111-111111111111'), 'browser');
  assert.ok(progress.getSnapshot().progress['1-1'].seenAt, '화면 값은 바뀜');
});

test('진도 저장소(로그인): 계정 진도를 읽고, 쓰기에 epoch·세션 티켓을 붙여 POST', async () => {
  const storage = memoryStorage();
  const f = fakeServer({ progress: { '1-1': { seenAt: T(1), doneAt: T(1) }, '1-2': { seenAt: T(2), doneAt: null } } });
  const { progress } = stores(storage, f.fetch);
  const s = await progress.load();
  assert.equal(s.loggedIn, true);
  assert.deepEqual(Object.keys(s.progress).sort(), ['1-1', '1-2']);
  assert.equal(await progress.markSeen('1-3', '33333333-3333-4333-8333-333333333333'), 'server');
  assert.equal(await progress.markDone('1-3'), 'server');
  const posts = f.calls.filter((c) => c.method === 'POST');
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0].body, { lessonId: '1-3', seen: true, visitId: '33333333-3333-4333-8333-333333333333', epoch: 3, ticket: TICKET });
  assert.deepEqual(posts[1].body, { lessonId: '1-3', done: true, epoch: 3, ticket: TICKET });
  assert.ok(progress.getSnapshot().progress['1-3'].doneAt);
  assert.equal(storage.m.has(STORAGE_KEYS.progress), false, '로그인 상태면 브라우저에 쓰지 않음');
});

for (const [name, status, body] of [
  ['409 epoch 불일치', 409, { error: 'epoch_mismatch', progressEpoch: 4 }],
  ['409 account_mismatch', 409, { error: 'account_mismatch' }],
  ['401', 401, { error: '로그인이 필요해요.' }],
]) {
  test(`진도 저장소(로그인): ${name}이면 쓰기를 버리고 다시 읽음`, async () => {
    const storage = memoryStorage();
    let n = 0;
    const f = fakeServer({ onPost: () => (++n === 1 ? jsonRes(status, body) : jsonRes(200, { progress: { seenAt: T(5), doneAt: null } })) });
    const { progress } = stores(storage, f.fetch);
    await progress.load();
    const before = f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'GET').length;
    assert.equal(await progress.markSeen('1-1', '44444444-4444-4444-8444-444444444444'), 'dropped');
    await progress.load();
    const after = f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'GET').length;
    assert.ok(after > before, '진도를 다시 읽음');
    assert.equal(storage.m.has(STORAGE_KEYS.progress), false, '브라우저로 옮기지 않음');
  });
}

// ---------- 내 정보 진도 칸 ----------

test('내 정보 진도 칸: 가짜 /api/me/progress(1-1·1-2 seen, 1-1 done)로 1장 진도를 보여 줌', async () => {
  const fetch = async (url) => {
    assert.equal(url, '/api/me/progress');
    return jsonRes(200, {
      progress: { '1-1': { seenAt: T(1), doneAt: T(1) }, '1-2': { seenAt: T(2), doneAt: null } },
      progressEpoch: 0,
      startedAt: T(1),
    });
  };
  const state = await fetchMeProgress(fetch);
  assert.equal(state.status, 'ready');
  const modules = JSON.parse(src('content/curriculum.json')).map((m) => ({ id: m.id, title: m.title }));
  const html = renderToStaticMarkup(createElement(MeProgressView, { state, modules, lessonIds: LESSON_IDS }));
  assert.match(html, new RegExp(`data-me-progress="1">2/${MODULE1_TOTAL}<`));
  assert.match(html, /data-me-done="1">1</);
  assert.match(html, /data-me-progress-state="ready"/);
  assert.match(html, /data-me-progress="2">0\//);
  assert.doesNotMatch(html, /data-me-module="10"/, '레슨이 없는 장은 빼요');
});

test('내 정보 진도 칸: 401·연결 실패면 안내, 읽는 중 표시', async () => {
  assert.deepEqual(await fetchMeProgress(async () => jsonRes(401, { error: 'x' })), { status: 'failed' });
  assert.deepEqual(
    await fetchMeProgress(async () => {
      throw new Error('offline');
    }),
    { status: 'failed' },
  );
  const html = renderToStaticMarkup(createElement(MeProgressView, { state: { status: 'loading' }, modules: [], lessonIds: [] }));
  assert.match(html, /진도를 불러오고 있어요/);
  assert.match(src('app/me/page.tsx'), /<MeProgress /);
});

test('화면 검사 홈 시나리오(①~⑤)는 계산 함수와 같은 기대값', async () => {
  const { homeScenarios, HOME_SEEN } = await import('../scripts/screens/checks.mjs');
  const list = homeScenarios(MODULE1_TOTAL);
  assert.equal(list.length, 5);
  for (const sc of list) {
    const blocked = sc.storage === 'blocked';
    const profile = sc.account?.profile ?? (blocked ? null : sc.storage['ait:profile']);
    const progress = sc.account?.progress ?? (blocked ? {} : sc.storage['ait:progress'] ?? {});
    const got = pickContinue({ hasSettings: !!profile, progress, lessonIds: LESSON_IDS });
    assert.equal(got.kind, sc.want.kind, sc.slug);
    assert.equal(got.href, sc.want.href, sc.slug);
    if (sc.want.module1) assert.equal(progressText(moduleProgress(LESSON_IDS, progress).get(1)), sc.want.module1);
  }
  assert.deepEqual(Object.keys(HOME_SEEN), ['1-1', '1-2']);
});
