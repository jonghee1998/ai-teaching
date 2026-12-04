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

/** 가입자 진도 상세(/admin/users/[id]). 진도는 읽기만 하고, reset 칸(비밀번호 초기화, 클라이언트)은 페이지가 넣어요. */
export function AdminUserView({ data, reset }: { data: AdminUserPageData; reset?: ReactNode }): ReactElement {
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
    reset ?? null,
  );
}

// ---------- 비밀번호 초기화 칸(상세 화면 아래) ----------
// 상태: 닫힘(idle) → 확인 묻는 중(confirm) → 보내는 중(busy) → 임시 비밀번호 한 번 표시(done) → 닫기(idle + 닫았다는 안내).
// 평문은 done 상태의 props로만 들어오고, 닫으면 부모(components/AdminResetPassword.tsx)가 버려요.

export type AdminResetPhase = 'idle' | 'confirm' | 'busy' | 'done';
export type AdminResetCopy = 'idle' | 'copied' | 'failed';
export type AdminResetViewProps = {
  displayName: string;
  phase: AdminResetPhase;
  /** done일 때만. */
  temporaryPassword?: string | null;
  message?: { kind: 'ok' | 'err'; text: string } | null;
  copy?: AdminResetCopy;
  onOpen?: () => void;
  onCancel?: () => void;
  onConfirm?: () => void;
  onCopy?: () => void;
  onClose?: () => void;
  /** done 제목에 초점을 옮기려고 부모가 넘기는 ref 콜백. */
  doneHeadingRef?: (el: HTMLHeadingElement | null) => void;
};

/**
 * 초기화 API 응답 → 다음 상태. 200이면 임시 비밀번호, 그 밖은 안내 문구(403은 서버 문구).
 * 4xx는 서버가 쓰기 전에 거절한 것(같은 출처·JSON·관리자 가드·대상 확인)이라 '비밀번호는 그대로'라고 말해요.
 * 연결 실패(0)·5xx·임시 비밀번호 없는 200은 커밋됐는지 알 수 없으니 '이미 됐을 수도 있어요'(errUnknown)로 안내해요.
 */
export function adminResetResult(
  status: number,
  body: Record<string, unknown> | null,
): { kind: 'done'; temporaryPassword: string } | { kind: 'err'; text: string } {
  const t = UI_TEXT.admin.user.reset;
  const pw = body?.temporaryPassword;
  if (status === 200 && typeof pw === 'string' && pw) return { kind: 'done', temporaryPassword: pw };
  if (status === 403 && typeof body?.error === 'string') return { kind: 'err', text: body.error };
  if (status === 404) return { kind: 'err', text: t.errNotFound };
  if (status >= 400 && status < 500) return { kind: 'err', text: t.errFailed };
  return { kind: 'err', text: t.errUnknown };
}

export function AdminResetView(p: AdminResetViewProps): ReactElement {
  const t = UI_TEXT.admin.user.reset;
  const msg = p.message
    ? h('p', { className: p.message.kind === 'ok' ? 'acct-notice' : 'form-msg err', role: p.message.kind === 'ok' ? 'status' : 'alert' }, p.message.text)
    : null;
  let inner: ReactElement;
  if (p.phase === 'done' && p.temporaryPassword) {
    inner = h(
      'div',
      { className: 'admin-reset-done', role: 'group', 'aria-labelledby': 'admin-reset-done-h', 'data-reset-phase': 'done' },
      h('h3', { id: 'admin-reset-done-h', tabIndex: -1, ref: p.doneHeadingRef }, t.doneTitle),
      h('p', { className: 'admin-reset-once' }, h('b', null, t.once)),
      h('p', { className: 'code', 'aria-label': t.codeRegion }, h('code', { translate: 'no', 'data-temp-password': '' }, p.temporaryPassword)),
      h('p', null, t.handOver),
      h(
        'div',
        { className: 'acct-edit-actions' },
        h('button', { type: 'button', className: 'btn outline', onClick: p.onCopy }, p.copy === 'copied' ? t.copied : t.copy),
        h('button', { type: 'button', className: 'btn', onClick: p.onClose }, t.close),
      ),
      h('p', { className: 'form-msg err', role: 'status', 'aria-live': 'polite' }, p.copy === 'failed' ? t.copyFail : ''),
    );
  } else if (p.phase === 'confirm' || p.phase === 'busy') {
    const busy = p.phase === 'busy';
    inner = h(
      'div',
      { className: 'acct-reset-box', role: 'group', 'aria-labelledby': 'admin-reset-confirm-h', 'data-reset-phase': p.phase },
      h('h3', { id: 'admin-reset-confirm-h' }, t.confirmTitle(p.displayName)),
      h('ul', { className: 'admin-reset-notes' }, ...t.confirmNotes.map((n, i) => h('li', { key: i }, n))),
      msg,
      h(
        'div',
        { className: 'acct-edit-actions' },
        h(
          'button',
          { type: 'button', className: 'btn danger', onClick: p.onConfirm, disabled: busy, 'aria-busy': busy || undefined },
          busy ? t.busy : t.confirm,
        ),
        h('button', { type: 'button', className: 'btn outline', onClick: p.onCancel, disabled: busy }, t.cancel),
      ),
    );
  } else {
    inner = h(
      'div',
      { 'data-reset-phase': 'idle' },
      msg,
      h('button', { type: 'button', className: 'btn outline', onClick: p.onOpen }, t.open),
    );
  }
  return h(
    'section',
    { className: 'acct-block admin-sec admin-reset', 'aria-labelledby': 'admin-reset-h', 'data-admin-reset': p.phase },
    h('h2', { id: 'admin-reset-h' }, t.heading),
    h('p', null, t.lede),
    inner,
  );
}
