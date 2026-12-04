// 두 크기 화면 테스트: 빌드된 앱을 next start로 띄우고 chromium으로 찍고 검사해요.
// 사용: npm run build && npm run screens   (CI screens 잡도 같은 순서)
// 결과: SCREENS_DIR(기본 .screens)에 desktop-*.png·mobile-*.png 8장. 검사가 하나라도 어긋나면 종료 코드 1.

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import {
  LEVEL_KEYS,
  PAGES,
  SIZES,
  expectedDirection,
  expectedLedes,
  hasHorizontalScroll,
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

async function noHorizontalScroll(page, label) {
  const { doc, win } = await page.evaluate(() => ({
    doc: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    win: window.innerWidth,
  }));
  check(!hasHorizontalScroll(doc, win), `${label}: 가로 스크롤 없음 (문서 ${doc}px, 창 ${win}px)`);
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
      for (const p of PAGES) {
        const label = `${size.name} ${p.path}`;
        console.log(`\n${label}`);
        await page.goto(base + p.path, { waitUntil: 'networkidle' });
        await noHorizontalScroll(page, label);
        if (p.slug === 'home') await checkHome(page, label);
        if (p.slug === 'start') await checkStart(page, label);
        if (p.lesson === '3-1') await checkLesson31(page, label, size.name);
        if (p.lesson === '1-3') {
          // 스크린샷은 지시한 주소(beginner) 상태로 먼저 찍고, 그다음 네 수준을 바꿔 가며 확인해요.
          await ledeShows(page, expectedLedes(readLesson('1-3')).beginner);
        }
        const file = join(OUT, shotName(size.name, p.slug));
        await page.screenshot({ path: file, fullPage: true });
        saved.push(file);
        if (p.lesson === '1-3') await checkLesson13(page, base, label, size.name);
      }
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
