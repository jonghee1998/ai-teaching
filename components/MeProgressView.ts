// 내 정보 '진도' 칸의 그림(훅 없음). JSX 없이 createElement로 써서 npm test(node)가 바로 렌더해 확인해요.
// 값은 MeProgress(클라이언트)가 공유 진도 저장소(GET /api/me/progress)에서 받아 넘겨요.

import { createElement as h, type ReactElement } from 'react';
import type { Progress } from '../lib/learner-validate.ts';
import { moduleProgress, progressText, type LessonRef } from '../lib/lesson-progress.ts';
import { ME_TEXT } from '../lib/me-account.ts';

export type MeProgressStatus = 'loading' | 'ready' | 'failed';
export type ModuleName = { id: number; title: string };

export type MeProgressViewProps = {
  status: MeProgressStatus;
  progress: Progress;
  lessons: LessonRef[];
  modules: ModuleName[];
  /** 읽기 실패 때 '다시 불러오기' 버튼이 부를 함수(없으면 버튼을 그리지 않아요). */
  onRetry?: () => void;
};

/** 전체 요약 문장(해요체). 예: '전체 레슨 13개 중 2개를 봤어요. 그중 1개는 끝까지 봤어요.' */
export function progressSummary(seen: number, done: number, total: number): string {
  const head = `전체 레슨 ${total}개 중 ${seen}개를 봤어요.`;
  return done > 0 ? `${head} 그중 ${done}개는 끝까지 봤어요.` : head;
}

export function MeProgressView({ status, progress, lessons, modules, onRetry }: MeProgressViewProps): ReactElement {
  if (status === 'loading') return h('p', { className: 'me-prog-note' }, ME_TEXT.progressLoading);
  if (status === 'failed') {
    // 일시 실패는 '본 레슨 없음'이 아니에요: 빈 진도를 그리지 않고 다시 불러올 수 있게 해요.
    return h(
      'div',
      { className: 'me-prog-note' },
      h('p', { role: 'alert' }, ME_TEXT.progressFailed),
      onRetry ? h('button', { type: 'button', className: 'ghost', onClick: onRetry }, ME_TEXT.progressRetry) : null,
    );
  }
  const rows = moduleProgress(progress, lessons);
  const seen = rows.reduce((n, r) => n + r.seen, 0);
  const done = rows.reduce((n, r) => n + r.done, 0);
  const total = rows.reduce((n, r) => n + r.total, 0);
  const title = (id: number) => modules.find((m) => m.id === id)?.title ?? '';
  return h(
    'div',
    { className: 'me-prog' },
    h('p', { className: 'me-prog-sum' }, seen === 0 ? ME_TEXT.progressEmpty : progressSummary(seen, done, total)),
    h(
      'ol',
      { className: 'me-prog-list' },
      rows.map((r) =>
        h(
          'li',
          { key: r.module, 'data-module-progress': r.module },
          h('span', { className: 'me-prog-name' }, `${r.module}장 ${title(r.module)}`),
          h(
            'span',
            { className: 'mprog-bar', 'aria-hidden': 'true' },
            h('i', { style: { width: `${Math.round((r.seen / r.total) * 100)}%` } }),
          ),
          h('span', { className: 'mprog-n' }, progressText(r.seen, r.total)),
          h('span', { className: 'me-prog-done' }, `${ME_TEXT.progressDoneLabel} ${r.done}개`),
        ),
      ),
    ),
  );
}
