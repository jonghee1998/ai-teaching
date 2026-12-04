// 화면 테스트(run.mjs)가 쓰는 순수 함수. 브라우저·서버 없이 tests/screens.test.mjs에서 검사해요.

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
];

export const LEVEL_KEYS = ['beginner0', 'beginner', 'intermediate', 'advanced'];

export function shotName(size, slug) {
  return `${size}-${slug}.png`;
}

/** 문서 폭이 창 폭보다 넓으면 가로 스크롤이 생겨요. */
export function hasHorizontalScroll(docWidth, winWidth) {
  return docWidth > winWidth;
}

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
