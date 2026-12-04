// 관리 화면 틀(가짜 데이터) 두 크기 확인: CI 화면 검사에는 DB가 없어 /admin을 실제로 열 수 없어요(관리자가 아니면 404).
// 그래서 빌드된 앱의 정적 페이지(/terms — 같은 상단 바·같은 CSS)를 열고, <main> 안을 AdminView(가짜 데이터)를
// 서버 렌더한 HTML로 바꿔 찍어요. 상단 바는 /api/auth/me를 가짜로 돌려줘 관리자 상태('관리' 링크)로 그려요.
// 사용: npm run build && npm run screens:admin   결과: SCREENS_DIR(기본 .screens)에 admin-*.png 4장.
// 검사: 가로 스크롤 없음, 상단 바 항목이 화면 안, '관리' 링크 보임(관리자 상태), 탭 두 개·지금 탭 하나, 콘솔 오류 없음.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium } from '@playwright/test';
import { AdminView } from '../../components/AdminView.ts';
import { SIZES, boxInside } from './checks.mjs';

const ROOT = process.cwd();
const OUT = resolve(ROOT, process.env.SCREENS_DIR || '.screens');
const FAKE_ME = { user: { loginId: 'sample01', displayName: '가나다라마바사아자차카타파하가나다라마바' }, admin: true };
const failures = [];
const check = (cond, msg) => {
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`);
  if (!cond) failures.push(msg);
};

const freePort = () =>
  new Promise((res, rej) => {
    const srv = createServer();
    srv.unref();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => res(port));
    });
  });

async function main() {
  mkdirSync(OUT, { recursive: true });
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const bin = join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [bin, 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: ROOT,
    stdio: 'ignore',
    detached: process.platform !== 'win32',
  });
  const browser = await chromium.launch();
  try {
    const until = Date.now() + 60000;
    for (;;) {
      try {
        if ((await fetch(base + '/terms')).ok) break;
      } catch {
        /* 아직 */
      }
      if (Date.now() > until) throw new Error('next start가 준비되지 않았어요');
      await new Promise((r) => setTimeout(r, 300));
    }
    for (const size of SIZES) {
      for (const tab of ['users', 'feedback']) {
        const label = `${size.name} 관리 화면 ${tab}(가짜 데이터)`;
        console.log(`\n${label}`);
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          isMobile: size.name === 'mobile',
          hasTouch: size.name === 'mobile',
        });
        const page = await context.newPage();
        const errors = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        page.on('pageerror', (e) => errors.push(String(e?.message ?? e)));
        await page.route((u) => u.pathname === '/api/auth/me', (r) =>
          r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FAKE_ME) }),
        );
        // 로그인 상태면 상단 '내 AI'·진도가 계정에서 읽어요 — run.mjs와 같은 가짜 로그인 응답(DB 없음).
        await page.route((u) => u.pathname === '/api/me/profile', (r) =>
          r.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ profile: null, progressEpoch: 0, startedAt: null, loginId: FAKE_ME.user.loginId, sessionTicket: 'f'.repeat(64) }),
          }),
        );
        await page.route((u) => u.pathname === '/api/me/progress', (r) =>
          r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ progress: {}, progressEpoch: 0, startedAt: null }) }),
        );
        await page.goto(base + '/terms', { waitUntil: 'networkidle' });
        const html = renderToStaticMarkup(
          createElement(AdminView, { data: { tab, viewer: { displayName: '가짜관리자', loginId: 'fakeboss01' }, items: [] } }),
        );
        await page.evaluate((inner) => {
          const main = document.querySelector('main');
          main.className = 'acct-page';
          main.innerHTML = inner;
        }, html);
        await page.locator('header.mast a.admin-link').waitFor({ state: 'visible', timeout: 15000 });
        check(true, `${label}: 상단 바 '관리' 링크 보임(관리자 상태)`);
        const widths = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth));
        check(widths <= size.width, `${label}: 가로 스크롤 없음 (문서 ${widths}px, 화면 ${size.width}px)`);
        const boxes = await page
          .locator('header.mast .brand, header.mast .me .pill, header.mast a.admin-link, header.mast a.who')
          .evaluateAll((els) => els.map((el) => ({ cls: String(el.className), ...el.getBoundingClientRect().toJSON() })).filter((b) => b.width > 0));
        const outside = boxes.filter((b) => !boxInside(b, size.width));
        check(outside.length === 0, `${label}: 상단 바 항목이 화면 안 (${boxes.length}개, 넘침 ${outside.map((b) => b.cls).join(', ') || '없음'})`);
        const tabs = await page.locator('nav.admin-tabs a').count();
        const current = await page.locator('nav.admin-tabs a[aria-current="page"]').count();
        check(tabs === 2 && current === 1, `${label}: 탭 2개, 지금 탭 1개 (${tabs}, ${current})`);
        check((await page.locator(`[data-admin-empty="${tab}"]`).count()) === 1, `${label}: 빈 상태 안내`);
        await page.screenshot({ path: join(OUT, `${size.name}-admin-${tab}.png`), fullPage: true });
        check(errors.length === 0, `${label}: 콘솔 오류 없음${errors.length ? ` (${errors[0]})` : ''}`);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    try {
      if (process.platform !== 'win32') process.kill(-child.pid, 'SIGTERM');
      else child.kill('SIGTERM');
    } catch {
      /* 이미 끝남 */
    }
  }
  if (failures.length) {
    console.log(`\n실패 ${failures.length}개`);
    process.exit(1);
  }
  console.log('\n관리 화면 틀 검사 통과 (admin-*.png 4장)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
