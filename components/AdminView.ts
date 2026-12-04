// 관리 화면(/admin) 안쪽 그림(훅·fetch·세션 읽기 없음). JSX 없이 createElement로 써서 npm test(node)가 가짜 데이터로 바로 렌더해 확인해요.
// 데이터는 페이지가 requireAdminPage() → lib/admin-pages.ts 로더 순서로 읽어 넘겨요.
// 기존 내 정보 화면(.acct-page·.acct-block)의 틀을 그대로 쓰고, 탭은 알약(.admin-tabs)이에요.

import { Fragment, createElement as h, type ReactElement } from 'react';
import type { AdminTab, AdminTabData } from '../lib/admin-pages.ts';
import { UI_TEXT } from '../lib/ui-text.ts';

/** 관리 화면 탭 순서와 주소. ADMIN_ROUTES(lib/admin.ts)의 페이지 항목과 같아야 해요(tests/admin-pages.test.mjs). */
export const ADMIN_TABS: readonly { key: AdminTab; href: string }[] = Object.freeze([
  Object.freeze({ key: 'users' as const, href: '/admin' }),
  Object.freeze({ key: 'feedback' as const, href: '/admin/feedback' }),
]);

export function AdminView({ data }: { data: AdminTabData }): ReactElement {
  const t = UI_TEXT.admin;
  const section = t[data.tab];
  return h(
    Fragment,
    null,
    h('h1', null, t.title),
    h('p', { className: 'lede' }, `${t.lede} `, h('b', null, data.viewer.displayName), ` ${t.viewerTail}`),
    h(
      'nav',
      { className: 'admin-tabs', 'aria-label': t.tabsLabel },
      h(
        'ul',
        null,
        ...ADMIN_TABS.map((tab) =>
          h(
            'li',
            { key: tab.key },
            h('a', { href: tab.href, 'aria-current': tab.key === data.tab ? 'page' : undefined }, t.tabs[tab.key]),
          ),
        ),
      ),
    ),
    h(
      'section',
      { className: 'acct-block admin-sec', 'data-admin-tab': data.tab, 'aria-labelledby': `admin-${data.tab}-h` },
      h('h2', { id: `admin-${data.tab}-h` }, section.heading),
      data.items.length === 0 ? h('p', { className: 'admin-empty', 'data-admin-empty': data.tab }, section.empty) : null,
    ),
  );
}
