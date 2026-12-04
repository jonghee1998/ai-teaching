// 내 정보(/me) '진도' 칸의 그림(훅·fetch 없음). JSX 없이 createElement로 써서 npm test(node)가 바로 렌더해 확인해요.
// 데이터 읽기는 MeProgress.tsx(클라이언트)가 GET /api/me/progress로 해요.

import { createElement as h, type ReactElement } from 'react';
import { countText, moduleProgress } from '../lib/learning-progress.ts';
import { ME_TEXT, progressSummary } from '../lib/me-account.ts';
import type { Progress } from '../lib/learner-validate.ts';
import { chapterLabel, moduleCountLabel } from '../lib/ui-text.ts';

export type MeProgressState =
  | { status: 'loading' }
  | { status: 'ready'; progress: Progress }
  | { status: 'error' }
  | { status: 'logged-out' };

export type MeProgressViewProps = {
  state: MeProgressState;
  modules: { id: number; title: string }[];
  lessonIds: string[];
  onRetry?: () => void;
};

function body(props: MeProgressViewProps): ReactElement {
  const { state, modules, lessonIds, onRetry } = props;
  if (state.status === 'loading') return h('p', { role: 'status' }, ME_TEXT.progressLoading);
  if (state.status === 'logged-out') return h('p', { role: 'alert' }, ME_TEXT.sessionGone);
  if (state.status === 'error') {
    return h(
      'div',
      { className: 'acct-progress-err' },
      h('p', { role: 'alert' }, ME_TEXT.progressError),
      h('button', { type: 'button', className: 'btn outline', onClick: onRetry }, ME_TEXT.progressRetry),
    );
  }
  const counts = moduleProgress(state.progress, lessonIds);
  const seen = counts.reduce((n, c) => n + c.seen, 0);
  const done = counts.reduce((n, c) => n + c.done, 0);
  const total = counts.reduce((n, c) => n + c.total, 0);
  const titleOf = new Map(modules.map((m) => [m.id, m.title]));
  return h(
    'div',
    null,
    h('p', { className: 'acct-progress-sum' }, progressSummary(seen, done, total)),
    h(
      'ol',
      { className: 'acct-progress' },
      ...counts.map((c) =>
        h(
          'li',
          { key: c.module },
          h('span', { className: 'acct-progress-name' }, `${chapterLabel(c.module)} ${titleOf.get(c.module) ?? ''}`.trim()),
          h(
            'span',
            { className: 'mcount-bar', 'aria-hidden': 'true' },
            h('i', { style: { width: `${Math.round((c.seen / c.total) * 100)}%` } }),
          ),
          h('b', { 'data-module-progress': c.module, 'aria-hidden': 'true' }, countText(c)),
          h('span', { className: 'sr-only' }, moduleCountLabel(chapterLabel(c.module), c.seen, c.total)),
        ),
      ),
    ),
  );
}

export function MeProgressView(props: MeProgressViewProps): ReactElement {
  return h(
    'section',
    { className: 'acct-block', 'aria-labelledby': 'acct-progress-title', 'data-progress-status': props.state.status },
    h('h2', { id: 'acct-progress-title' }, ME_TEXT.progressTitle),
    h('p', null, ME_TEXT.progressLede),
    body(props),
  );
}
