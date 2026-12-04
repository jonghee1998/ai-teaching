// 4단계: 레슨 진도·퀴즈 채점과 홈·목차·내 정보 진도 연결.
// - 순수 판단(lib/lesson-progress.ts): 퀴즈 채점·초기화·세 답일 때만 한 번 저장, seen/done 판정, 이어서 하기 대상, 모듈 진도
// - 진도 저장소(lib/learner-progress-store.ts): 가짜 저장소·가짜 fetch로 로그인 전/뒤 쓰기, 409·401 뒤 다시 읽기
// - 내 정보 진도 칸(components/MeProgressView.ts): 가짜 /api/me/progress 응답으로 렌더
// - 화면 파일 소스 검사: seen은 실제 레슨에서만, 퀴즈 clientId는 ref에 고정, 대체 본문은 저장 안 함
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  RESTORE_GRACE_MS,
  allAnswered,
  attemptFor,
  continueTarget,
  createOnceGate,
  doneFailed,
  doneStep,
  isLessonDone,
  shouldRetryDone,
  moduleProgress,
  pickAnswer,
  picksFor,
  progressText,
  quizKey,
  quizResultOf,
  scoreQuiz,
  startDoneTracker,
  visitFor,
} from '../lib/lesson-progress.ts';
import {
  createProgressStore,
  fetchProgress,
  INITIAL_PROGRESS,
  needsRetry,
  meProgressState,
  resumeImportAndRefresh,
} from '../lib/learner-progress-store.ts';
import { createSettingsStore } from '../lib/learner-settings-store.ts';
import { saveSurveyProfile } from '../lib/learner-actions.ts';
import {
  STORAGE_KEYS,
  beginImport,
  createServerStore,
  readImportPending,
  resumePendingImport,
  sessionStateOf,
} from '../lib/learner-store.ts';
import { MeProgressView } from '../components/MeProgressView.ts';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const src = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const T = (d, h = 0) => new Date(Date.UTC(2026, 0, d, h)).toISOString();

function lessonRefs() {
  const out = [];
  for (const d of fs.readdirSync(path.join(ROOT, 'content/lessons')).sort()) {
    for (const f of fs.readdirSync(path.join(ROOT, 'content/lessons', d)).sort()) {
      if (f.endsWith('.json')) out.push({ id: f.slice(0, -5), module: Number(d) });
    }
  }
  return out.sort((a, b) => a.module - b.module || Number(a.id.split('-')[1]) - Number(b.id.split('-')[1]));
}
const LESSONS = lessonRefs();
const IDS = LESSONS.map((l) => l.id);
const M1_TOTAL = LESSONS.filter((l) => l.module === 1).length;

// 실제 레슨의 퀴즈(정답 위치가 문제마다 달라요)
const lesson11 = JSON.parse(src('content/lessons/1/1-1.json'));
const QUIZ = lesson11.byLevel.beginner.quiz;
const wrongOf = (q) => (q.answer + 1) % q.choices.length;

let n = 0;
const seqId = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;

// ---------- 퀴즈 ----------
test('퀴즈 채점: 고르면 바로 맞음/틀림이 정해지고, 한 번 고른 답은 바뀌지 않음', () => {
  const key = quizKey('1-1', 'beginner');
  let s = pickAnswer(null, key, QUIZ, 0, QUIZ[0].answer);
  s = pickAnswer(s, key, QUIZ, 1, wrongOf(QUIZ[1]));
  assert.deepEqual(scoreQuiz(s.picks, QUIZ), { correct: 1, answered: 2, total: 3 });
  // 이미 답한 문제를 다시 골라도 그대로
  const again = pickAnswer(s, key, QUIZ, 1, QUIZ[1].answer);
  assert.deepEqual(again.picks, s.picks);
  // 없는 문제·없는 보기는 무시
  assert.deepEqual(pickAnswer(s, key, QUIZ, 9, 0).picks, s.picks);
  assert.deepEqual(pickAnswer(s, key, QUIZ, 2, 99).picks, s.picks);
  assert.deepEqual(pickAnswer(s, key, QUIZ, 2, -1).picks, s.picks);
});

test('퀴즈 초기화: 레슨이나 수준이 바뀌면 답이 비고 새 clientId, 같은 열쇠면 같은 clientId', () => {
  const k1 = quizKey('1-1', 'beginner');
  const s = pickAnswer(null, k1, QUIZ, 0, 0);
  assert.notEqual(picksFor(s, k1, 3)[0], null);
  assert.deepEqual(picksFor(s, quizKey('1-1', 'advanced'), 3), [null, null, null], '수준 바뀜');
  assert.deepEqual(picksFor(s, quizKey('1-2', 'beginner'), 3), [null, null, null], '레슨 바뀜');
  // 바뀐 열쇠에서 고르면 새 열쇠로 시작
  const s2 = pickAnswer(s, quizKey('1-1', 'advanced'), QUIZ, 1, 0);
  assert.deepEqual(s2.picks, [null, 0, null]);

  const a = attemptFor(null, k1, seqId);
  assert.equal(attemptFor(a, k1, seqId), a, '재렌더에도 같은 시도');
  const b = attemptFor(a, quizKey('1-1', 'advanced'), seqId);
  assert.notEqual(b.clientId, a.clientId);
  assert.notEqual(attemptFor(b, quizKey('1-2', 'advanced'), seqId).clientId, b.clientId);
});

test('퀴즈 초기화: 수준 A에서 답하고 B로 갔다가(답 없음) A로 돌아오면 예전 답이 되살아나지 않음(답은 시도 clientId에 묶음)', () => {
  const kA = quizKey('1-1', 'beginner');
  const kB = quizKey('1-1', 'advanced');
  // A에서 세 문제를 다 답함
  const a1 = attemptFor(null, kA, seqId);
  let s = null;
  for (let i = 0; i < 3; i++) s = pickAnswer(s, a1.clientId, QUIZ, i, QUIZ[i].answer);
  assert.equal(allAnswered(picksFor(s, a1.clientId, 3), QUIZ), true);
  // B로 바꿈(아무것도 안 고름) → 상태 s는 그대로 남아 있어요
  const b = attemptFor(a1, kB, seqId);
  assert.deepEqual(picksFor(s, b.clientId, 3), [null, null, null]);
  // A로 돌아옴 → 새 시도라 빈 답, 자동 저장 대상 아님
  const a2 = attemptFor(b, kA, seqId);
  assert.notEqual(a2.clientId, a1.clientId);
  const back = picksFor(s, a2.clientId, 3);
  assert.deepEqual(back, [null, null, null]);
  assert.equal(allAnswered(back, QUIZ), false, '다시 답하지 않으면 저장 안 함');
  assert.equal(quizResultOf(a2, '1-1', 'beginner', back, QUIZ, T(4)), null);
});

test('퀴즈 저장: 세 문제를 다 답했을 때만 결과가 생기고, 같은 clientId는 한 번만 보냄(실패하면 같은 id로 다시)', () => {
  const key = quizKey('1-1', 'beginner');
  const attempt = attemptFor(null, key, seqId);
  let s = null;
  for (let i = 0; i < 2; i++) {
    s = pickAnswer(s, key, QUIZ, i, QUIZ[i].answer);
    assert.equal(allAnswered(s.picks, QUIZ), false);
    assert.equal(quizResultOf(attempt, '1-1', 'beginner', s.picks, QUIZ, T(3)), null, `${i + 1}문제만 답하면 저장 안 함`);
  }
  s = pickAnswer(s, key, QUIZ, 2, wrongOf(QUIZ[2]));
  assert.equal(allAnswered(s.picks, QUIZ), true);
  const r = quizResultOf(attempt, '1-1', 'beginner', s.picks, QUIZ, T(3));
  assert.deepEqual(r, { clientId: attempt.clientId, lessonId: '1-1', level: 'beginner', correct: 2, total: 3, at: T(3) });
  assert.equal(allAnswered([], []), false, '문제가 없으면 저장 안 함');

  const gate = createOnceGate();
  assert.equal(gate.take(r.clientId), true);
  assert.equal(gate.take(r.clientId), false, '재렌더로 다시 불러도 한 번');
  gate.release(r.clientId);
  assert.equal(gate.take(r.clientId), true, '실패 뒤 다시 기록하기는 같은 clientId로');
});

// ---------- seen · done ----------
test('seen 방문: 같은 레슨이면 같은 visitId(재렌더·이중 실행), 레슨이 바뀌면 새 visitId', () => {
  const v1 = visitFor(null, '1-1', seqId);
  assert.equal(visitFor(v1, '1-1', seqId), v1);
  const v2 = visitFor(v1, '1-2', seqId);
  assert.equal(v2.lessonId, '1-2');
  assert.notEqual(v2.visitId, v1.visitId);
});

test('done 판정: 첫 렌더에 끝 표시가 보여도(짧은 화면) 기록 안 함, 그 뒤 사용자 입력이 있으면 한 번 기록', () => {
  let s = startDoneTracker(0);
  let r = doneStep(s, { type: 'end', visible: true });
  assert.equal(r.record, false, '첫 렌더·짧은 화면');
  r = doneStep(r.state, { type: 'input' });
  assert.equal(r.record, true, '입력 뒤 끝 표시가 보이는 상태');
  r = doneStep(r.state, { type: 'end', visible: true });
  assert.equal(r.record, false, '한 번만');
  s = r.state;
  assert.equal(doneStep(s, { type: 'button' }).record, false, '이미 기록했으면 버튼도 다시 안 보냄');
});

test('done 판정: 뒤로 가기 스크롤 복원(마운트 직후 scroll)으로 끝 표시가 보여도 기록 안 함', () => {
  let r = doneStep(startDoneTracker(1000), { type: 'scroll', at: 1000 + 50 });
  r = doneStep(r.state, { type: 'end', visible: true });
  assert.equal(r.record, false);
  r = doneStep(r.state, { type: 'scroll', at: 1000 + RESTORE_GRACE_MS - 1 });
  assert.equal(r.record, false, '복원 시간 안의 scroll은 입력이 아님');
  // 사용자가 나중에 직접 스크롤하면 그때 기록
  r = doneStep(r.state, { type: 'scroll', at: 1000 + RESTORE_GRACE_MS + 500 });
  assert.equal(r.record, true);
});

test("done 판정: 사용자가 스크롤해 끝 표시까지 오면 기록, '다 봤어요' 버튼은 바로 기록", () => {
  let r = doneStep(startDoneTracker(0), { type: 'input' });
  assert.equal(r.record, false, '입력만으로는 기록 안 함');
  r = doneStep(r.state, { type: 'end', visible: false });
  assert.equal(r.record, false);
  r = doneStep(r.state, { type: 'end', visible: true });
  assert.equal(r.record, true);
  assert.equal(doneStep(startDoneTracker(0), { type: 'button' }).record, true);
});

test("done 기록 실패: 기록 중에는 중복 요청 없음, 'failed'면 풀려서 버튼·끝 표시 재진입으로 다시 기록, 'dropped'는 다시 안 보냄", () => {
  let r = doneStep(startDoneTracker(0), { type: 'button' });
  assert.equal(r.record, true);
  assert.equal(doneStep(r.state, { type: 'button' }).record, false, '기록 중 두 번째 클릭은 요청 안 함');
  assert.equal(shouldRetryDone('failed'), true);
  for (const ok of ['server', 'browser', 'dropped']) assert.equal(shouldRetryDone(ok), false, ok);
  // 실패 → 풀림 → 버튼으로 다시 기록
  const released = doneFailed(r.state);
  assert.equal(doneStep(released, { type: 'button' }).record, true, '다시 누르면 다시 보냄');
  // 끝 표시 경로: 실패 뒤 스크롤만으로는 반복 요청 안 하고, 끝 표시가 다시 들어오면 기록
  r = doneStep(startDoneTracker(0), { type: 'input' });
  r = doneStep(r.state, { type: 'end', visible: true });
  assert.equal(r.record, true);
  let s = doneFailed(r.state);
  r = doneStep(s, { type: 'input' });
  assert.equal(r.record, false, '실패 뒤 입력마다 다시 보내지 않음');
  r = doneStep(r.state, { type: 'end', visible: true });
  assert.equal(r.record, true, '끝 표시가 다시 보이면 다시 기록');
});

// ---------- 이어서 하기 · 모듈 진도 ----------
test('이어서 하기: 설정이 없으면 시작하기, 안 봤으면 첫 레슨, 봤으면 가장 최근 seenAt 레슨', () => {
  assert.deepEqual(continueTarget(false, { '1-2': { seenAt: T(2), doneAt: null } }, IDS), { kind: 'start', href: '/start' });
  assert.deepEqual(continueTarget(true, {}, IDS), { kind: 'continue', href: '/learn/1-1', lessonId: '1-1' });
  const p = {
    '1-1': { seenAt: T(1), doneAt: T(1, 1) },
    '1-2': { seenAt: T(2), doneAt: null },
    '1-3': { seenAt: null, doneAt: T(5) },
  };
  assert.equal(continueTarget(true, p, IDS).href, '/learn/1-2');
  // 레슨 목록에 없는 레슨은 고르지 않아요
  assert.equal(continueTarget(true, { ...p, '9-9': { seenAt: T(9), doneAt: null } }, IDS).href, '/learn/1-2');
  // 레슨이 하나도 없으면 시작하기
  assert.equal(continueTarget(true, p, []).kind, 'start');
});

test("모듈 진도: 본 레슨 수 'n/전체'와 끝낸 레슨 수, 목차 완료 표시는 doneAt", () => {
  const p = { '1-1': { seenAt: T(1), doneAt: T(1, 1) }, '1-2': { seenAt: T(2), doneAt: null } };
  const rows = moduleProgress(p, LESSONS);
  const m1 = rows.find((r) => r.module === 1);
  assert.deepEqual(m1, { module: 1, seen: 2, done: 1, total: M1_TOTAL });
  assert.equal(progressText(m1.seen, m1.total), `2/${M1_TOTAL}`);
  assert.equal(rows.find((r) => r.module === 2).seen, 0);
  assert.equal(isLessonDone(p, '1-1'), true);
  assert.equal(isLessonDone(p, '1-2'), false);
});

// ---------- 진도 저장소 ----------
function memStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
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
    calls.push({ url, method: init.method ?? 'GET', body });
    const [status, out] = await route(init.method ?? 'GET', url, body);
    return jsonRes(status, out);
  };
  fn.calls = calls;
  return fn;
}
const TICKET = 'a'.repeat(64);
const loggedOut = (method, url) => {
  if (url === '/api/auth/me') return [200, { user: null }];
  return [401, { error: '로그인이 필요해요.' }];
};
function makeStores(route, storage = memStorage()) {
  const f = fakeFetch(route);
  const settings = createSettingsStore({ storage, fetch: f });
  const store = createProgressStore({ settings, storage, fetch: f });
  return { f, settings, store, storage };
}

test('진도 저장소: 로그인 전이면 /api/me/* 없이 브라우저에 seen·done·퀴즈를 쓰고 바로 반영', async () => {
  const { f, store, storage } = makeStores(loggedOut);
  assert.deepEqual(store.getServerSnapshot(), INITIAL_PROGRESS);
  assert.equal(await store.markSeen('1-1', seqId()), 'browser');
  assert.equal(await store.markDone('1-1'), 'browser');
  const quiz = { clientId: seqId(), lessonId: '1-1', level: 'beginner', correct: 2, total: 3, at: T(3) };
  assert.equal(await store.addQuiz(quiz), 'browser');
  assert.equal(await store.addQuiz(quiz), 'browser');
  assert.ok(storage.get(STORAGE_KEYS.progress)['1-1'].seenAt);
  assert.ok(storage.get(STORAGE_KEYS.progress)['1-1'].doneAt);
  assert.equal(storage.get(STORAGE_KEYS.quiz).length, 1, '같은 clientId는 한 번');
  assert.ok(store.getSnapshot().progress['1-1'].doneAt);
  assert.deepEqual([...new Set(f.calls.map((c) => c.url))], ['/api/auth/me']);
});

// '다 봤어요' 버튼 흐름을 LessonEnd와 같은 순서로: doneStep → markDone → 'failed'면 doneFailed로 풀기
async function pressDone(store, tracker, lessonId) {
  const r = doneStep(tracker, { type: 'button' });
  if (!r.record) return { state: r.state, sent: false, result: null };
  const result = await store.markDone(lessonId).catch(() => 'failed');
  return { state: shouldRetryDone(result) ? doneFailed(r.state) : r.state, sent: true, result };
}

for (const mode of ['blocked', 'full']) {
  test(`진도 저장소(로그인 전): 저장소 ${mode === 'blocked' ? '접근 차단' : 'setItem 실패(용량 초과)'}이면 done은 'failed', 저장 가능해지면 같은 버튼으로 기록`, async () => {
    const mem = memStorage();
    let broken = true;
    const storage = {
      getItem: (k) => {
        if (broken && mode === 'blocked') throw new Error('SecurityError');
        return mem.getItem(k);
      },
      setItem: (k, v) => {
        if (broken) throw new Error(mode === 'blocked' ? 'SecurityError' : 'QuotaExceededError');
        mem.setItem(k, v);
      },
      removeItem: (k) => mem.removeItem(k),
    };
    const { store } = makeStores(loggedOut, storage);
    let tracker = startDoneTracker(0);
    let p = await pressDone(store, tracker, '1-1');
    assert.equal(p.sent, true);
    assert.equal(p.result, 'failed', '저장이 안 됐으면 실패');
    assert.ok(!store.getSnapshot().progress['1-1']?.doneAt, '화면도 완료로 바꾸지 않음');
    tracker = p.state;
    // 저장 가능해지면 같은 버튼을 다시 눌러 기록
    broken = false;
    p = await pressDone(store, tracker, '1-1');
    assert.equal(p.sent, true, '실패 뒤 다시 누르면 다시 보냄');
    assert.equal(p.result, 'browser');
    assert.ok(mem.get(STORAGE_KEYS.progress)['1-1'].doneAt);
    assert.ok(store.getSnapshot().progress['1-1'].doneAt);
    // 성공 뒤에는 다시 보내지 않아요
    assert.equal((await pressDone(store, p.state, '1-1')).sent, false);
  });
}

test('진도 저장소: localStorage가 막혀도(null) 오류 없이 빈 진도', async () => {
  const { store } = makeStores(loggedOut, null);
  const snap = await store.load();
  assert.equal(snap.status, 'ready');
  assert.deepEqual(snap.progress, {});
  assert.equal(await store.markSeen('1-1', seqId()), 'failed', '저장소가 없으면 seen도 저장된 척하지 않아요');
  assert.equal(await store.markDone('1-1'), 'failed', '저장소가 없으면 done은 실패(버튼을 다시 누를 수 있어요)');
});

function loggedInRoute(state) {
  return (method, url, body) => {
    if (url === '/api/auth/me') return [200, { user: { loginId: 'tester1', displayName: '테스트' } }];
    if (url === '/api/me/profile') {
      return [200, { profile: null, progressEpoch: state.epoch, startedAt: null, loginId: 'tester1', sessionTicket: state.ticket }];
    }
    if (url === '/api/me/progress' && method === 'GET') return [200, { progress: state.progress, progressEpoch: state.epoch, startedAt: null }];
    if (method === 'POST') {
      if (state.unauth) return [401, { error: '로그인이 필요해요.' }];
      if (body.ticket !== state.ticket) return [409, { error: 'account_mismatch' }];
      if (body.epoch !== state.epoch) return [409, { error: 'epoch_mismatch', progressEpoch: state.epoch }];
      if (url === '/api/me/progress') {
        const cur = state.progress[body.lessonId] ?? { seenAt: null, doneAt: null };
        const next = body.seen ? { ...cur, seenAt: T(7) } : { ...cur, doneAt: cur.doneAt ?? T(8) };
        state.progress[body.lessonId] = next;
        return [200, { lessonId: body.lessonId, previousSeenAt: cur.seenAt, progress: next }];
      }
      if (url === '/api/me/quiz') return [200, { ok: true, added: true, clientId: body.clientId }];
    }
    return [404, {}];
  };
}

test('진도 저장소: 로그인 상태면 epoch와 세션 티켓을 붙여 POST하고 브라우저에는 쓰지 않음', async () => {
  const state = { ticket: TICKET, epoch: 3, progress: { '1-1': { seenAt: T(1), doneAt: null } } };
  const { f, store, storage } = makeStores(loggedInRoute(state));
  const snap = await store.load();
  assert.equal(snap.loggedIn, true);
  assert.equal(snap.progress['1-1'].seenAt, T(1));
  const visitId = seqId();
  assert.equal(await store.markSeen('1-2', visitId), 'server');
  assert.equal(await store.markDone('1-2'), 'server');
  assert.equal(await store.addQuiz({ clientId: seqId(), lessonId: '1-2', level: 'beginner', correct: 3, total: 3, at: T(3) }), 'server');
  const posts = f.calls.filter((c) => c.method === 'POST');
  assert.deepEqual(posts.map((p) => p.url), ['/api/me/progress', '/api/me/progress', '/api/me/quiz']);
  for (const p of posts) {
    assert.equal(p.body.ticket, TICKET);
    assert.equal(p.body.epoch, 3);
  }
  assert.equal(posts[0].body.visitId, visitId);
  assert.equal(posts[0].body.seen, true);
  assert.equal(posts[1].body.done, true);
  assert.equal(storage.getItem(STORAGE_KEYS.progress), null);
  assert.equal(store.getSnapshot().progress['1-2'].doneAt, T(8));
});

test('진도 저장소: 409 epoch 불일치·account_mismatch·401이면 쓰기를 버리고(브라우저에도 안 씀) 다시 읽음', async () => {
  for (const change of ['epoch', 'account', 'unauth']) {
    const state = { ticket: TICKET, epoch: 0, progress: {} };
    const { f, store, storage } = makeStores(loggedInRoute(state));
    await store.load();
    if (change === 'epoch') state.epoch = 1; // 다른 탭에서 초기화
    if (change === 'account') state.ticket = 'b'.repeat(64); // 다른 계정으로 바뀜
    if (change === 'unauth') state.unauth = true;
    const before = f.calls.length;
    assert.equal(await store.markSeen('1-1', seqId()), 'dropped', change);
    await store.load();
    await new Promise((r) => setTimeout(r, 0));
    const after = f.calls.slice(before);
    assert.ok(after.some((c) => c.url === '/api/me/progress' && c.method === 'GET'), `${change}: 다시 읽음`);
    assert.equal(after.filter((c) => c.method === 'POST').length, 1, `${change}: 다시 보내지 않음`);
    assert.equal(storage.getItem(STORAGE_KEYS.progress), null, `${change}: 브라우저에 안 씀`);
  }
});

// 인증 확인(/api/auth/me)이 처음에 한 번 실패했다가 회복되는 경우
function flakyAuthRoute(state) {
  const inner = loggedInRoute(state);
  return (method, url, body) => {
    if (url === '/api/auth/me' && state.authDown) return [503, { error: '잠시 뒤에 다시 해 주세요.' }];
    return inner(method, url, body);
  };
}

async function expectServerWrites(f, store, storage, state, before) {
  const visitId = seqId();
  assert.equal(await store.markSeen('1-2', visitId), 'server');
  assert.equal(await store.markDone('1-2'), 'server');
  assert.equal(await store.addQuiz({ clientId: seqId(), lessonId: '1-2', level: 'beginner', correct: 1, total: 3, at: T(3) }), 'server');
  const posts = f.calls.slice(before).filter((c) => c.method === 'POST');
  assert.deepEqual(posts.map((p) => p.url), ['/api/me/progress', '/api/me/progress', '/api/me/quiz']);
  for (const p of posts) {
    assert.equal(p.body.ticket, state.ticket);
    assert.equal(p.body.epoch, state.epoch);
  }
  assert.equal(posts[0].body.visitId, visitId);
  assert.equal(storage.getItem(STORAGE_KEYS.progress), null, '브라우저 진도에 안 씀');
  assert.equal(storage.getItem(STORAGE_KEYS.visits), null, '브라우저 방문 기록에 안 씀');
  assert.equal(storage.getItem(STORAGE_KEYS.quiz), null, '브라우저 퀴즈에 안 씀');
  assert.equal(store.getSnapshot().loggedIn, true);
  assert.equal(store.getSnapshot().progress['1-2'].doneAt, T(8));
}

test('진도 저장소: 인증 확인 1회 실패 → 설정 저장소가 다시 읽어 로그인 확인 → 같은 진도 저장소의 쓰기는 계정으로(티켓·epoch)', async () => {
  const state = { ticket: TICKET, epoch: 4, progress: { '1-1': { seenAt: T(1), doneAt: T(1, 1) } }, authDown: true };
  const { f, settings, store, storage } = makeStores(flakyAuthRoute(state));
  const first = await store.load();
  assert.equal(first.status, 'ready');
  assert.equal(first.loggedIn, null, '처음에는 미확인');
  // 다음 화면에서 설정 저장소(헤더·시트)가 세션을 다시 읽어요
  state.authDown = false;
  const s = await settings.load();
  assert.equal(s.loggedIn, true);
  // 설정만 먼저 회복돼도 홈·목차가 보는 진도 스냅숏이 같은 계정 진도로 맞춰져요
  await new Promise((r) => setTimeout(r, 0));
  const snap = await store.load();
  assert.equal(snap.loggedIn, true);
  assert.equal(snap.progress['1-1'].doneAt, T(1, 1), '계정 진도');
  await expectServerWrites(f, store, storage, state, 0);
});

test('진도 저장소: 인증이 미확인인 채로 쓰면 인증부터 다시 확인하고, 계속 미확인이면 어디에도 쓰지 않음', async () => {
  const state = { ticket: TICKET, epoch: 2, progress: {}, authDown: true };
  const { f, store, storage } = makeStores(flakyAuthRoute(state));
  assert.equal((await store.load()).loggedIn, null);
  // 아직 확인 안 됨: 브라우저에도 서버에도 쓰지 않아요('다 봤어요'·퀴즈 다시 기록하기로 다시 보낼 수 있게 failed)
  assert.equal(await store.markSeen('1-1', seqId()), 'failed');
  assert.equal(await store.markDone('1-1'), 'failed');
  assert.equal(await store.addQuiz({ clientId: seqId(), lessonId: '1-1', level: 'beginner', correct: 1, total: 3, at: T(3) }), 'failed');
  assert.equal(f.calls.filter((c) => c.method === 'POST').length, 0);
  assert.equal(storage.getItem(STORAGE_KEYS.progress), null);
  assert.equal(storage.getItem(STORAGE_KEYS.quiz), null);
  assert.ok(f.calls.filter((c) => c.url === '/api/auth/me').length >= 4, '쓰기마다 인증을 다시 확인');
  // 인증이 회복되면 설정 저장소를 따로 부르지 않아도 다음 쓰기가 계정으로 가요
  state.authDown = false;
  await expectServerWrites(f, store, storage, state, f.calls.length);
});

test('진도 저장소: 인증 회복 뒤 401·409면 그 쓰기와 대기 쓰기는 버리고(새 티켓으로 재전송 안 함) 다시 읽음', async () => {
  for (const change of ['epoch', 'account', 'unauth']) {
    const state = { ticket: TICKET, epoch: 0, progress: {}, authDown: true };
    const { f, settings, store, storage } = makeStores(flakyAuthRoute(state));
    await store.load();
    state.authDown = false;
    await settings.load();
    await new Promise((r) => setTimeout(r, 0));
    await store.load();
    if (change === 'epoch') state.epoch = 1;
    if (change === 'account') state.ticket = 'b'.repeat(64);
    if (change === 'unauth') state.unauth = true;
    const before = f.calls.length;
    assert.equal(await store.markSeen('1-1', seqId()), 'dropped', change);
    await store.load();
    await new Promise((r) => setTimeout(r, 0));
    const after = f.calls.slice(before);
    assert.ok(after.some((c) => c.url === '/api/me/progress' && c.method === 'GET'), `${change}: 다시 읽음`);
    const posts = after.filter((c) => c.method === 'POST');
    assert.equal(posts.length, 1, `${change}: 다시 보내지 않음`);
    assert.equal(posts[0].body.ticket, TICKET, `${change}: 처음 티켓으로 한 번만`);
    assert.equal(storage.getItem(STORAGE_KEYS.progress), null, `${change}: 브라우저에 안 씀`);
  }
});

// ---------- 일시 실패(연결·5xx) 처리: 로그아웃·빈 진도로 단정하지 않음 ----------
// route 안에서 state.down[url]이 'net'이면 연결 실패(throw), 숫자면 그 상태 코드로 답해요.
function flakyRoute(state) {
  const inner = loggedInRoute(state);
  return (method, url, body) => {
    const d = method === 'GET' ? state.down?.[url] : undefined;
    if (d === 'net') throw new TypeError('Failed to fetch');
    if (typeof d === 'number') return [d, { error: '잠시 뒤에 다시 해 주세요.' }];
    return inner(method, url, body);
  };
}

test('(a) 서버 저장소: profile GET 401은 out, 5xx·연결 실패는 unknown이고 알던 세션을 지우지 않음', async () => {
  const state = { ticket: TICKET, epoch: 1, progress: {}, down: {} };
  const f = fakeFetch(flakyRoute(state));
  const server = createServerStore({ fetch: f });
  assert.equal(server.state, 'unknown', '읽기 전에는 모름');
  await server.load();
  assert.equal(server.state, 'in');
  for (const d of [503, 500, 'net']) {
    state.down['/api/me/profile'] = d;
    const s = await server.load();
    assert.equal(server.state, 'unknown', String(d));
    assert.equal(s?.sessionTicket, TICKET, `${d}: 일시 실패로 세션을 버리지 않음`);
  }
  state.down['/api/me/profile'] = 401;
  assert.equal(await server.load(), null);
  assert.equal(server.state, 'out');
  assert.equal(sessionStateOf(200, null), 'unknown', '형식이 틀린 200도 모름');
  assert.equal(sessionStateOf(403, null), 'out');
});

for (const [name, url] of [
  ['/api/auth/me', '/api/auth/me'],
  ['/api/me/profile', '/api/me/profile'],
]) {
  for (const d of [503, 'net']) {
    test(`(a) ${name} 일시 실패(${d})면 설정·진도의 로그인 여부는 '모름'(null)이고, 다음 화면 이동(refresh) 때 다시 확인해 계정 진도로`, async () => {
      const state = { ticket: TICKET, epoch: 2, progress: { '1-1': { seenAt: T(1), doneAt: T(1, 1) } }, down: { [url]: d } };
      const storage = memStorage({ [STORAGE_KEYS.progress]: JSON.stringify({ '1-3': { seenAt: T(5), doneAt: null } }) });
      const { f, settings, store } = makeStores(flakyRoute(state), storage);
      const first = await store.refresh();
      assert.equal(settings.getSnapshot().loggedIn, null, '설정: 로그아웃으로 단정하지 않음');
      assert.equal(first.loggedIn, null, '진도: 모름');
      assert.equal(needsRetry(first), true);
      assert.equal(f.calls.filter((c) => c.url === '/api/me/progress').length, 0);
      // 다음 화면 이동: 회복됐으면 계정 진도
      state.down = {};
      const again = await store.refresh();
      assert.equal(again.loggedIn, true);
      assert.equal(again.progress['1-1'].doneAt, T(1, 1));
      assert.equal(again.progress['1-3'], undefined, '브라우저 기록이 계정 진도에 섞이지 않음');
      assert.equal(needsRetry(again), false);
      // 확정된 뒤의 화면 이동은 같은 인증 판정으로 진도만 뒤에서 다시 읽어요(인증 확인은 다시 안 함, 값은 그대로)
      const authGets = f.calls.filter((c) => c.url === '/api/auth/me').length;
      const gets = f.calls.filter((c) => c.url === '/api/me/progress').length;
      const third = await store.refresh();
      assert.equal(f.calls.filter((c) => c.url === '/api/me/progress').length, gets + 1);
      assert.equal(f.calls.filter((c) => c.url === '/api/auth/me').length, authGets);
      assert.equal(third.progress['1-1'].doneAt, T(1, 1));
    });
  }
}

test('(a) 설정 저장소: 로그인 상태에서 profile GET이 잠깐 실패해도 계정 저장값을 브라우저 값으로 바꾸지 않음', async () => {
  const account = { level: 'advanced', ais: [{ ai: 'claude', plan: 'pro' }], updatedAt: T(2) };
  const local = { level: 'beginner', ais: [{ ai: 'none' }], updatedAt: T(1) };
  let down = false;
  const f = fakeFetch((method, url) => {
    if (url === '/api/auth/me') return [200, { user: { loginId: 'tester1', displayName: '테스트' } }];
    if (url === '/api/me/profile') return down ? [502, {}] : [200, { profile: account, progressEpoch: 0, startedAt: null, loginId: 'tester1', sessionTicket: TICKET }];
    return [404, {}];
  });
  const settings = createSettingsStore({ storage: memStorage({ [STORAGE_KEYS.profile]: JSON.stringify(local) }), fetch: f });
  assert.equal((await settings.load()).saved.level, 'advanced');
  down = true;
  const s = await settings.load();
  assert.equal(s.loggedIn, null);
  assert.equal(s.saved.level, 'advanced', '알던 계정 값 유지');
});

test('(a) 설문·시트 저장: profile GET이 일시 실패면 브라우저에 쓰지 않고 failed(다시 시도 가능)', async () => {
  for (const d of [503, 'net']) {
    const storage = memStorage();
    const f = fakeFetch((method, url) => {
      if (d === 'net') throw new TypeError('Failed to fetch');
      return [d, {}];
    });
    const p = { level: 'beginner', ais: [{ ai: 'chatgpt', plan: 'free' }], updatedAt: T(3) };
    assert.equal(await saveSurveyProfile(p, { storage, fetch: f }), 'failed', String(d));
    assert.equal(storage.getItem(STORAGE_KEYS.profile), null);
  }
});

test('(b) 진도 GET 일시 실패(5xx·연결)는 빈 진도로 확정하지 않고 readFailed → 다음 refresh에서 다시 읽음(동시 호출은 한 번)', async () => {
  for (const d of [503, 'net']) {
    const state = { ticket: TICKET, epoch: 0, progress: { '1-2': { seenAt: T(2), doneAt: null } }, down: { '/api/me/progress': d } };
    const { f, store } = makeStores(flakyRoute(state));
    const first = await store.refresh();
    assert.equal(first.loggedIn, true, `${d}: 로그인은 확인됨`);
    assert.equal(first.readFailed, true, `${d}: 진도는 확정 아님`);
    assert.equal(needsRetry(first), true);
    state.down = {};
    const progressGets = () => f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'GET').length;
    const before = progressGets();
    const [a, b, c] = await Promise.all([store.refresh(), store.refresh(), store.refresh()]);
    assert.equal(a, b);
    assert.equal(b, c);
    assert.equal(progressGets() - before, 1, '여러 컴포넌트가 불러도 요청은 한 번');
    assert.equal(a.readFailed, false);
    assert.equal(a.progress['1-2'].seenAt, T(2));
  }
});

test('(b) 진도 GET이 잠깐 실패해도 이미 읽은 같은 계정 진도는 지우지 않음', async () => {
  const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: T(1, 1) } }, down: {} };
  const { store } = makeStores(flakyRoute(state));
  await store.load();
  state.down['/api/me/progress'] = 500;
  const s = await store.load({ restart: true });
  assert.equal(s.readFailed, true);
  assert.equal(s.progress['1-1'].doneAt, T(1, 1));
});

test('(c) profile GET 일시 실패 중의 쓰기는 어디에도 안 쓰고 failed, 로그인이 확인된 뒤 쓰기는 계정으로(티켓·epoch)', async () => {
  const state = { ticket: TICKET, epoch: 5, progress: {}, down: { '/api/me/profile': 503 } };
  const storage = memStorage();
  const { f, store } = makeStores(flakyRoute(state), storage);
  assert.equal((await store.refresh()).loggedIn, null);
  assert.equal(await store.markSeen('1-1', seqId()), 'failed');
  assert.equal(await store.markDone('1-1'), 'failed');
  assert.equal(await store.addQuiz({ clientId: seqId(), lessonId: '1-1', level: 'beginner', correct: 1, total: 3, at: T(3) }), 'failed');
  assert.equal(f.calls.filter((c) => c.method === 'POST').length, 0);
  assert.equal(storage.getItem(STORAGE_KEYS.progress), null, '계정 사용자의 기록이 브라우저로 새지 않음');
  assert.equal(storage.getItem(STORAGE_KEYS.quiz), null);
  state.down = {};
  await expectServerWrites(f, store, storage, state, f.calls.length);
});

test("(d) 브라우저 저장 실패(로그인 전): seen·done·퀴즈 모두 'failed', 저장이 되면 같은 동작이 'browser'", async () => {
  const mem = memStorage();
  let broken = true;
  const storage = {
    getItem: (k) => mem.getItem(k),
    setItem: (k, v) => {
      if (broken) throw new Error('QuotaExceededError');
      mem.setItem(k, v);
    },
    removeItem: (k) => mem.removeItem(k),
  };
  const { store } = makeStores(loggedOut, storage);
  const visitId = seqId();
  const quiz = { clientId: seqId(), lessonId: '1-1', level: 'beginner', correct: 2, total: 3, at: T(3) };
  assert.equal(await store.markSeen('1-1', visitId), 'failed');
  assert.equal(await store.markDone('1-1'), 'failed');
  assert.equal(await store.addQuiz(quiz), 'failed');
  broken = false;
  assert.equal(await store.markSeen('1-1', visitId), 'browser', '같은 방문으로 다시');
  assert.equal(await store.markDone('1-1'), 'browser');
  assert.equal(await store.addQuiz(quiz), 'browser', '같은 clientId로 다시');
  assert.equal(mem.get(STORAGE_KEYS.quiz).length, 1);
});

test('홈: 계정 진도를 못 읽었으면(readFailed) 모듈 진도 줄을 숨기고 안내만 바꿈(0/전체로 단정하지 않음)', () => {
  const home = src('components/HomeContinue.tsx');
  assert.match(home, /if \(settings\.saved === null \|\| snapshot\.readFailed\) return null;/);
  assert.match(home, /snapshot\.readFailed && !seenAny \? t\.progressUnknownNote/);
  const hook = src('components/useLearnerProgress.ts');
  assert.match(hook, /void store\.refresh\(\);/, '화면이 마운트될 때마다(화면 이동) refresh');
});

test("레슨 끝: 기록이 'failed'면 안내를 바꾸고 같은 버튼으로 다시 기록", () => {
  const end = src('app/learn/[lesson]/LessonEnd.tsx');
  assert.match(end, /shouldRetryDone\(result\)[\s\S]*doneFailed\(trackerRef\.current\)[\s\S]*setFailedFor\(lessonId\)/);
  assert.match(end, /t\.endFailed/);
});

test('내 정보 진도 칸: 공유 진도 저장소의 읽기 실패(5xx·연결·401·인증 미확인)는 빈 진도·브라우저 기록이 아니라 failed이고 다시 불러오기 버튼', async () => {
  // 이 브라우저에 로그인 전 기록이 있어도 계정 진도 칸에는 보여 주지 않아요
  const local = () => memStorage({ [STORAGE_KEYS.progress]: JSON.stringify({ '1-3': { seenAt: T(5), doneAt: null } }) });
  for (const [url, d] of [['/api/me/progress', 503], ['/api/me/progress', 'net'], ['/api/me/progress', 401], ['/api/auth/me', 503], ['/api/me/profile', 'net']]) {
    const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } }, down: { [url]: d } };
    const { store } = makeStores(flakyRoute(state), local());
    assert.deepEqual(meProgressState(store.getSnapshot()), { status: 'loading', progress: {} }, '읽기 전');
    assert.deepEqual(meProgressState(await store.refresh()), { status: 'failed', progress: {} }, `${url} ${d}`);
  }
  const { store } = makeStores(loggedOut, local());
  assert.deepEqual(meProgressState(await store.refresh()), { status: 'failed', progress: {} }, '로그아웃이면 브라우저 기록을 대신 보여 주지 않음');
  const ok = makeStores(loggedInRoute({ ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } } }), local()).store;
  const r = meProgressState(await ok.refresh());
  assert.equal(r.status, 'ready');
  assert.equal(r.progress['1-1'].seenAt, T(1));
  assert.equal(r.progress['1-3'], undefined);
  const modules = [{ id: 1, title: '처음' }];
  const html = renderToStaticMarkup(createElement(MeProgressView, { status: 'failed', progress: {}, lessons: LESSONS, modules, onRetry: () => {} }));
  assert.ok(html.includes('다시 불러오기'), html);
  assert.ok(!html.includes('아직 본 레슨이 없어요'), '실패를 빈 진도로 그리지 않음');
});

// ---------- 내 정보 진도 칸 ----------
test('내 정보 진도 칸: 가짜 /api/me/progress(1-1·1-2 seen, 1-1 done)로 1모듈 진도를 보여 줌', async () => {
  const f = fakeFetch(() => [
    200,
    { progress: { '1-1': { seenAt: T(1), doneAt: T(1, 1) }, '1-2': { seenAt: T(2), doneAt: null } }, progressEpoch: 0, startedAt: T(1) },
  ]);
  const r = await fetchProgress(f);
  assert.equal(r.status, 200);
  assert.deepEqual(f.calls.map((c) => [c.method, c.url]), [['GET', '/api/me/progress']]);
  const modules = JSON.parse(src('content/curriculum.json')).map((m) => ({ id: m.id, title: m.title }));
  const html = renderToStaticMarkup(createElement(MeProgressView, { status: 'ready', progress: r.progress, lessons: LESSONS, modules }));
  const m1 = /<li data-module-progress="1">(.*?)<\/li>/.exec(html)?.[1] ?? '';
  assert.ok(m1.includes(`<span class="mprog-n">2/${M1_TOTAL}</span>`), m1);
  assert.ok(m1.includes('다 본 레슨 1개'), m1);
  assert.ok(m1.includes(`1장 ${modules[0].title}`), m1);
  assert.ok(html.includes(`전체 레슨 ${LESSONS.length}개 중 2개를 봤어요. 그중 1개는 끝까지 봤어요.`), html);
  const m2 = /<li data-module-progress="2">(.*?)<\/li>/.exec(html)?.[1] ?? '';
  assert.ok(m2.includes('>0/'), m2);
  // 불러오는 중·실패·빈 진도
  assert.ok(renderToStaticMarkup(createElement(MeProgressView, { status: 'loading', progress: {}, lessons: LESSONS, modules })).includes('불러오고 있어요'));
  assert.ok(renderToStaticMarkup(createElement(MeProgressView, { status: 'failed', progress: {}, lessons: LESSONS, modules })).includes('role="alert"'));
  assert.ok(renderToStaticMarkup(createElement(MeProgressView, { status: 'ready', progress: {}, lessons: LESSONS, modules })).includes('아직 본 레슨이 없어요'));
});

// ---------- 화면 파일 소스 검사 ----------
test('레슨: seen은 실제 레슨(LessonFromQuery) 마운트 뒤 visitId(ref)와 함께, 대체 본문은 기록·퀴즈 저장 안 함', () => {
  const fromQuery = src('app/learn/[lesson]/LessonFromQuery.tsx');
  assert.match(fromQuery, /useRef<Visit \| null>/);
  assert.match(fromQuery, /markSeen\(visit\.lessonId, visit\.visitId\)/);
  assert.match(fromQuery, /useEffect\(\(\) => \{\s*const visit = visitFor\(visitRef\.current, lessonId, newUuid\);[\s\S]*send\.current\(visit\);\s*\}, \[lessonId\]\);/);
  // seen이 실패했으면 로그인 여부가 확인될 때 같은 방문으로 다시 보내요
  assert.match(fromQuery, /failedRef\.current !== visit\.visitId\) return;\s*send\.current\(visit\);\s*\}, \[known, loggedIn\]\);/);
  assert.match(fromQuery, /live end=\{<LessonEnd/);
  const page = src('app/learn/[lesson]/page.tsx');
  const fallback = /fallback=\{(<LessonBody[^\n]*?\/>)\}>/.exec(page)?.[1] ?? '';
  assert.ok(fallback && !fallback.includes('live'), '대체 본문은 live 없음');
  const body = src('app/learn/[lesson]/LessonBody.tsx');
  assert.match(body, /save=\{live\}/);
  assert.match(body, /live = false/);
});

test('퀴즈 화면: clientId는 ref에 고정, 세 문제를 다 답했을 때(allAnswered)만 저장, 레슨·수준 열쇠로 초기화', () => {
  const quiz = src('app/learn/[lesson]/Quiz.tsx');
  assert.match(quiz, /useRef<QuizAttemptId \| null>/);
  assert.match(quiz, /attemptFor\(attemptRef\.current, key, newUuid\)/);
  assert.match(quiz, /quizKey\(lessonId, level\)/);
  assert.match(quiz, /if \(!save \|\| !done\) return;/);
  assert.match(quiz, /const done = allAnswered\(picks, quiz\)/);
  assert.match(quiz, /gateRef\.current\.take/);
  // 답 상태는 시도 clientId에 묶어 A→B→A에도 예전 답이 남지 않아요
  assert.match(quiz, /const picksKey = attempt\.clientId/);
  assert.match(quiz, /picksFor\(state, picksKey, quiz\.length\)/);
  assert.match(quiz, /pickAnswer\(s, picksKey,/);
  // 열쇠가 바뀌면 답·저장 상태를 실제로 비워요(가려 두기만 하지 않아요)
  assert.match(quiz, /if \(shownKey !== key\) \{\s*setShownKey\(key\);\s*setState\(null\);\s*setSaved\(null\);/);
  // 레슨·수준이 바뀌면 퀴즈를 새로 마운트해요(답·결과·저장 상태가 함께 비워져요). 실제 화면 전환은 npm run screens '퀴즈 초기화'.
  const body = src('app/learn/[lesson]/LessonBody.tsx');
  assert.match(body, /<Quiz\s+key=\{quizKey\(lesson\.id, level\)\}/);
});

test("레슨 끝: '다 봤어요' 버튼과 사용자 입력(휠·터치·키·스크롤) 뒤 끝 표시 관찰로만 done", () => {
  const end = src('app/learn/[lesson]/LessonEnd.tsx');
  assert.match(end, /IntersectionObserver/);
  for (const ev of ['wheel', 'touchstart', 'keydown', 'scroll']) assert.ok(end.includes(`'${ev}'`), ev);
  assert.match(end, /isTrusted/);
  assert.match(end, /doneStep\(/);
  assert.match(end, /type: 'button'/);
  // 일시 오류로 실패하면 tracker를 풀어 다시 기록할 수 있어요
  assert.match(end, /shouldRetryDone\(result\)[\s\S]*doneFailed\(trackerRef\.current\)/);
});

// ---------- 로그인 뒤 늦게 끝난 이관 → 진도 다시 읽기 (components/ImportResume.tsx) ----------
// 이관 POST(/api/me/import)를 받아 계정 진도에 합치는 가짜 서버
function importingRoute(state) {
  const inner = loggedInRoute(state);
  return (method, url, body) => {
    if (url === '/api/me/import' && method === 'POST') {
      for (const p of body.progress) state.progress[p.lessonId] = { seenAt: p.seenAt ?? null, doneAt: p.doneAt ?? null };
      return [200, { ok: true }];
    }
    return inner(method, url, body);
  };
}

// 홈(HomeContinue·ModuleProgressLine)·내 정보(MeProgress)가 공유 진도 저장소를 구독하는 것처럼(useSyncExternalStore):
// 알림이 올 때마다 지금 스냅숏으로 다시 그려 마지막 그림을 들고 있어요. 그림은 실제 컴포넌트가 쓰는 같은 함수예요.
const MODULES = JSON.parse(src('content/curriculum.json')).map((m) => ({ id: m.id, title: m.title }));
function mountScreens(store) {
  const screens = {};
  const render = () => {
    const snap = store.getSnapshot();
    const t = continueTarget(true, snap.progress, IDS);
    screens.homeHref = t.href;
    screens.homeModule1 = snap.readFailed ? null : progressText(moduleProgress(snap.progress, LESSONS)[0].seen, M1_TOTAL);
    const me = meProgressState(snap);
    screens.meHtml = renderToStaticMarkup(createElement(MeProgressView, { status: me.status, progress: me.progress, lessons: LESSONS, modules: MODULES }));
  };
  render();
  store.subscribe(render);
  return screens;
}
const meModule1 = (html) => /<li data-module-progress="1">.*?<span class="mprog-n">(.*?)<\/span>/.exec(html)?.[1] ?? null;

test('MeProgress·홈은 같은 공유 진도 저장소를 구독함(독립 스냅숏 없음)', () => {
  const me = src('components/MeProgress.tsx');
  assert.match(me, /useLearnerProgress\(\)/);
  assert.match(me, /meProgressState\(snapshot\)/);
  assert.doesNotMatch(me, /useState|fetchProgress|fetch\(/, '자체 상태·자체 GET 없음');
  assert.match(me, /onRetry=\{\(\) => void store\.load\(\{ fresh: true \}\)\}/);
  const hook = src('components/useLearnerProgress.ts');
  assert.match(hook, /useSyncExternalStore\(store\.subscribe, store\.getSnapshot, store\.getServerSnapshot\)/);
});

test('이관 전 GET → 이관 성공 → 새로고침 없이 홈 링크·모듈 수와 /me 진도 칸이 바뀜', async () => {
  const browserProgress = { '1-1': { seenAt: T(1), doneAt: null }, '1-2': { seenAt: T(2), doneAt: null } };
  const storage = memStorage({ [STORAGE_KEYS.progress]: JSON.stringify(browserProgress) });
  beginImport('tester1', { storage, newId: seqId }); // finishAuth가 남긴 대기 스냅샷(3초 대기를 넘김)
  const state = { ticket: TICKET, epoch: 0, progress: {} };
  const { f, store } = makeStores(importingRoute(state), storage);
  const screens = mountScreens(store);
  const gets = () => f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'GET').length;

  // 도착 화면이 이관 전에 계정 진도를 먼저 읽음(빈 계정 진도)
  const first = await store.refresh();
  assert.equal(first.loggedIn, true);
  assert.deepEqual(first.progress, {});
  assert.equal(screens.homeHref, '/learn/1-1');
  assert.equal(screens.homeModule1, `0/${M1_TOTAL}`);
  assert.ok(screens.meHtml.includes('아직 본 레슨이 없어요'), screens.meHtml);

  // ImportResume: 남은 이관 성공 → 진도 다시 읽기. 구독 알림만으로 화면이 바뀌어요(전체 새로고침 없음).
  const before = gets();
  const status = await resumeImportAndRefresh({ storage, progress: store, resume: () => resumePendingImport({ storage, fetch: f }) });
  assert.equal(status, 'done');
  assert.equal(readImportPending(storage), null);
  assert.equal(gets(), before + 1, '이관이 끝나면 진도를 한 번 다시 읽음');
  assert.equal(screens.homeHref, '/learn/1-2', '홈 이어서 하기');
  assert.equal(screens.homeModule1, `2/${M1_TOTAL}`, '홈 1모듈 진도');
  assert.equal(meModule1(screens.meHtml), `2/${M1_TOTAL}`, '/me 진도 칸도 갱신');
  assert.ok(!screens.meHtml.includes('아직 본 레슨이 없어요'));
});

test('이관 완료 신호를 놓쳐도(다른 탭이 마지막 묶음을 먼저 처리) 다음 화면 이동(refresh)의 재검증으로 홈·/me가 맞춰짐', async () => {
  const state = { ticket: TICKET, epoch: 0, progress: {} };
  const { f, store } = makeStores(loggedInRoute(state));
  const screens = mountScreens(store);
  await store.refresh();
  assert.equal(screens.homeHref, '/learn/1-1');
  // 다른 탭의 이관이 계정 진도를 채움 — 이 탭은 완료 신호를 못 받음
  state.progress = { '1-1': { seenAt: T(1), doneAt: T(1, 1) }, '1-2': { seenAt: T(2), doneAt: null } };
  const n = f.calls.length;
  const p = store.refresh(); // 화면 이동(여러 컴포넌트가 동시에 불러도 한 번)
  const q = store.refresh();
  assert.equal(p, q);
  // 다시 읽는 동안에도 보여 주던 값은 그대로(빈 '불러오는 중'으로 깜빡이지 않음)
  assert.equal(meProgressState(store.getSnapshot()).status, 'ready');
  await p;
  const after = f.calls.slice(n);
  assert.deepEqual(after.map((c) => [c.method, c.url]), [['GET', '/api/me/progress']], '진도 GET 한 번(인증 재확인 없음)');
  assert.equal(screens.homeHref, '/learn/1-2');
  assert.equal(screens.homeModule1, `2/${M1_TOTAL}`);
  assert.equal(meModule1(screens.meHtml), `2/${M1_TOTAL}`);
  assert.ok(screens.meHtml.includes('다 본 레슨 1개'), screens.meHtml);
});

test('이관 재시도: 대기 스냅샷이 없으면 요청·다시 읽기 없음, 있으면 결과(retry-later·owner-changed·epoch-reset·오류)와 상관없이 다시 읽음', async () => {
  let invalidated = 0;
  const progress = { invalidate: async () => void invalidated++ };
  let resumed = 0;
  const resume = async () => {
    resumed++;
    return 'retry-later';
  };
  assert.equal(await resumeImportAndRefresh({ storage: memStorage(), progress, resume }), 'done');
  assert.equal(resumed, 0);
  assert.equal(invalidated, 0);

  const storage = memStorage({ [STORAGE_KEYS.progress]: JSON.stringify({ '1-1': { seenAt: T(1), doneAt: null } }) });
  beginImport('tester1', { storage, newId: seqId });
  assert.equal(await resumeImportAndRefresh({ storage, progress, resume }), 'retry-later');
  assert.equal(resumed, 1);
  assert.equal(invalidated, 1, '일부 묶음만 옮겼을 수 있어 다시 읽음');
  assert.equal(await resumeImportAndRefresh({ storage, progress, resume: async () => 'owner-changed' }), 'owner-changed');
  assert.equal(invalidated, 2, '다른 탭이 마지막 묶음을 처리했어도 다시 읽음');
  assert.equal(await resumeImportAndRefresh({ storage, progress, resume: async () => 'epoch-reset' }), 'epoch-reset');
  assert.equal(invalidated, 3);
  const boom = async () => {
    throw new Error('boom');
  };
  assert.equal(await resumeImportAndRefresh({ storage, progress, resume: boom }), 'retry-later');
  assert.equal(invalidated, 4);
  assert.equal(await resumeImportAndRefresh({ storage: null, progress, resume }), 'done', 'localStorage가 막혀도 오류 없음');
});

test('ImportResume: 페이지를 열 때 이관 재시도 뒤 진도를 다시 읽는 resumeImportAndRefresh를 부름', () => {
  assert.match(src('components/ImportResume.tsx'), /resumeImportAndRefresh\(\)/);
});

// ---------- 읽는 도중 성공한 쓰기 vs 늦게 도착한 진도 GET ----------
// 진도 GET과 POST를 붙잡아 둘 수 있는 가짜 서버.
// snapshotAtRequest: true면 GET이 도착한 순간(POST 커밋 전)의 진도로 응답을 만들어 두고, false면 풀어 줄 때의 진도로 만들어요.
function gatedRoute(state, { snapshotAtRequest = true } = {}) {
  const inner = loggedInRoute(state);
  const gates = { post: null, get: null };
  const hold = () => {
    let release;
    const p = new Promise((r) => (release = r));
    return { p, release };
  };
  const route = async (method, url, body) => {
    if (url === '/api/me/progress' && method === 'GET' && gates.get) {
      const g = gates.get;
      gates.get = null;
      const early = snapshotAtRequest ? JSON.parse(JSON.stringify(inner(method, url, body))) : null;
      route.getArrived = true;
      await g.p;
      return early ?? inner(method, url, body);
    }
    if (method === 'POST' && gates.post) {
      const g = gates.post;
      gates.post = null;
      route.postArrived = true;
      await g.p;
    }
    return inner(method, url, body);
  };
  route.holdGet = () => (gates.get = hold());
  route.holdPost = () => (gates.post = hold());
  return route;
}
const until = async (cond) => {
  for (let i = 0; i < 1000 && !cond(); i++) await new Promise((r) => setImmediate(r));
  assert.ok(cond(), '기다리던 요청이 오지 않음');
};

for (const kind of ['seen', 'done']) {
  test(`늦게 도착한 진도 GET이 그사이 성공한 ${kind} 기록을 덮지 않음(이관된 다른 레슨도 유지, 뒤 refresh에도 유지)`, async () => {
    const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } } };
    const route = gatedRoute(state);
    const { f, store } = makeStores(route);
    await store.load();
    const gets = () => f.calls.filter((c) => c.url === '/api/me/progress' && c.method === 'GET').length;

    // ① POST 보류
    const post = route.holdPost();
    const write = kind === 'seen' ? store.markSeen('1-3', seqId()) : store.markDone('1-1');
    await until(() => route.postArrived);
    // ② 이관 완료(1-2가 계정에 들어옴) → 다시 읽기 시작, GET은 POST 커밋 전 값으로 응답을 만들어 둠
    state.progress['1-2'] = { seenAt: T(2), doneAt: null };
    const get = route.holdGet();
    const reread = store.invalidate();
    await until(() => route.getArrived);
    // ③ POST 200 반영
    post.release();
    assert.equal(await write, 'server');
    const after = store.getSnapshot().progress;
    if (kind === 'seen') assert.equal(after['1-3'].seenAt, T(7));
    else assert.equal(after['1-1'].doneAt, T(8));
    // ④ 이전 GET 응답 해제
    get.release();
    await reread;
    const check = (p) => {
      if (kind === 'seen') assert.equal(p['1-3']?.seenAt, T(7), '성공한 seen 유지');
      else assert.equal(p['1-1']?.doneAt, T(8), '성공한 done 유지');
      assert.equal(p['1-2']?.seenAt, T(2), '이관된 레슨 유지');
      assert.equal(p['1-1']?.seenAt, T(1));
    };
    check(store.getSnapshot().progress);
    // 다음 화면 이동의 재검증 GET 뒤에도 그대로
    const n = gets();
    await store.refresh();
    assert.equal(gets(), n + 1);
    check(store.getSnapshot().progress);
  });
}

test('늦게 도착한 진도 GET: 그사이 초기화(epoch 변경)됐으면 이전 epoch의 성공한 쓰기를 되살리지 않음', async () => {
  const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } } };
  const route = gatedRoute(state, { snapshotAtRequest: false });
  const { settings, store } = makeStores(route);
  await store.load();
  const post = route.holdPost();
  const write = store.markDone('1-1');
  await until(() => route.postArrived);
  const get = route.holdGet();
  const reread = store.invalidate();
  await until(() => route.getArrived);
  post.release();
  assert.equal(await write, 'server');
  // 초기화: 계정 진도가 비고 epoch가 올라감 → GET은 초기화 뒤 값으로 응답
  state.progress = {};
  state.epoch = 1;
  get.release();
  await reread;
  assert.deepEqual(store.getSnapshot().progress, {}, '초기화 전 쓰기를 합치지 않음');
  assert.equal(settings.server.session.progressEpoch, 1);
});

test('늦게 도착한 진도 GET: 계정(세션 티켓)이 바뀌었으면 이전 계정의 응답·쓰기를 반영하지 않음', async () => {
  const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } } };
  const route = gatedRoute(state);
  const { settings, store } = makeStores(route);
  await store.load();
  const post = route.holdPost();
  const write = store.markDone('1-1');
  await until(() => route.postArrived);
  const get = route.holdGet();
  const reread = store.invalidate();
  await until(() => route.getArrived);
  post.release();
  assert.equal(await write, 'server');
  // 다른 탭에서 다른 계정으로 로그인: 새 티켓, 빈 진도. 그 뒤 다시 읽기(invalidate)가 새 계정 진도를 읽어요.
  state.ticket = 'b'.repeat(64);
  state.progress = {};
  const next = store.invalidate();
  await next;
  assert.deepEqual(store.getSnapshot().progress, {});
  // 이전 계정의 GET 응답이 이제 도착해도 화면·세션 epoch에 아무것도 되살리지 않아요.
  get.release();
  await reread;
  assert.deepEqual(store.getSnapshot().progress, {});
  assert.equal(settings.server.session.sessionTicket, 'b'.repeat(64));
});

// ---------- 읽는 도중 인증이 바뀜(다른 탭의 로그아웃·계정 전환): settings.load()만으로 관측 ----------
for (const change of ['logout', 'ticket']) {
  const label = change === 'logout' ? '로그아웃' : '세션 티켓 변경';
  test(`이전 진도 GET 보류 → 설정 저장소 load()만으로 ${label} 관측 → 이전 200 해제: 옛 진도·인증 상태·epoch 미반영`, async () => {
    const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: T(1, 1) }, '1-2': { seenAt: T(2), doneAt: null } } };
    const inner = gatedRoute(state);
    let out = false;
    const route = async (method, url, body) => {
      if (out && url === '/api/auth/me') return [200, { user: null }];
      return inner(method, url, body);
    };
    const storage = memStorage({ [STORAGE_KEYS.progress]: JSON.stringify({ '1-3': { seenAt: T(5), doneAt: null } }) });
    const { settings, store } = makeStores(route, storage);
    const screens = mountScreens(store);
    await store.refresh();
    assert.equal(screens.homeHref, '/learn/1-2');
    const session0 = settings.server.session;
    const wantLoggedIn = change !== 'logout';

    // 화면 이동: 재검증 GET이 옛 계정 기준(epoch 3)으로 응답을 만들어 두고 보류돼요
    state.epoch = 3;
    const get = inner.holdGet();
    const pending = store.refresh();
    await until(() => inner.getArrived);
    state.epoch = 0;
    // 다른 탭에서 로그아웃 / 다른 계정으로 로그인 — 이 탭은 헤더가 설정 저장소를 다시 읽어서만 알아요(invalidate 직접 호출 없음)
    if (change === 'logout') {
      out = true;
    } else {
      state.ticket = 'b'.repeat(64);
      state.progress = { '2-1': { seenAt: T(9), doneAt: null } };
      state.epoch = 7;
    }
    const s = await settings.load();
    assert.equal(s.loggedIn, wantLoggedIn);
    await until(() => store.getSnapshot().loggedIn === wantLoggedIn && !store.getSnapshot().progress['1-2']);

    // 이제 옛 계정의 200이 도착해도 아무것도 되살리지 않아요
    get.release();
    const done = await pending;
    await new Promise((r) => setImmediate(r));
    const snap = store.getSnapshot();
    assert.equal(done, snap, '보류됐던 호출자도 새 기준의 결과를 받음');
    assert.equal(snap.progress['1-1'], undefined, '옛 계정 진도 미반영');
    assert.equal(snap.progress['1-2'], undefined);
    if (change === 'logout') {
      assert.equal(snap.loggedIn, false, '로그인 상태로 되돌아가지 않음');
      assert.deepEqual(Object.keys(snap.progress), ['1-3'], '로그아웃이면 브라우저 기록');
      assert.equal(session0.progressEpoch, 0, '옛 응답의 epoch(3)를 세션에 반영하지 않음');
      assert.equal(meProgressState(snap).status, 'failed', '/me는 브라우저 기록을 계정 진도로 보여 주지 않음');
    } else {
      assert.equal(snap.loggedIn, true);
      assert.deepEqual(Object.keys(snap.progress), ['2-1'], '새 계정 진도');
      assert.equal(settings.server.session.sessionTicket, 'b'.repeat(64));
      assert.equal(settings.server.session.progressEpoch, 7, '옛 응답의 epoch(3)로 덮지 않음');
      assert.equal(meModule1(screens.meHtml), `0/${M1_TOTAL}`);
      assert.equal(screens.homeHref, '/learn/2-1');
    }
    // 다음 화면 이동도 옛 계정 진도를 꺼내지 않아요
    const again = await store.refresh();
    assert.equal(again.progress['1-1'], undefined);
    assert.equal(again.loggedIn, wantLoggedIn);
  });
}

test('진도 GET 보류 중 인증 확인이 일시 실패(미확인)로 바뀌면 옛 200을 반영하지 않고 미확인으로 다시 맞춤', async () => {
  const state = { ticket: TICKET, epoch: 0, progress: { '1-1': { seenAt: T(1), doneAt: null } } };
  const inner = gatedRoute(state);
  let authDown = false;
  const route = async (method, url, body) => {
    if (authDown && url === '/api/auth/me') return [503, {}];
    return inner(method, url, body);
  };
  const { settings, store } = makeStores(route);
  await store.refresh();
  const get = inner.holdGet();
  const pending = store.refresh();
  await until(() => inner.getArrived);
  authDown = true;
  assert.equal((await settings.load()).loggedIn, null);
  get.release();
  const snap = await pending;
  assert.equal(snap.loggedIn, null);
  assert.equal(snap.progress['1-1'], undefined);
  assert.equal(needsRetry(snap), true, '다음 화면 이동 때 다시 확인');
});
