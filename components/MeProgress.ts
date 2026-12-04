'use client';

// 내 정보(/me) '진도' 칸(클라이언트). GET /api/me/progress를 읽어 장마다 '본 레슨 n/전체'와 '다 본 레슨 수'를 보여 줘요.
// /me는 서버에서 로그인을 확인한 뒤 그려지지만, 진도는 이 컴포넌트가 브라우저에서 읽어요(세션 쿠키로만 사용자를 정해요).
// JSX 없이 createElement로 써서 npm test(node)가 그대로 불러 렌더를 확인해요(tests/progress.test.mjs).

import { createElement as h, useEffect, useState } from 'react';
import type { Progress } from '../lib/learner-validate.ts';
import { ME_TEXT } from '../lib/me-account.ts';
import { moduleProgress, progressText } from '../lib/progress-view.ts';
import { chapterLabel } from '../lib/ui-text.ts';

export type MeProgressModule = { id: number; title: string };
export type MeProgressState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; progress: Progress };
export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

/** GET /api/me/progress → 화면 상태. 401·오류·연결 실패는 'failed'. */
export async function fetchMeProgress(fetchImpl: FetchLike = (u, i) => fetch(u, i)): Promise<MeProgressState> {
  try {
    const res = await fetchImpl('/api/me/progress', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (res.status !== 200) return { status: 'failed' };
    const body: unknown = await res.json();
    if (!isObj(body) || !isObj(body.progress)) return { status: 'failed' };
    const progress: Progress = {};
    for (const [id, e] of Object.entries(body.progress)) {
      if (!isObj(e)) continue;
      const seenAt = typeof e.seenAt === 'string' ? e.seenAt : null;
      const doneAt = typeof e.doneAt === 'string' ? e.doneAt : null;
      if (seenAt || doneAt) progress[id] = { seenAt, doneAt };
    }
    return { status: 'ready', progress };
  } catch {
    return { status: 'failed' };
  }
}

/** 상태를 그려요(훅 없음 — 테스트가 renderToStaticMarkup로 확인해요). */
export function MeProgressView({ state, modules, lessonIds }: { state: MeProgressState; modules: MeProgressModule[]; lessonIds: string[] }) {
  const head = h(
    'h2',
    { id: 'acct-progress-title' },
    ME_TEXT.progressTitle,
  );
  let body;
  if (state.status === 'loading') body = h('p', { role: 'status' }, ME_TEXT.progressLoading);
  else if (state.status === 'failed') body = h('p', { role: 'status' }, ME_TEXT.progressFailed);
  else {
    const counts = moduleProgress(lessonIds, state.progress);
    body = h(
      'ol',
      { className: 'acct-progress' },
      modules
        .filter((m) => counts.has(m.id))
        .map((m) => {
          const c = counts.get(m.id)!;
          return h(
            'li',
            { key: m.id, 'data-me-module': m.id },
            h('span', { className: 'mp-name' }, h('b', null, chapterLabel(m.id)), ` ${m.title}`),
            h(
              'span',
              { className: 'mp-count' },
              `${ME_TEXT.progressSeen} `,
              h('b', { 'data-me-progress': m.id }, progressText(c)),
              ` · ${ME_TEXT.progressDone} `,
              h('b', { 'data-me-done': m.id }, String(c.done)),
            ),
          );
        }),
    );
  }
  return h(
    'section',
    { className: 'acct-block', 'aria-labelledby': 'acct-progress-title', 'data-me-progress-state': state.status },
    head,
    h('p', null, ME_TEXT.progressLede),
    body,
  );
}

/** /me 화면에서 쓰는 컴포넌트: 마운트 뒤 진도를 읽어 그려요. */
export function MeProgress({ modules, lessonIds }: { modules: MeProgressModule[]; lessonIds: string[] }) {
  const [state, setState] = useState<MeProgressState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    void fetchMeProgress().then((s) => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  return h(MeProgressView, { state, modules, lessonIds });
}
