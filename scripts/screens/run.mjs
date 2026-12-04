// 두 크기 화면 테스트: 빌드된 앱을 next start로 띄우고 chromium으로 찍고 검사해요.
// 사용: npm run build && npm run screens   (CI screens 잡도 같은 순서)
// 결과: SCREENS_DIR(기본 .screens)에 desktop-*.png·mobile-*.png 12장 + 시트 2장 + 홈 진도 10장. 검사가 하나라도 어긋나면 종료 코드 1.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import {
  HOME_PROGRESS,
  LESSON_PROGRESS_FLOW,
  LEVEL_KEYS,
  LOGIN_REDIRECTS,
  LONG_NAME_ME,
  LONG_NAME_PAGES,
  ME_PATH,
  OVERFLOW_PROBE,
  PAGES,
  SHEET_FLOW,
  SIZES,
  boxInside,
  sheetPlacement,
  documentWidth,
  expectedDirection,
  expectedPracticeBlocks,
  expectedLedes,
  hasHorizontalScroll,
  isLoggedOutMe,
  isLoginRedirect,
  layoutDirection,
  levelPath,
  moduleProgressText,
  normalizeText,
  shotName,
} from './checks.mjs';

const ROOT = process.cwd();
const OUT = resolve(ROOT, process.env.SCREENS_DIR || '.screens');
const WAIT_MS = 15000;

const failures = [];
const ok = (msg) => console.log(`  ✓ ${msg}`);
const fail = (msg) => {
  failures.push(msg);
  console.log(`  ✗ ${msg}`);
};
const check = (cond, msg) => (cond ? ok(msg) : fail(msg));

function readLesson(id) {
  const [mod] = id.split('-');
  return JSON.parse(readFileSync(join(ROOT, 'content/lessons', mod, `${id}.json`), 'utf8'));
}

function freePort() {
  return new Promise((res, rej) => {
    const srv = createServer();
    srv.unref();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => res(port));
    });
  });
}

function startServer(port) {
  const bin = join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [bin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  });
  child.stdout.on('data', (d) => process.stdout.write(`[next] ${d}`));
  child.stderr.on('data', (d) => process.stderr.write(`[next] ${d}`));
  return child;
}

function stopServer(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  try {
    // detached로 띄웠으니 프로세스 그룹째 끝내요(next가 띄운 자식까지).
    if (process.platform !== 'win32') process.kill(-child.pid, 'SIGTERM');
    else child.kill('SIGTERM');
  } catch {
    try {
      child.kill('SIGKILL');
    } catch {
      /* 이미 끝남 */
    }
  }
}

async function waitReady(base, child, timeoutMs = 60000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (child.exitCode !== null) throw new Error(`next start가 종료됐어요(코드 ${child.exitCode})`);
    try {
      const r = await fetch(base + '/');
      if (r.ok) return;
    } catch {
      /* 아직 준비 안 됨 */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('next start가 준비되지 않았어요(시간 초과)');
}

// 창 폭은 window.innerWidth가 아니라 컨텍스트에 설정한 폭(390·1280)을 기준으로 해요.
// isMobile 창에서는 넘치는 내용에 맞춰 innerWidth도 커지기 때문이에요.
async function measureWidths(page, size) {
  const widths = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.body ? document.body.scrollWidth : 0,
  ]);
  const viewport = page.viewportSize()?.width ?? NaN;
  return { doc: documentWidth(widths), viewport: Math.min(viewport, size.width) };
}

async function noHorizontalScroll(page, size, label) {
  const { doc, viewport } = await measureWidths(page, size);
  check(!hasHorizontalScroll(doc, viewport), `${label}: 가로 스크롤 없음 (문서 ${doc}px, 화면 ${viewport}px)`);
}

// 넘침 판정 자체가 이 브라우저 설정에서 통하는지 시험 페이지로 먼저 확인해요.
async function probeOverflowCheck(page, size) {
  await page.setContent(OVERFLOW_PROBE.wide);
  const wide = await measureWidths(page, size);
  check(hasHorizontalScroll(wide.doc, wide.viewport), `${size.name} 시험: 넓은 칸(2000px)을 넘침으로 잡음 (문서 ${wide.doc}px, 화면 ${wide.viewport}px)`);
  await page.setContent(OVERFLOW_PROBE.fit);
  const fit = await measureWidths(page, size);
  check(!hasHorizontalScroll(fit.doc, fit.viewport), `${size.name} 시험: 맞는 칸은 넘침 아님 (문서 ${fit.doc}px, 화면 ${fit.viewport}px)`);
}

async function ledeShows(page, text) {
  const want = normalizeText(text);
  try {
    await page.waitForFunction(
      (w) => [...document.querySelectorAll('p.lede')].some((el) => el.textContent.replace(/\s+/g, ' ').trim() === w && el.offsetParent !== null),
      want,
      { timeout: WAIT_MS },
    );
    return true;
  } catch {
    return false;
  }
}

async function checkHome(page, label) {
  const n = await page.locator('section.modules > ol > li').count();
  check(n === 10, `${label}: 홈 모듈 항목 10개 (${n}개)`);
}

async function checkStart(page, label) {
  const levels = await page.locator('input[name="level"]').count();
  const unsure = await page.locator('label.choice.unsure', { hasText: '잘 모르겠어요' }).count();
  const ais = await page.locator('input[name="ai"]').count();
  check(levels === 5 && unsure === 1, `${label}: 수준 선택지 4개 + '잘 모르겠어요' (${levels}개, 모르겠어요 ${unsure})`);
  check(ais === 4, `${label}: AI 선택지 4개 (${ais}개)`);
}

const PENDING = '확인 중';

// 설문 요금제 표시·독립 선택·완료 링크와, 이동한 레슨의 제목·안내·알약을 검사해요.
// 다른 페이지로 이동하므로 start 스크린샷을 찍은 뒤에 불러요.
// 설문 저장은 DB 없이 page.route로 /api/me/profile을 가짜로 돌려줘요: 로그인한 것처럼 GET 200(세션 티켓) → PUT 200.
const FAKE_TICKET = 'f'.repeat(64);
async function fakeLoggedInProfile(page) {
  const puts = [];
  await page.route((url) => url.pathname === '/api/me/profile', (route) => {
    const req = route.request();
    if (req.method() === 'PUT') {
      const body = JSON.parse(req.postData() || '{}');
      puts.push(body);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ profile: body.profile, applied: true }) });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ profile: null, progressEpoch: 0, startedAt: null, loginId: 'sample01', sessionTicket: FAKE_TICKET }),
    });
  });
  // 4단계: 로그인 상태의 레슨은 진도를 계정에서 읽고(GET) seen·done·퀴즈를 계정에 써요(POST) — 같은 가짜 로그인으로 200.
  await page.route((url) => url.pathname === '/api/me/progress' || url.pathname === '/api/me/quiz', (route) => {
    const req = route.request();
    const quiz = new URL(req.url()).pathname === '/api/me/quiz';
    let body;
    if (req.method() === 'GET') body = quiz ? { quiz: [], progressEpoch: 0 } : { progress: {}, progressEpoch: 0, startedAt: null };
    else {
      const sent = JSON.parse(req.postData() || '{}');
      const now = new Date().toISOString();
      body = quiz
        ? { ok: true, added: true, clientId: sent.clientId }
        : { lessonId: sent.lessonId, previousSeenAt: null, progress: { seenAt: sent.seen ? now : null, doneAt: sent.done ? now : null } };
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return puts;
}

async function checkStartFlow(page, base, label) {
  const puts = await fakeLoggedInProfile(page);
  await page.goto(base + '/start', { waitUntil: 'networkidle' });
  const pick = (sel) => page.locator(`label:has(${sel})`).first().click();
  await page.locator('input[name="level"][value="beginner"]').evaluate((el) => el.closest('label').click());
  await pick('input[name="ai"][value="chatgpt"]');
  await pick('input[name="ai"][value="gemini"]');
  const area = page.locator('fieldset', { has: page.locator('[role="radiogroup"]') }).first();
  const text = await area.innerText();
  check(!text.includes('TODO'), `${label}: 요금제 영역에 TODO 없음`);
  for (const ai of ['chatgpt', 'gemini']) {
    const n = await page.locator(`[data-plan-pending="${ai}"]`).count();
    const t = n === 1 ? await page.locator(`[data-plan-pending="${ai}"]`).innerText() : '';
    check(n === 1 && t.includes(PENDING), `${label}: ${ai} 줄에 확인 중 안내 한 번 (${n}개)`);
  }
  await pick('input[name="plan-chatgpt"][value="go"]');
  await pick('input[name="plan-gemini"][value="ai-pro"]');
  const checkedOf = (name, value) => page.locator(`input[name="${name}"][value="${value}"]`).isChecked();
  check((await checkedOf('plan-chatgpt', 'go')) && (await checkedOf('plan-gemini', 'ai-pro')), `${label}: ChatGPT Go와 Gemini Google AI Pro가 동시에 선택됨`);
  await pick('input[name="plan-gemini"][value="free"]');
  check((await checkedOf('plan-chatgpt', 'go')) && (await checkedOf('plan-gemini', 'free')), `${label}: Gemini를 무료로 바꿔도 ChatGPT Go 유지`);

  const link = page.locator('a.btn');
  let linked = true;
  try {
    await link.first().waitFor({ state: 'visible', timeout: WAIT_MS });
  } catch {
    linked = false;
  }
  check(linked, `${label}: 완료 링크(a.btn) 나타남`);
  if (!linked) return;
  await Promise.all([page.waitForURL(/\/learn\/1-1\?/, { timeout: WAIT_MS }), link.first().click()]);
  await page.unroute((url) => url.pathname === '/api/me/profile');
  const put = puts[0];
  check(
    puts.length === 1 && put.ticket === FAKE_TICKET && put.profile?.level === 'beginner' && put.profile?.ais?.length === 2,
    `${label}: 로그인 상태면 설문을 세션 티켓과 함께 PUT /api/me/profile로 저장 (${puts.length}번)`,
  );
  const url = new URL(page.url());
  const aiQ = url.searchParams.get('ai') ?? '';
  check(url.searchParams.get('level') === 'beginner' && aiQ.includes('chatgpt:go'), `${label}: 이동 주소 level=beginner, ai에 chatgpt:go (${url.search})`);

  // 이동한 레슨: ChatGPT(Go)·Gemini(무료) 블록
  const blockOf = (name) => page.locator('section.practice .pr-ai', { has: page.locator('h3', { hasText: name }) });
  const info = async (name) => {
    const b = blockOf(name).first();
    try {
      await b.waitFor({ state: 'visible', timeout: WAIT_MS });
    } catch {
      return null;
    }
    return b.evaluate((el) => {
      const h3 = el.querySelector('h3');
      const title = [...h3.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
      const notes = [...el.querySelectorAll('.pr-unverified')];
      return { title, count: notes.length, reasons: notes.length ? notes[0].getAttribute('data-unverified') : '' };
    });
  };
  const gpt = await info('ChatGPT');
  check(!!gpt && gpt.title.includes('Go') && !gpt.title.includes('TODO'), `${label}: ChatGPT 블록 제목에 Go, TODO 없음 (${gpt?.title})`);
  const gr = (gpt?.reasons ?? '').split(' ');
  check(!!gpt && gpt.count === 1 && gr.includes('plan') && gr.includes('content'), `${label}: ChatGPT 안내 한 번, data-unverified에 plan·content (${gpt?.count}, '${gpt?.reasons}')`);
  const gem = await info('Gemini');
  check(!!gem && gem.count === 1 && !(gem.reasons ?? '').split(' ').includes('plan'), `${label}: Gemini 무료 블록 안내 한 번, plan 없음 (${gem?.count}, '${gem?.reasons}')`);
  const pill = page.locator('button.pill').first();
  const title = (await pill.getAttribute('title')) ?? '';
  const aria = (await pill.getAttribute('aria-label')) ?? '';
  const pillText = await pill.innerText();
  check(title.includes(PENDING) && aria.includes(PENDING), `${label}: 알약 title·aria-label에 확인 중 문구`);
  check(!pillText.includes('TODO') && !title.includes('TODO') && !aria.includes('TODO'), `${label}: 알약에 TODO 없음`);
}

// 로그인 전(profile GET 401)이면 설문 결과가 이 브라우저('ait:profile')에 저장되는지 확인해요.
// 401은 로그인 전이라는 정상 신호라 이 페이지의 콘솔은 검사하지 않고, 스크린샷 장수에도 넣지 않아요.
async function checkStartSavesToBrowser(context, base, label) {
  const page = await context.newPage();
  await page.route((url) => url.pathname === '/api/me/profile', (route) =>
    route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: '로그인이 필요해요.' }) }),
  );
  try {
    await page.goto(base + '/start', { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.removeItem('ait:profile'));
    await page.locator('input[name="level"][value="beginner0"]').evaluate((el) => el.closest('label').click());
    await page.locator('label:has(input[name="ai"][value="none"])').first().click();
    const link = page.locator('a.btn').first();
    await link.waitFor({ state: 'visible', timeout: WAIT_MS });
    await Promise.all([page.waitForURL(/\/learn\/1-1\?/, { timeout: WAIT_MS }), link.click()]);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ait:profile') || 'null'));
    check(
      !!saved && saved.level === 'beginner0' && saved.ais?.[0]?.ai === 'none' && typeof saved.updatedAt === 'string',
      `${label}: 로그인 전이면 설문을 브라우저(ait:profile)에 저장하고 1-1로 이동`,
    );
  } catch (err) {
    fail(`${label}: 로그인 전 설문 저장 확인 실패 (${err?.message ?? err})`);
  } finally {
    await page.close();
  }
}

async function checkDiagram(page, label, sizeName) {
  const boxes = await page.locator('figure.dg-fig .dg-grid > .dg-col, figure.dg-fig .dg-grid > li > .dg-col').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top) };
    }),
  );
  const dir = layoutDirection(boxes);
  const want = expectedDirection(sizeName);
  check(dir === want, `${label}: 도식 ${want === 'horizontal' ? '가로' : '세로'} 배치 (판정 ${dir}, 칸 ${boxes.length}개)`);
}

async function checkLesson13(page, base, label, sizeName) {
  const ledes = expectedLedes(readLesson('1-3'));
  check(await ledeShows(page, ledes.beginner), `${label}: beginner explain[0] 보임`);
  await checkDiagram(page, label, sizeName);
  for (const lv of LEVEL_KEYS) {
    await page.goto(base + levelPath('1-3', lv));
    check(await ledeShows(page, ledes[lv]), `${label}: ?level=${lv} → ${lv} explain[0] 보임`);
  }
}

async function checkLesson31(page, label, sizeName) {
  const ledes = expectedLedes(readLesson('3-1'));
  check(await ledeShows(page, ledes.advanced), `${label}: advanced explain[0] 보임`);
  const claude = page.locator('section.practice .pr-ai h3', { hasText: 'Claude' }).first();
  let seen = false;
  try {
    await claude.waitFor({ state: 'visible', timeout: WAIT_MS });
    seen = true;
  } catch {
    /* 없음 */
  }
  check(seen, `${label}: Claude 실습 블록 보임`);
  await checkDiagram(page, label, sizeName);
}

async function checkAccountForm(page, label, kind) {
  const ids = kind === 'signup'
    ? ['signup-displayName', 'signup-loginId', 'signup-password', 'signup-passwordConfirm', 'signup-agree']
    : ['login-id', 'login-password'];
  let labelled = 0;
  for (const id of ids) {
    if ((await page.locator(`label[for="${id}"]`).count()) === 1 && (await page.locator(`#${id}`).count()) === 1) labelled += 1;
  }
  check(labelled === ids.length, `${label}: 입력 칸 ${ids.length}개에 라벨 연결 (${labelled}개)`);
  const submit = await page.locator('main form button[type="submit"]').count();
  check(submit === 1, `${label}: 제출 버튼 1개 (${submit}개)`);
  if (kind === 'signup') {
    const links = await page.locator('label[for="signup-agree"] a[href="/terms"], label[for="signup-agree"] a[href="/privacy"]').count();
    check(links === 2, `${label}: 동의 칸에 약관·개인정보 링크 (${links}개)`);
  }
}

// 상단 바 로그인 표시가 부르는 /api/auth/me가 DB 없이 200 user:null인지 확인해요.
async function checkMeResponse(mePromise, label) {
  try {
    const res = await mePromise;
    let body = null;
    try {
      body = await res.json();
    } catch {
      /* 본문 없음 */
    }
    check(isLoggedOutMe(res.status(), body), `${label}: ${ME_PATH} 200 user:null (상태 ${res.status()}, user ${JSON.stringify(body?.user)})`);
  } catch (err) {
    fail(`${label}: ${ME_PATH} 응답을 못 받았어요 (${err?.message ?? err})`);
  }
}

async function checkLoginLink(page, label) {
  let shown = false;
  try {
    await page.locator('header.mast a.who', { hasText: '로그인' }).first().waitFor({ state: 'visible', timeout: WAIT_MS });
    shown = true;
  } catch {
    /* 없음 */
  }
  check(shown, `${label}: 상단 바 '로그인' 링크 보임`);
}

// 로그인한 사용자 이름이 최대 길이(20자)여도 상단 바가 화면 폭을 넘지 않는지 확인해요.
// /api/auth/me 응답만 가짜로 돌려주고(DB 없음), 스크린샷 장수에는 넣지 않아요.
async function checkLongName(context, base, size) {
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err?.message ?? err}`));
  await page.route((url) => url.pathname === ME_PATH, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LONG_NAME_ME) }),
  );
  // 로그인 상태면 '내 AI' 저장값을 계정에서 읽어요(GET /api/me/profile) — 같은 가짜 로그인으로 돌려줘요.
  await fakeLoggedInProfile(page);
  const name = LONG_NAME_ME.user.displayName;
  for (const path of LONG_NAME_PAGES) {
    const label = `${size.name} ${path} (긴 이름 로그인)`;
    console.log(`\n${label}`);
    await page.goto(base + path, { waitUntil: 'networkidle' });
    const who = page.locator('header.mast a.who[href="/me"]').first();
    let shown = false;
    try {
      await who.waitFor({ state: 'visible', timeout: WAIT_MS });
      shown = true;
    } catch {
      /* 없음 */
    }
    check(shown, `${label}: 상단 바 '${name} 님' 링크 보임`);
    await noHorizontalScroll(page, size, label);
    const viewport = Math.min(page.viewportSize()?.width ?? NaN, size.width);
    const boxes = await page.locator('header.mast .brand, header.mast .me .pill, header.mast a.who').evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { cls: el.className, left: r.left, right: r.right };
      }),
    );
    const outside = boxes.filter((b) => !boxInside(b, viewport));
    check(boxes.length === 3 && outside.length === 0, `${label}: 상단 바 항목이 화면 안 (${boxes.length}개, 넘침 ${outside.map((b) => `${b.cls}→${Math.round(b.right)}px`).join(', ') || '없음'})`);
  }
  check(errors.length === 0, `${size.name} 긴 이름 로그인: 콘솔 오류 없음${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
  await page.close();
}

// '내 AI' 시트: 공유 쿼리가 있는 레슨 주소에서 '바꾸기'로 열고 Esc·포커스 복귀·Tab 가두기를 본 뒤,
// AI 빼기·더하기·요금제·수준을 바꿔 저장 → 주소에서 level·ai가 빠지고 본문·알약에 바로 반영, 새로 고쳐도 유지,
// 다음 레슨 링크에 옛 쿼리 없음. 로그인 전(브라우저 저장)과 로그인 상태(세션 티켓 PUT, 가짜 응답) 둘 다 확인해요.
// 로그인 전 저장은 profile GET 401(로그인 전이라는 정상 신호)이 콘솔에 찍혀서 이 페이지의 콘솔은 검사하지 않아요.
// 시트를 연 모습을 크기마다 한 장(sheet) 찍어요(PAGES 장수와 따로).
async function checkSheetFlow(context, base, size, sheetShots) {
  const f = SHEET_FLOW;
  const label = `${size.name} 내 AI 시트`;
  console.log(`\n${label}`);
  const page = await context.newPage();
  const ledes = expectedLedes(readLesson(f.lesson));
  const active = () => page.evaluate(() => {
    const el = document.activeElement;
    return el ? { cls: el.className || '', id: el.id || '', text: (el.textContent || '').trim(), inSheet: !!el.closest('[role="dialog"]') } : null;
  });
  const dialog = page.locator('[role="dialog"]#my-ai-sheet');
  try {
    await page.goto(base + f.from, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.removeItem('ait:profile'));
    await page.reload({ waitUntil: 'networkidle' });
    check(await ledeShows(page, ledes[f.startLevel]), `${label}: 공유 쿼리(${f.startLevel}) 본문 보임`);

    const change = page.locator('header.mast button.textbtn.change');
    check(await change.isVisible(), `${label}: 상단 '바꾸기' 버튼이 보임`);
    await change.click();
    await dialog.waitFor({ state: 'visible', timeout: WAIT_MS });
    const first = await active();
    check(!!first?.inSheet, `${label}: 열면 포커스가 시트 안 (${first?.id || first?.cls})`);
    await noHorizontalScroll(page, size, `${label}(열림)`);
    await page.waitForTimeout(300); // 여는 움직임(0.2초)이 끝난 뒤 재고 찍어요
    const r = await dialog.boundingBox();
    const box = r ? { left: r.x, top: r.y, right: r.x + r.width, bottom: r.y + r.height, width: r.width } : null;
    const vp = { width: Math.min(page.viewportSize()?.width ?? NaN, size.width), height: size.height };
    check(sheetPlacement(box, vp, size.name), `${label}: ${size.name === 'desktop' ? '오른쪽' : '아래'} 시트 자리 (${JSON.stringify(box)})`);
    const file = join(OUT, shotName(size.name, f.slug));
    await page.screenshot({ path: file });
    sheetShots.push(file);

    // Tab 가두기: 제목에서 Shift+Tab → 마지막(취소), 거기서 Tab → 처음(닫기)
    await page.keyboard.press('Shift+Tab');
    const last = await active();
    check(!!last?.inSheet && last.text === '취소', `${label}: Shift+Tab은 시트 마지막 칸(취소)으로 (${last?.text})`);
    await page.keyboard.press('Tab');
    const wrap = await active();
    check(!!wrap?.inSheet && wrap.cls.includes('aisheet-close'), `${label}: 끝에서 Tab은 시트 처음 칸(닫기)으로 (${wrap?.cls})`);

    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached', timeout: WAIT_MS });
    const back = await active();
    check(back?.cls.includes('change'), `${label}: Esc로 닫으면 '바꾸기'로 포커스 복귀 (${back?.cls})`);

    // 알약으로 다시 열어 바꾸고 저장
    await page.locator('header.mast button.pill').click();
    await dialog.waitFor({ state: 'visible', timeout: WAIT_MS });
    await dialog.locator(`[data-ai="${f.remove}"] button.aisheet-x`).click();
    await dialog.locator('button.sheet-add').click();
    await dialog.locator(`button[data-add="${f.add}"]`).click();
    await dialog.locator(`input[name="sheet-plan-${f.add}"][value="${f.addPlan}"]`).evaluate((el) => el.closest('label').click());
    await dialog.locator(`input[name="sheet-level"][value="${f.saveLevel}"]`).evaluate((el) => el.closest('label').click());
    await dialog.locator('.aisheet-foot button.btn:not(.outline)').click();
    await dialog.waitFor({ state: 'detached', timeout: WAIT_MS });
    await page.waitForURL((u) => !u.searchParams.has('level') && !u.searchParams.has('ai'), { timeout: WAIT_MS });
    check(true, `${label}: 저장 뒤 주소에서 level·ai가 빠짐 (${page.url().replace(base, '')})`);
    check(await ledeShows(page, ledes[f.saveLevel]), `${label}: 저장한 수준(${f.saveLevel}) 본문이 바로 보임`);
    const pillText = await page.locator('header.mast button.pill').innerText();
    check(pillText.includes('ChatGPT') && !pillText.includes('Claude'), `${label}: 알약에 저장한 AI (${pillText.trim()})`);
    const focused = await active();
    check(focused?.cls.includes('pill'), `${label}: 저장해 닫으면 연 알약으로 포커스 복귀 (${focused?.cls})`);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ait:profile') || 'null'));
    check(saved?.level === f.saveLevel && saved?.ais?.[0]?.ai === f.add, `${label}: 로그인 전이면 브라우저(ait:profile)에 저장`);
    const nextHref = await page.locator('nav.next a.go').getAttribute('href');
    check(nextHref === f.next, `${label}: 다음 레슨 링크에 옛 쿼리 없음 (${nextHref})`);

    await page.reload({ waitUntil: 'networkidle' });
    check(await ledeShows(page, ledes[f.saveLevel]), `${label}: 새로 고쳐도 저장한 수준 유지`);
    const pillAfter = await page.locator('header.mast button.pill').innerText();
    check(pillAfter.includes('ChatGPT'), `${label}: 새로 고쳐도 알약 유지 (${pillAfter.trim()})`);

    // 공유 링크가 저장값보다 먼저: 쿼리로 열면 쿼리 값
    await page.goto(base + f.from, { waitUntil: 'networkidle' });
    check(await ledeShows(page, ledes[f.startLevel]), `${label}: 저장값이 있어도 공유 쿼리가 먼저`);
  } catch (err) {
    fail(`${label}: 확인 실패 (${err?.message ?? err})`);
  } finally {
    await page.close();
  }

  // 로그인 상태(가짜 응답): 세션 티켓을 붙여 PUT /api/me/profile, 브라우저에는 쓰지 않음
  const page2 = await context.newPage();
  const label2 = `${size.name} 내 AI 시트(로그인)`;
  const errors = [];
  page2.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  try {
    await page2.route((url) => url.pathname === ME_PATH, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LONG_NAME_ME) }),
    );
    const puts = await fakeLoggedInProfile(page2);
    await page2.goto(base + f.from, { waitUntil: 'networkidle' });
    await page2.evaluate(() => localStorage.removeItem('ait:profile'));
    await page2.locator('header.mast button.textbtn.change').click();
    const d2 = page2.locator('[role="dialog"]#my-ai-sheet');
    await d2.waitFor({ state: 'visible', timeout: WAIT_MS });
    await d2.locator('input[name="sheet-level"][value="intermediate"]').evaluate((el) => el.closest('label').click());
    await d2.locator('.aisheet-foot button.btn:not(.outline)').click();
    await d2.waitFor({ state: 'detached', timeout: WAIT_MS });
    await page2.waitForURL((u) => !u.searchParams.has('level'), { timeout: WAIT_MS });
    check(
      puts.length === 1 && puts[0].ticket === FAKE_TICKET && puts[0].profile?.level === 'intermediate' && puts[0].profile?.ais?.[0]?.ai === 'claude',
      `${label2}: 세션 티켓과 함께 PUT /api/me/profile (${puts.length}번)`,
    );
    const local = await page2.evaluate(() => localStorage.getItem('ait:profile'));
    check(local === null, `${label2}: 브라우저에는 쓰지 않음`);
    check(await ledeShows(page2, ledes.intermediate), `${label2}: 저장한 수준 본문이 바로 보임`);
    check(errors.length === 0, `${label2}: 콘솔 오류 없음${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
  } catch (err) {
    fail(`${label2}: 확인 실패 (${err?.message ?? err})`);
  } finally {
    await page2.close();
  }
}

const contextOptions = (size) => ({
  viewport: { width: size.width, height: size.height },
  isMobile: size.name === 'mobile',
  hasTouch: size.name === 'mobile',
});

function collectErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err?.message ?? err}`));
  return errors;
}

const lessonsInModule = (mod) => readdirSync(join(ROOT, 'content/lessons', String(mod))).filter((f) => f.endsWith('.json')).length;

// 홈 '이어서 하기'·모듈 진도(4단계): 경우마다 새 브라우저 컨텍스트(localStorage 따로)에서 열어 확인하고 한 장씩 찍어요.
// 로그인 경우는 /api/auth/me·/api/me/profile·/api/me/progress를 page.route 가짜 200으로 돌려줘요(DB 없음).
async function checkHomeProgress(browser, base, size, homeShots) {
  const H = HOME_PROGRESS;
  const total1 = lessonsInModule(1);
  for (const c of H.cases) {
    const label = `${size.name} 홈 진도: ${c.label}`;
    console.log(`\n${label}`);
    const context = await browser.newContext(contextOptions(size));
    const page = await context.newPage();
    const errors = collectErrors(page);
    try {
      if (c.blocked) {
        await page.addInitScript(() => {
          Object.defineProperty(window, 'localStorage', {
            configurable: true,
            get() {
              throw new DOMException('막힌 저장소', 'SecurityError');
            },
          });
        });
      } else {
        const seed = {};
        if (c.local.includes('profile')) seed['ait:profile'] = JSON.stringify(H.saved);
        if (c.local.includes('progress')) seed['ait:progress'] = JSON.stringify(H.progress);
        await page.addInitScript((items) => {
          for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
        }, seed);
      }
      let progressGets = 0;
      if (c.account) {
        await page.route((url) => url.pathname === ME_PATH, (route) =>
          route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LONG_NAME_ME) }),
        );
        await page.route((url) => url.pathname === '/api/me/profile', (route) =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ profile: H.saved, progressEpoch: 0, startedAt: H.progress['1-1'].seenAt, loginId: 'sample01', sessionTicket: FAKE_TICKET }),
          }),
        );
        await page.route((url) => url.pathname === '/api/me/progress', (route) => {
          progressGets += 1;
          return route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ progress: H.progress, progressEpoch: 0, startedAt: H.progress['1-1'].seenAt }),
          });
        });
      }
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      const want = c.want;
      let matched = true;
      try {
        await page.waitForFunction(
          (w) => {
            const box = document.querySelector('[data-home-action]');
            const a = box?.querySelector('a.btn');
            return box?.getAttribute('data-home-action') === w.action && a?.getAttribute('href') === w.href;
          },
          want,
          { timeout: WAIT_MS },
        );
      } catch {
        matched = false;
      }
      await page.waitForTimeout(300); // 늦게 오는 읽기로 바뀌지 않는지 잠깐 더 봐요
      const got = await page.evaluate(() => {
        const box = document.querySelector('[data-home-action]');
        const a = box?.querySelector('a.btn');
        const m1 = document.querySelector('[data-module-progress="1"] .mprog-n');
        return {
          action: box?.getAttribute('data-home-action') ?? null,
          href: a?.getAttribute('href') ?? null,
          text: (a?.textContent ?? '').trim(),
          m1: m1 ? m1.textContent.trim() : null,
          lines: document.querySelectorAll('[data-module-progress]').length,
        };
      });
      const btnText = want.action === 'start' ? '시작하기' : '이어서 하기';
      check(
        matched && got.action === want.action && got.href === want.href && got.text === btnText,
        `${label}: '${btnText}' → ${want.href} (${got.text} → ${got.href})`,
      );
      if (want.m1 === null) {
        check(got.lines === 0, `${label}: 모듈 진도 줄 없음 (${got.lines}줄)`);
      } else {
        const text = moduleProgressText(want.m1, total1);
        check(got.m1 === text, `${label}: 1모듈 진도 '${text}' (${got.m1})`);
      }
      if (c.account) check(progressGets >= 1, `${label}: GET /api/me/progress로 계정 진도를 읽음 (${progressGets}번)`);
      await noHorizontalScroll(page, size, label);
      const file = join(OUT, shotName(size.name, c.slug));
      await page.screenshot({ path: file, fullPage: true });
      homeShots.push(file);
      check(errors.length === 0, `${label}: 콘솔 오류 없음${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
    } catch (err) {
      fail(`${label}: 확인 실패 (${err?.message ?? err})`);
    } finally {
      await context.close();
    }
  }
}

// 레슨 진도 흐름(로그인 전, 4단계): 실제 레슨이 뜨면 seen 기록 → 퀴즈 세 문제를 고르면 바로 해설, 세 답일 때 한 번 저장
// → '다 봤어요'로 done, 목차 완료 표시. 다른 레슨은 첫 렌더만으로 done이 아니고, 키(End)로 끝까지 가면 done.
async function checkLessonProgress(browser, base, size) {
  const f = LESSON_PROGRESS_FLOW;
  const label = `${size.name} 레슨 진도`;
  console.log(`\n${label}`);
  const context = await browser.newContext(contextOptions(size));
  const page = await context.newPage();
  const errors = collectErrors(page);
  const stored = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
  const waitStored = async (fn, arg) => {
    try {
      await page.waitForFunction(fn, arg, { timeout: WAIT_MS });
      return true;
    } catch {
      return false;
    }
  };
  try {
    await page.goto(base + f.path, { waitUntil: 'networkidle' });
    const seen = await waitStored((id) => !!JSON.parse(localStorage.getItem('ait:progress') || '{}')[id]?.seenAt, f.lesson);
    check(seen, `${label}: 실제 레슨이 뜨면 seen 기록 (ait:progress ${f.lesson})`);
    const visits = await stored('ait:visits');
    check(Object.keys(visits?.[f.lesson] ?? {}).length === 1, `${label}: 방문(visitId) 하나로 기록`);
    check(!(await stored('ait:progress'))?.[f.lesson]?.doneAt, `${label}: 첫 렌더만으로는 done 아님`);

    const quiz = readLesson(f.lesson).byLevel.beginner0.quiz;
    const qs = page.locator('section.quiz .qz');
    for (let i = 0; i < quiz.length; i++) {
      await qs.nth(i).locator('button.qz-c').nth(quiz[i].answer).click();
      const why = await qs.nth(i).locator('.qz-why').count();
      check(why === 1, `${label}: ${i + 1}번을 고르면 바로 정답·해설`);
      if (i < quiz.length - 1) check((await stored('ait:quiz')) === null, `${label}: ${i + 1}문제만 답하면 저장 안 함`);
    }
    const saved = await waitStored(() => (JSON.parse(localStorage.getItem('ait:quiz') || '[]')).length === 1, null);
    const q = (await stored('ait:quiz'))?.[0];
    check(saved && q?.lessonId === f.lesson && q?.correct === quiz.length && q?.total === quiz.length, `${label}: 세 문제를 다 답하면 한 번 저장 (${JSON.stringify(q)})`);
    const score = await page.locator('.qz-score').innerText();
    check(score.includes(`${quiz.length}문제 중 ${quiz.length}문제를 맞혔어요`), `${label}: 점수 안내 (${score.trim().slice(0, 40)})`);

    await page.locator('.lesson-end button').click();
    const done = await waitStored((id) => !!JSON.parse(localStorage.getItem('ait:progress') || '{}')[id]?.doneAt, f.lesson);
    check(done, `${label}: '다 봤어요'로 done 기록`);
    const tocDone = await page.locator(`nav.toc li.done[data-lesson="${f.lesson}"], .mtoc-in li.done[data-lesson="${f.lesson}"]`).count();
    check(tocDone >= 1, `${label}: 목차에 완료 표시 (${tocDone}곳)`);
    check((await stored('ait:quiz')).length === 1, `${label}: 재렌더로 퀴즈가 다시 저장되지 않음`);

    // 다른 레슨: 첫 렌더만으로는 done이 아니고, 키(End)로 끝까지 가면 done
    await page.goto(base + '/learn/1-2', { waitUntil: 'networkidle' });
    await waitStored((id) => !!JSON.parse(localStorage.getItem('ait:progress') || '{}')[id]?.seenAt, '1-2');
    await page.waitForTimeout(500);
    check(!(await stored('ait:progress'))?.['1-2']?.doneAt, `${label}: 1-2 첫 렌더만으로는 done 아님`);
    await page.locator('h1').first().click();
    await page.keyboard.press('End');
    const doneByKey = await waitStored((id) => !!JSON.parse(localStorage.getItem('ait:progress') || '{}')[id]?.doneAt, '1-2');
    check(doneByKey, `${label}: 키로 끝까지 가서 끝 표시가 보이면 done`);
    await noHorizontalScroll(page, size, label);
    check(errors.length === 0, `${label}: 콘솔 오류 없음${errors.length ? ` (${errors.slice(0, 3).join(' | ')})` : ''}`);
  } catch (err) {
    fail(`${label}: 확인 실패 (${err?.message ?? err})`);
  } finally {
    await context.close();
  }
}

// 퀴즈 초기화(실제 컴포넌트): 수준 A에서 세 답 → 한 번 저장, '내 AI' 시트로 B로 바꿨다가 답 없이 A로 돌아오면
// 고른 답·해설이 비어 있고 추가 저장이 없어요. 다시 세 답을 고르면 새 시도(새 clientId)로 한 번 저장해요.
async function checkQuizReset(browser, base, size) {
  const f = LESSON_PROGRESS_FLOW;
  const label = `${size.name} 퀴즈 초기화`;
  console.log(`\n${label}`);
  const context = await browser.newContext(contextOptions(size));
  const page = await context.newPage();
  const quizLen = () => page.evaluate(() => (JSON.parse(localStorage.getItem('ait:quiz') || '[]')).length);
  const waitQuizLen = async (n) => {
    try {
      await page.waitForFunction((k) => (JSON.parse(localStorage.getItem('ait:quiz') || '[]')).length === k, n, { timeout: WAIT_MS });
      return true;
    } catch {
      return false;
    }
  };
  const lesson = readLesson(f.lesson);
  const ledes = expectedLedes(lesson);
  const qs = page.locator('section.quiz .qz');
  const answerAll = async (level) => {
    const quiz = lesson.byLevel[level].quiz;
    for (let i = 0; i < quiz.length; i++) await qs.nth(i).locator('button.qz-c').nth(quiz[i].answer).click();
  };
  const switchLevel = async (level) => {
    await page.locator('header.mast button.textbtn.change').click();
    const dialog = page.locator('[role="dialog"]#my-ai-sheet');
    await dialog.waitFor({ state: 'visible', timeout: WAIT_MS });
    await dialog.locator(`input[name="sheet-level"][value="${level}"]`).evaluate((el) => el.closest('label').click());
    await dialog.locator('.aisheet-foot button.btn:not(.outline)').click();
    await dialog.waitFor({ state: 'detached', timeout: WAIT_MS });
    await page.waitForFunction(
      ({ lv }) => (JSON.parse(localStorage.getItem('ait:profile') || 'null') || {}).level === lv,
      { lv: level },
      { timeout: WAIT_MS },
    );
  };
  try {
    await page.goto(base + f.path, { waitUntil: 'networkidle' });
    await page.evaluate((p) => {
      localStorage.setItem('ait:profile', JSON.stringify(p));
      localStorage.removeItem('ait:quiz');
    }, HOME_PROGRESS.saved);
    await page.reload({ waitUntil: 'networkidle' });
    const A = HOME_PROGRESS.saved.level;
    const B = A === 'beginner0' ? 'beginner' : 'beginner0';
    check(await ledeShows(page, ledes[A]), `${label}: 저장한 수준(${A}) 본문`);

    await answerAll(A);
    check(await waitQuizLen(1), `${label}: ${A}에서 세 답 → 한 번 저장`);
    const firstId = (await page.evaluate(() => JSON.parse(localStorage.getItem('ait:quiz') || '[]')))[0]?.clientId;

    await switchLevel(B);
    check(await ledeShows(page, ledes[B]), `${label}: ${B}로 바꾸면 그 본문`);
    check((await page.locator('section.quiz .qz-why').count()) === 0, `${label}: ${B}에서 해설 없음(답 초기화)`);

    await switchLevel(A);
    check(await ledeShows(page, ledes[A]), `${label}: ${A}로 돌아옴`);
    await page.waitForTimeout(800); // 잘못된 자동 저장이 있으면 이 사이에 들어와요
    const pressed = await page.locator('section.quiz button.qz-c[aria-pressed="true"]').count();
    const whys = await page.locator('section.quiz .qz-why').count();
    check(pressed === 0 && whys === 0, `${label}: 답 없이 ${A}로 돌아오면 고른 답·해설이 비어 있음 (고름 ${pressed}, 해설 ${whys})`);
    check((await quizLen()) === 1, `${label}: 돌아와도 추가 저장 없음 (${await quizLen()}개)`);
    check(!(await page.locator('.qz-score').innerText()).includes('맞혔어요'), `${label}: 점수 안내도 비어 있음`);

    await answerAll(A);
    check(await waitQuizLen(2), `${label}: 다시 세 답 → 새 시도로 한 번 더 저장`);
    const ids = (await page.evaluate(() => JSON.parse(localStorage.getItem('ait:quiz') || '[]'))).map((q) => q.clientId);
    check(ids.length === 2 && ids[0] === firstId && ids[1] !== firstId, `${label}: 새 시도는 새 clientId`);
    await page.waitForTimeout(500);
    check((await quizLen()) === 2, `${label}: 재렌더로 다시 저장되지 않음`);
  } catch (err) {
    fail(`${label}: 확인 실패 (${err?.message ?? err})`);
  } finally {
    await context.close();
  }
}

// 로그인이 필요한 화면(/me)에 비로그인으로 가면 로그인 화면으로 옮겨지는지 확인해요.
// 캡처는 하지 않아요(스크린샷 장수 SIZES.length × PAGES.length에 들어가지 않음).
async function checkLoginRedirects(context, base, size) {
  const page = await context.newPage();
  for (const { from, to } of LOGIN_REDIRECTS) {
    const label = `${size.name} ${from} (비로그인 이동)`;
    console.log(`\n${label}`);
    try {
      await page.context().clearCookies();
      await page.goto(base + from, { waitUntil: 'networkidle' });
      const url = page.url();
      check(isLoginRedirect(url, to), `${label}: ${to}로 이동 (도착 ${url.replace(base, '')})`);
      const form = await page.locator('#login-id').count();
      check(form === 1, `${label}: 로그인 폼 보임 (${form}개)`);
      await noHorizontalScroll(page, size, label);
    } catch (err) {
      fail(`${label}: 확인 실패 (${err?.message ?? err})`);
    }
  }
  await page.close();
}

function allLessons() {
  const dir = join(ROOT, 'content/lessons');
  const out = [];
  for (const d of readdirSync(dir).sort()) {
    for (const f of readdirSync(join(dir, d)).sort()) if (f.endsWith('.json')) out.push(JSON.parse(readFileSync(join(dir, d, f), 'utf8')));
  }
  return out;
}

// 13개 레슨 x 수준 x AI 쿼리를 열어 실습 블록(수·제목·via·안내)과 TODO 없음을 검사해요. 스크린샷은 찍지 않아요.
async function checkAllLessons(page, base, sizeName) {
  const providers = JSON.parse(readFileSync(join(ROOT, 'content/providers.json'), 'utf8'));
  const queries = ['chatgpt:free,claude:free,gemini:free', 'none'];
  let bad = 0;
  let total = 0;
  const report = (msg) => {
    bad++;
    fail(msg);
  };
  for (const lesson of allLessons()) {
    const ledes = expectedLedes(lesson);
    for (const lv of LEVEL_KEYS) {
      for (const q of queries) {
        total++;
        const label = `${sizeName} ${lesson.id} ${lv} ai=${q}`;
        await page.goto(base + levelPath(lesson.id, lv, q), { waitUntil: 'networkidle' });
        if (!(await ledeShows(page, ledes[lv]))) {
          report(`${label}: explain[0]이 안 보여요`);
          continue;
        }
        const want = expectedPracticeBlocks(lesson, lv, q, providers);
        const blocks = page.locator('section.practice .pr-ai');
        if (want.length > 0) {
          try {
            await page.waitForFunction((n) => document.querySelectorAll('section.practice .pr-ai').length === n, want.length, { timeout: WAIT_MS });
          } catch {
            /* 아래 개수 비교에서 실패로 잡혀요 */
          }
        }
        const got = await blocks.evaluateAll((els) =>
          els.map((el) => {
            const h3 = el.querySelector('h3');
            const title = h3 ? [...h3.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('') : '';
            const small = h3?.querySelector('small');
            const notes = [...el.querySelectorAll('.pr-unverified')];
            return {
              title: title.replace(/\s+/g, ' ').trim(),
              via: small ? small.textContent.replace(/\s+/g, ' ').trim() : null,
              noteCount: notes.length,
              reasons: notes.length ? notes[0].getAttribute('data-unverified') : null,
            };
          }),
        );
        if (got.length !== want.length) {
          report(`${label}: 블록 ${got.length}개, 기대 ${want.length}개`);
          continue;
        }
        want.forEach((w, i) => {
          const g = got[i];
          if (g.title !== normalizeText(w.title)) report(`${label} #${i}: 제목 '${g.title}' ≠ '${w.title}'`);
          if (g.via !== w.via) report(`${label} #${i}: via '${g.via}' ≠ '${w.via}'`);
          if (g.noteCount !== w.noteCount) report(`${label} #${i}: 안내 ${g.noteCount}개, 기대 ${w.noteCount}개`);
          else if (w.noteCount === 1 && g.reasons !== w.reasons) report(`${label} #${i}: 안내 이유 '${g.reasons}' ≠ '${w.reasons}'`);
        });
        const text = await page.evaluate(() => document.body.innerText);
        if (text.includes('TODO')) report(`${label}: 화면 글자에 TODO가 있어요`);
      }
    }
  }
  check(bad === 0, `${sizeName}: 레슨 실습 블록 순회 ${total}곳 (어긋남 ${bad}곳)`);
}

async function main() {
  if (!existsSync(join(ROOT, '.next', 'BUILD_ID'))) {
    console.error('빌드 결과(.next)가 없어요. 먼저 npm run build를 실행해요.');
    process.exitCode = 1;
    return;
  }
  mkdirSync(OUT, { recursive: true });
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const server = startServer(port);
  const cleanup = () => stopServer(server);
  process.on('exit', cleanup);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => (cleanup(), process.exit(1)));

  let browser;
  const saved = [];
  const sheetShots = [];
  const homeShots = [];
  try {
    await waitReady(base, server);
    browser = await chromium.launch();
    for (const size of SIZES) {
      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        isMobile: size.name === 'mobile',
        hasTouch: size.name === 'mobile',
      });
      const page = await context.newPage();
      // 페이지 콘솔 오류·예외를 모아 페이지마다 '없음'을 확인해요.
      let consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err?.message ?? err}`));
      console.log(`\n${size.name} 넘침 판정 시험`);
      await probeOverflowCheck(page, size);
      for (const p of PAGES) {
        const label = `${size.name} ${p.path}`;
        console.log(`\n${label}`);
        consoleErrors = [];
        const mePromise = page.waitForResponse((r) => new URL(r.url()).pathname === ME_PATH, { timeout: WAIT_MS });
        await page.goto(base + p.path, { waitUntil: 'networkidle' });
        await checkMeResponse(mePromise, label);
        await checkLoginLink(page, label);
        await noHorizontalScroll(page, size, label);
        if (p.slug === 'home') await checkHome(page, label);
        if (p.slug === 'start') await checkStart(page, label);
        if (p.account) await checkAccountForm(page, label, p.account);
        if (p.lesson === '3-1') await checkLesson31(page, label, size.name);
        if (p.lesson === '1-3') {
          // 스크린샷은 지시한 주소(beginner) 상태로 먼저 찍고, 그다음 네 수준을 바꿔 가며 확인해요.
          await ledeShows(page, expectedLedes(readLesson('1-3')).beginner);
        }
        const file = join(OUT, shotName(size.name, p.slug));
        await page.screenshot({ path: file, fullPage: true });
        saved.push(file);
        if (p.lesson === '1-3') await checkLesson13(page, base, label, size.name);
        if (p.slug === 'start') await checkStartFlow(page, base, label);
        if (p.slug === 'start') await checkStartSavesToBrowser(context, base, label);
        check(consoleErrors.length === 0, `${label}: 콘솔 오류 없음${consoleErrors.length ? ` (${consoleErrors.slice(0, 3).join(' | ')})` : ''}`);
      }
      await checkLongName(context, base, size);
      await checkSheetFlow(context, base, size, sheetShots);
      await checkHomeProgress(browser, base, size, homeShots);
      await checkLessonProgress(browser, base, size);
      await checkQuizReset(browser, base, size);
      await checkLoginRedirects(context, base, size);
      console.log(`\n${size.name} 레슨 전체 실습 블록 순회`);
      await checkAllLessons(page, base, size.name);
      await context.close();
    }
  } catch (err) {
    fail(`실행 오류: ${err?.message ?? err}`);
  } finally {
    if (browser) await browser.close();
    cleanup();
  }

  console.log(`\n저장한 스크린샷 ${saved.length}장 → ${OUT}`);
  if (saved.length !== SIZES.length * PAGES.length) fail(`스크린샷 ${SIZES.length * PAGES.length}장이어야 해요(${saved.length}장)`);
  console.log(`'내 AI' 시트 스크린샷 ${sheetShots.length}장`);
  if (sheetShots.length !== SIZES.length) fail(`시트 스크린샷 ${SIZES.length}장이어야 해요(${sheetShots.length}장)`);
  const homeWant = SIZES.length * HOME_PROGRESS.cases.length;
  console.log(`홈 진도 스크린샷 ${homeShots.length}장`);
  if (homeShots.length !== homeWant) fail(`홈 진도 스크린샷 ${homeWant}장이어야 해요(${homeShots.length}장)`);
  if (failures.length > 0) {
    console.log(`\n실패 ${failures.length}개:`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('모든 화면 검사 통과');
  }
}

await main();
