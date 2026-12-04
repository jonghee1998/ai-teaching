// 관리 화면(/admin) 안쪽 그림(훅·fetch·세션 읽기 없음). JSX 없이 createElement로 써서 npm test(node)가 가짜 데이터로 바로 렌더해 확인해요.
// 데이터는 페이지가 requireAdminPage() → lib/admin-pages.ts 로더 순서로 읽어 넘겨요.
// 기존 내 정보 화면(.acct-page·.acct-block)의 틀을 그대로 쓰고, 탭은 알약(.admin-tabs)이에요.
// 표(.admin-table)는 넓은 화면에서 표, 좁은 화면(720px 이하)에서 줄마다 카드로 접혀요(칸 이름은 data-label).

import { Fragment, createElement as h, type ReactElement, type ReactNode } from 'react';
import type { AdminTab, AdminTabData, AdminUserPageData, AdminUserSummary, AdminViewer } from '../lib/admin-pages.ts';
import { EMPTY_MARK, formatKst, formatKstDate, lessonLabel, rateText } from '../lib/admin-progress-calc.ts';
import { UI_TEXT } from '../lib/ui-text.ts';
import type { Level } from '../lib/curriculum.ts';

/** 관리 화면 탭 순서와 주소. ADMIN_ROUTES(lib/admin.ts)의 페이지 항목과 같아야 해요(tests/admin-pages.test.mjs). */
export const ADMIN_TABS: readonly { key: AdminTab; href: string }[] = Object.freeze([
  Object.freeze({ key: 'users' as const, href: '/admin' }),
  Object.freeze({ key: 'feedback' as const, href: '/admin/feedback' }),
]);

/** 가입자 상세 주소. id는 users.id(숫자 문자열). */
export const adminUserHref = (id: string): string => `/admin/users/${encodeURIComponent(id)}`;

const levelText = (level: Level | null): string => (level ? UI_TEXT.survey.levels[level].label : EMPTY_MARK);

/** 제목·안내·탭 알약(모든 관리 화면 공통). current는 지금 탭(상세 화면은 그 탭을 지금 탭으로). */
function AdminHead({ viewer, current, currentIsPage }: { viewer: AdminViewer; current: AdminTab; currentIsPage: boolean }) {
  const t = UI_TEXT.admin;
  return h(
    Fragment,
    null,
    h('h1', null, t.title),
    h('p', { className: 'lede' }, `${t.lede} `, h('b', null, viewer.displayName), ` ${t.viewerTail}`),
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
            h(
              'a',
              { href: tab.href, 'aria-current': tab.key === current ? (currentIsPage ? 'page' : 'true') : undefined },
              t.tabs[tab.key],
            ),
          ),
        ),
      ),
    ),
  );
}

type Col = { key: string; label: string; className?: string };

/** 표 하나. 칸마다 data-label을 달아 좁은 화면 카드에서 칸 이름으로 보여요. */
function AdminTable({ name, cols, rows }: { name: string; cols: readonly Col[]; rows: readonly { key: string; cells: readonly ReactNode[] }[] }) {
  return h(
    'table',
    { className: `admin-table admin-table-${name}` },
    h('thead', null, h('tr', null, ...cols.map((c) => h('th', { key: c.key, scope: 'col', className: c.className }, c.label)))),
    h(
      'tbody',
      null,
      ...rows.map((r) =>
        h(
          'tr',
          { key: r.key },
          ...r.cells.map((cell, i) =>
            i === 0
              ? h('th', { key: cols[i].key, scope: 'row', className: cols[i].className }, cell)
              : // 카드(좁은 화면)에서 칸 이름(::before)과 값 두 칸이 되게 값을 한 덩어리로 감싸요.
                h('td', { key: cols[i].key, 'data-label': cols[i].label, className: cols[i].className }, h('span', null, cell)),
          ),
        ),
      ),
    ),
  );
}

function UsersTable({ items }: { items: readonly AdminUserSummary[] }) {
  const t = UI_TEXT.admin.users;
  const cols: Col[] = [
    { key: 'name', label: t.cols.name },
    { key: 'loginId', label: t.cols.loginId },
    { key: 'createdAt', label: t.cols.createdAt, className: 'num' },
    { key: 'level', label: t.cols.level, className: 'nw' },
    { key: 'lastSeen', label: t.cols.lastSeen },
    { key: 'done', label: t.cols.done, className: 'num' },
  ];
  return h(AdminTable, {
    name: 'users',
    cols,
    rows: items.map((u) => ({
      key: u.id,
      cells: [
        h('a', { href: adminUserHref(u.id) }, u.displayName),
        u.loginId,
        formatKstDate(u.createdAt),
        u.level ? levelText(u.level) : h('span', { className: 'admin-dim' }, EMPTY_MARK),
        u.lastSeen
          ? h(Fragment, null, lessonLabel(u.lastSeen.lessonId), h('small', null, formatKst(u.lastSeen.seenAt)))
          : h('span', { className: 'admin-dim' }, EMPTY_MARK),
        t.doneUnit(u.doneCount),
      ],
    })),
  });
}

export function AdminView({ data }: { data: AdminTabData }): ReactElement {
  const section = UI_TEXT.admin[data.tab];
  const users = data.tab === 'users' ? data.items : null;
  return h(
    Fragment,
    null,
    h(AdminHead, { viewer: data.viewer, current: data.tab, currentIsPage: true }),
    h(
      'section',
      { className: 'acct-block admin-sec', 'data-admin-tab': data.tab, 'aria-labelledby': `admin-${data.tab}-h` },
      h('h2', { id: `admin-${data.tab}-h` }, section.heading),
      data.items.length === 0 ? h('p', { className: 'admin-empty', 'data-admin-empty': data.tab }, section.empty) : null,
      users && users.length > 0
        ? h(
            Fragment,
            null,
            h('p', { className: 'admin-note' }, `${UI_TEXT.admin.users.count(users.length)} ${UI_TEXT.admin.users.note}`),
            h(UsersTable, { items: users }),
          )
        : null,
    ),
  );
}

/** 가입자 진도 상세(/admin/users/[id]). 읽기만 하는 화면이에요. */
export function AdminUserView({ data }: { data: AdminUserPageData }): ReactElement {
  const t = UI_TEXT.admin.user;
  const { user, progress } = data.detail;
  const p = progress;
  const rows: [string, string, ReactNode][] = [
    ['loginId', t.rows.loginId, user.loginId],
    ['createdAt', t.rows.createdAt, formatKst(user.createdAt)],
    ['level', t.rows.level, levelText(user.level)],
    ['lastSeen', t.rows.lastSeen, p.lastSeen ? `${lessonLabel(p.lastSeen.lessonId)} · ${formatKst(p.lastSeen.seenAt)}` : EMPTY_MARK],
    ['done', t.rows.done, t.doneText(p.doneCount, p.seenCount)],
    ['quiz', t.rows.quiz, t.quizText(rateText(p.quiz.correct, p.quiz.total), p.quiz.attempts)],
    ['stalled', t.rows.stalled, p.stalled ? t.stalledText(lessonLabel(p.stalled.lessonId), formatKst(p.stalled.seenAt)) : EMPTY_MARK],
  ];
  const cols: Col[] = [
    { key: 'lesson', label: t.cols.lesson },
    { key: 'seenAt', label: t.cols.seenAt, className: 'num' },
    { key: 'doneAt', label: t.cols.doneAt, className: 'num' },
    { key: 'quiz', label: t.cols.quiz, className: 'num' },
    { key: 'attempts', label: t.cols.attempts, className: 'num' },
  ];
  return h(
    Fragment,
    null,
    h(AdminHead, { viewer: data.viewer, current: 'users', currentIsPage: false }),
    h('p', { className: 'admin-back' }, h('a', { href: '/admin' }, t.back)),
    h(
      'section',
      { className: 'acct-block admin-sec', 'data-admin-user': user.id, 'aria-labelledby': 'admin-user-h' },
      h('h2', { id: 'admin-user-h' }, t.heading(user.displayName)),
      h(
        'dl',
        { className: 'acct-rows admin-rows', 'aria-label': t.summaryLabel },
        ...rows.map(([key, label, value]) =>
          h('div', { key, className: 'acct-row-wrap' }, h('div', { className: 'acct-row' }, h('dt', null, label), h('dd', { 'data-admin-row': key }, value))),
        ),
      ),
    ),
    h(
      'section',
      { className: 'acct-block admin-sec', 'aria-labelledby': 'admin-lessons-h' },
      h('h2', { id: 'admin-lessons-h' }, t.lessonsHeading),
      p.lessons.length === 0
        ? h('p', { className: 'admin-empty', 'data-admin-empty': 'lessons' }, t.lessonsEmpty)
        : h(AdminTable, {
            name: 'lessons',
            cols,
            rows: p.lessons.map((l) => ({
              key: l.lessonId,
              cells: [
                lessonLabel(l.lessonId),
                formatKst(l.seenAt),
                formatKst(l.doneAt),
                l.quiz ? rateText(l.quiz.correct, l.quiz.total) : EMPTY_MARK,
                t.attemptsUnit(l.quiz?.attempts ?? 0),
              ],
            })),
          }),
      h('p', { className: 'admin-note' }, t.note),
    ),
  );
}
