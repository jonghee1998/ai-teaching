// 두 크기 화면 테스트: 빌드된 앱을 next start로 띄우고 chromium으로 찍고 검사해요.
// 사용: npm run build && npm run screens   (CI screens 잡도 같은 순서)
// 결과: SCREENS_DIR(기본 .screens)에 desktop-*.png·mobile-*.png 12장. 검사가 하나라도 어긋나면 종료 코드 1.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import {
  LEVEL_KEYS,
  LOGIN_REDIRECTS,
  LONG_NAME_ME,
  LONG_NAME_PAGES,
  ME_PATH,
  OVERFLOW_PROBE,
  PAGES,
  SIZES,
  boxInside,
  documentWidth,
  expectedDirection,
  expectedLedes,
  hasHorizontalScroll,
  isLoggedOutMe,
  isLoginRedirect,
  layoutDirection,
  levelPath,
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
        check(consoleErrors.length === 0, `${label}: 콘솔 오류 없음${consoleErrors.length ? ` (${consoleErrors.slice(0, 3).join(' | ')})` : ''}`);
      }
      await checkLongName(context, base, size);
      await checkLoginRedirects(context, base, size);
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
  if (failures.length > 0) {
    console.log(`\n실패 ${failures.length}개:`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exitCode = 1;
  } else {
    console.log('모든 화면 검사 통과');
  }
}

await main();
