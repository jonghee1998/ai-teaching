// 화면 테스트(run.mjs)가 쓰는 순수 함수. 브라우저·서버 없이 tests/screens.test.mjs에서 검사해요.
import { aiName, aiPlanUnverified, aiWithPlan } from '../../lib/lesson-page.ts';
import { parseAiQuery, practiceView } from '../../lib/lesson-view.ts';
import { practiceNoteReasons } from '../../lib/practice-note.ts';
import { UI_TEXT } from '../../lib/ui-text.ts';
import { displayUnverified } from '../../lib/unverified.ts';

/**
 * 레슨 데이터·수준·ai 쿼리로 실습 블록 기대 목록을 계산해요(practiceView와 같은 규칙).
 * 각 항목: ai, title(aiWithPlan 글자), via(글자 또는 null), noteCount(0 또는 1), reasons(안내 이유 또는 null)
 */
export function expectedPracticeBlocks(lesson, level, aiQuery, providers) {
  const profile = parseAiQuery(aiQuery, providers);
  if (!profile) return [];
  const practice = lesson.byLevel[level].practice;
  return practiceView(practice, profile, providers).map((item) => {
    const reasons = practiceNoteReasons(item, aiPlanUnverified(profile, providers, item.ai));
    return {
      ai: item.ai,
      title: displayUnverified(aiWithPlan(profile, providers, item.ai)).text,
      via: item.ai === 'none' && item.block.via ? `${aiName(item.block.via)} ${UI_TEXT.lesson.via}` : null,
      noteCount: reasons.length > 0 ? 1 : 0,
      reasons: reasons.length > 0 ? reasons.join(' ') : null,
    };
  });
}

/** 찍을 두 크기 */
export const SIZES = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

/** 찍을 페이지. slug는 파일 이름(desktop-<slug>.png)에 쓰여요. */
export const PAGES = [
  { slug: 'home', path: '/' },
  { slug: 'start', path: '/start' },
  { slug: 'lesson-1-3', path: '/learn/1-3?level=beginner&ai=chatgpt:free', lesson: '1-3' },
  { slug: 'lesson-3-1', path: '/learn/3-1?level=advanced&ai=claude:pro', lesson: '3-1' },
  // 계정 화면은 DB 없이 보이는 '입력 폼 상태'만 찍어요(복구 코드 표시 상태는 API·DB가 필요).
  { slug: 'signup', path: '/signup', account: 'signup' },
  { slug: 'login', path: '/login', account: 'login' },
];

/**
 * 로그인이 필요한 화면 이동 검사(캡처 아님 — PAGES 장수에 넣지 않아요).
 * 비로그인(쿠키 없음, DB 없음)으로 from에 가면 to로 옮겨져야 해요.
 */
export const LOGIN_REDIRECTS = [{ from: '/me', to: '/login?next=/me' }];

/** 브라우저가 도착한 주소가 기대한 로그인 이동(경로 + next 값)과 같은지. 쿼리 인코딩 차이(%2F)는 같게 봐요. */
export function isLoginRedirect(finalUrl, expected) {
  let got;
  let want;
  try {
    got = new URL(finalUrl);
    want = new URL(expected, got.origin);
  } catch {
    return false;
  }
  if (got.pathname !== want.pathname) return false;
  return got.searchParams.get('next') === want.searchParams.get('next');
}

/** 모든 페이지의 상단 바 로그인 표시가 부르는 주소 */
export const ME_PATH = '/api/auth/me';

/** 화면 검사 중 /api/auth/me 응답이 'DB 없이 로그인 안 함'(200, user: null)인지 */
export function isLoggedOutMe(status, body) {
  return status === 200 && !!body && typeof body === 'object' && 'user' in body && body.user === null;
}

/**
 * 로그인한 상태의 상단 바 넘침 검사용 가짜 /api/auth/me 응답.
 * 이름은 허용 최대 길이(20자)의 한글이에요. 화면 검사에서 브라우저 요청을 가로채 돌려줘요(DB 없음).
 */
export const LONG_NAME_ME = { user: { loginId: 'sample01', displayName: '가나다라마바사아자차카타파하가나다라마바' } };

/** 페이지에서 이 경로로 로그인 상태(긴 이름)의 상단 바를 확인해요. */
export const LONG_NAME_PAGES = ['/', '/learn/1-3?level=beginner&ai=chatgpt:free'];

/**
 * '내 AI' 시트 흐름 검사(캡처는 PAGES 장수와 따로 sheet 한 장씩).
 * 공유 쿼리가 있는 레슨 주소에서 시트로 저장하면 주소에서 쿼리가 빠지고 저장값이 보여야 해요.
 * 시작 쿼리(advanced·Claude Pro)와 다른 값(beginner·ChatGPT 무료)으로 바꿔 저장해요.
 */
export const SHEET_FLOW = {
  slug: 'sheet',
  lesson: '1-3',
  from: '/learn/1-3?level=advanced&ai=claude:pro',
  startLevel: 'advanced',
  saveLevel: 'beginner',
  remove: 'claude',
  add: 'chatgpt',
  addPlan: 'free',
  next: '/learn/1-4',
};

/**
 * 시트 상자가 크기별 자리에 있는지: 데스크톱은 오른쪽 끝에 붙은 세로 패널(화면보다 좁음),
 * 모바일은 화면 아래에 붙고 폭을 다 쓰는 패널. viewport는 { width, height }.
 */
export function sheetPlacement(box, viewport, sizeName) {
  if (!box || !viewport) return false;
  const near = (a, b) => Math.abs(a - b) <= 2;
  if (sizeName === 'desktop') {
    return near(box.right, viewport.width) && near(box.top, 0) && near(box.bottom, viewport.height) && box.width < viewport.width / 2;
  }
  return near(box.left, 0) && near(box.right, viewport.width) && near(box.bottom, viewport.height) && box.top > 0;
}

/** 상단 바 항목 상자가 화면 폭 안에 들어오는지 */
export function boxInside(box, viewportWidth) {
  return !!box && Number.isFinite(box.left) && Number.isFinite(box.right) && box.left >= 0 && box.right <= viewportWidth;
}

export const LEVEL_KEYS = ['beginner0', 'beginner', 'intermediate', 'advanced'];

export function shotName(size, slug) {
  return `${size}-${slug}.png`;
}

/**
 * 문서 폭이 설정한 화면 폭(viewport, 예: 390)보다 넓으면 가로 스크롤이 생겨요.
 * window.innerWidth와 비교하면 안 돼요: 모바일(isMobile) 창에서는 넘치는 내용에 맞춰
 * innerWidth도 같이 커져서 넘침을 놓쳐요. 그래서 고정된 설정 폭과 비교해요.
 */
export function hasHorizontalScroll(docWidth, viewportWidth) {
  if (!Number.isFinite(docWidth) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) return true;
  return docWidth > viewportWidth;
}

/** 브라우저에서 잰 폭들 중 가장 넓은 값(문서 폭) */
export function documentWidth(widths) {
  const nums = (widths ?? []).filter((n) => Number.isFinite(n));
  return nums.length ? Math.max(...nums) : NaN;
}

/** 넘침 판정이 실제 브라우저에서 동작하는지 먼저 확인하는 시험 페이지 */
export const OVERFLOW_PROBE = {
  wide:
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0"><div style="width:2000px;height:20px">넓은 칸</div></body></html>',
  fit:
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0"><div style="width:100%;height:20px">맞는 칸</div></body></html>',
};

/** 레슨 1-3 수준별 주소(AI는 chatgpt:free로 고정) */
export function levelPath(lessonId, level, ai = 'chatgpt:free') {
  return `/learn/${lessonId}?level=${level}&ai=${ai}`;
}

/** 레슨 데이터에서 수준별 explain[0](화면의 lede) */
export function expectedLedes(lesson) {
  return Object.fromEntries(LEVEL_KEYS.map((lv) => [lv, lesson.byLevel?.[lv]?.explain?.[0] ?? '']));
}

/** 화면에 보이는 글자와 비교하기 위해 공백을 하나로 줄여요. */
export function normalizeText(s) {
  return String(s ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * 도식 칸들(.dg-col)의 상자로 배치 방향을 판정해요.
 * 모두 같은 줄(top 차이 < 4px)에서 왼쪽→오른쪽이면 'horizontal',
 * 모두 같은 열(left 차이 < 4px)에서 위→아래면 'vertical', 그 밖은 'unknown'.
 */
export function layoutDirection(boxes) {
  if (!Array.isArray(boxes) || boxes.length < 2) return 'unknown';
  const sameRow = boxes.every((b) => Math.abs(b.y - boxes[0].y) < 4);
  const sameCol = boxes.every((b) => Math.abs(b.x - boxes[0].x) < 4);
  const increasing = (key) => boxes.every((b, i) => i === 0 || b[key] > boxes[i - 1][key]);
  if (sameRow && increasing('x')) return 'horizontal';
  if (sameCol && increasing('y')) return 'vertical';
  return 'unknown';
}

/** 크기별로 기대하는 도식 방향 */
export function expectedDirection(sizeName) {
  return sizeName === 'desktop' ? 'horizontal' : 'vertical';
}

/**
 * 홈 '이어서 하기'·모듈 진도 검사(4단계). DB 없이 localStorage 미리 넣기와 page.route 가짜 응답으로만 해요.
 * 크기마다 다섯 경우를 <slug>.png로 찍어요(PAGES 장수와 따로).
 * - saved: 저장된 설정(ait:profile)
 * - progress: 1-1·1-2 seen(1-2가 더 최근) → 이어서 하기는 1-2
 * want.m1: 1모듈 진도의 본 레슨 수(null이면 진도 줄이 없어야 해요)
 */
export const HOME_PROGRESS = {
  saved: { level: 'beginner', ais: [{ ai: 'chatgpt', plan: 'free' }], updatedAt: '2026-01-02T00:00:00.000Z' },
  progress: {
    '1-1': { seenAt: '2026-01-03T00:00:00.000Z', doneAt: null },
    '1-2': { seenAt: '2026-01-04T00:00:00.000Z', doneAt: null },
  },
  cases: [
    { slug: 'home-local', label: '비로그인 + 브라우저 기록(1-1·1-2 seen)', local: ['profile', 'progress'], want: { action: 'continue', href: '/learn/1-2', m1: 2 } },
    { slug: 'home-account', label: '로그인(가짜 /api/me/profile·progress 200)', local: [], account: true, want: { action: 'continue', href: '/learn/1-2', m1: 2 } },
    { slug: 'home-fresh', label: '설정만 있고 레슨 안 봄', local: ['profile'], want: { action: 'continue', href: '/learn/1-1', m1: 0 } },
    { slug: 'home-empty', label: '설정 없음', local: [], want: { action: 'start', href: '/start', m1: null } },
    { slug: 'home-blocked', label: 'localStorage 막힘', local: [], blocked: true, want: { action: 'start', href: '/start', m1: null } },
  ],
};

/** 모듈 진도 기대 글자. 예: (2, 4) → '2/4' */
export function moduleProgressText(seen, total) {
  return `${seen}/${total}`;
}

/** 레슨 진도 흐름 검사(로그인 전): 이 레슨을 열고 퀴즈 세 개를 답한 뒤 '다 봤어요'를 눌러요. */
export const LESSON_PROGRESS_FLOW = { lesson: '1-1', path: '/learn/1-1' };
