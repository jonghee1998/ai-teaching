'use client';

import type { ReactNode } from 'react';
import { UI_TEXT } from '../lib/ui-text';
import { useProgress } from './useProgress';

// 왼쪽 목차의 레슨 한 줄. 끝낸 레슨(doneAt)이면 'done' 표시(번호 색 + 읽어 주는 글자)를 더해요.
// 내용(번호·링크)은 서버가 그려 children으로 넘겨요. 정적 HTML에는 표시 없이 들어가요.

export function TocItem({ lessonId, now, children }: { lessonId: string; now: boolean; children: ReactNode }) {
  const { snapshot } = useProgress();
  const done = !!snapshot.progress[lessonId]?.doneAt;
  const cls = [now ? 'now' : '', done ? 'done' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <li className={cls} data-toc-lesson={lessonId}>
      {children}
      {done ? <span className="sr-only">{` (${UI_TEXT.lesson.tocDone})`}</span> : null}
    </li>
  );
}
