// /admin 페이지 전용 서버 로더(서버 전용).
//
// 페이지(app/admin/**/page.tsx)는 ① requireAdminPage()를 먼저 부르고(레이아웃만 믿지 않음)
// ② 이 파일의 로더를 cookie 헤더로 불러요. 로더 결과가 null이면 notFound().
// 로더는 맨 먼저 findAdminSession(= readAdminSession + isAdminSession, lib/admin.ts)을 통과해야만
// 그 탭의 데이터를 읽어요. 관리자가 아니면(익명·일반·만료·설정만 된 일반 계정) 데이터 조회 없이 null이고,
// 가드는 SELECT만 하므로 DB 쓰기도 없어요(만료 세션 행도 그대로).
// 관리자 화면에 비밀번호·복구 코드 해시를 넣지 않아요 — 돌려주는 값은 화면에 쓰는 것만.
//
// next/headers는 adminCookieHeader 안에서만 동적으로 불러요(node 테스트가 이 파일을 직접 import).
import { findAdminSession, type AdminSessionInfo } from './admin.ts';
import { SESSION_COOKIE } from './auth/session.ts';

export type AdminTab = 'users' | 'feedback';

/** 화면 위에 보여 줄 '지금 보는 관리자'(자기 이름·아이디만). */
export type AdminViewer = { displayName: string; loginId: string };

export type AdminTabData<T extends AdminTab = AdminTab> = {
  tab: T;
  viewer: AdminViewer;
  /** 탭 내용. 이번 단계는 틀만 있어 항상 빈 목록(빈 상태 안내)이에요. 다음 단계가 채워요. */
  items: readonly unknown[];
};

/** 관리자 세션을 받은 뒤에만 불리는 탭 데이터 읽기. 테스트는 이 자리를 바꿔 '불렸는지'를 봐요. */
export type AdminTabFetcher<T extends AdminTab> = (admin: AdminSessionInfo) => Promise<AdminTabData<T>>;

const viewerOf = (admin: AdminSessionInfo): AdminViewer => ({ displayName: admin.displayName, loginId: admin.loginId });

/** 기본 탭 데이터 읽기(이번 단계는 빈 목록 — 가입자·피드백 조회는 다음 단계). */
export const ADMIN_TAB_FETCHERS: Readonly<{ [K in AdminTab]: AdminTabFetcher<K> }> = Object.freeze({
  users: async (admin: AdminSessionInfo) => ({ tab: 'users' as const, viewer: viewerOf(admin), items: [] }),
  feedback: async (admin: AdminSessionInfo) => ({ tab: 'feedback' as const, viewer: viewerOf(admin), items: [] }),
});

/**
 * 공통 순서: 관리자 가드 → (통과했을 때만) 데이터 읽기. 가드에 걸리면 null(데이터 조회·DB 쓰기 없음).
 */
export async function loadForAdmin<R>(
  cookieHeader: string | null | undefined,
  fetch: (admin: AdminSessionInfo) => Promise<R>,
): Promise<R | null> {
  const admin = await findAdminSession(cookieHeader);
  if (!admin) return null;
  return fetch(admin);
}

/** /admin(가입자 탭) 로더. */
export function loadAdminHome(
  cookieHeader: string | null | undefined,
  fetch: AdminTabFetcher<'users'> = ADMIN_TAB_FETCHERS.users,
): Promise<AdminTabData<'users'> | null> {
  return loadForAdmin(cookieHeader, fetch);
}

/** /admin/feedback(피드백 탭) 로더. */
export function loadAdminFeedback(
  cookieHeader: string | null | undefined,
  fetch: AdminTabFetcher<'feedback'> = ADMIN_TAB_FETCHERS.feedback,
): Promise<AdminTabData<'feedback'> | null> {
  return loadForAdmin(cookieHeader, fetch);
}

/** 페이지 경로 → 그 페이지 로더. CI db 테스트가 ADMIN_ROUTES의 페이지 항목마다 이 로더를 세션 종류별로 불러요. */
export const ADMIN_PAGE_LOADERS: Readonly<Record<string, (cookieHeader: string | null | undefined) => Promise<AdminTabData | null>>> =
  Object.freeze({
    '/admin': (c: string | null | undefined) => loadAdminHome(c),
    '/admin/feedback': (c: string | null | undefined) => loadAdminFeedback(c),
  });

/** 페이지에서 쓰는 cookie 헤더(세션 쿠키만). 쿠키가 없으면 null. */
export async function adminCookieHeader(): Promise<string | null> {
  const { cookies } = await import('next/headers');
  const sid = (await cookies()).get(SESSION_COOKIE)?.value;
  return sid ? `${SESSION_COOKIE}=${sid}` : null;
}
