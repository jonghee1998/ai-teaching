'use client';

import type { ReactNode } from 'react';
import { isLessonDone } from '../lib/lesson-progress';
import { UI_TEXT } from '../lib/ui-text';
import { useLearnerProgress } from './useLearnerProgress';

// 레슨 목차 한 줄. 다 본 레슨(doneAt 있음)이면 li.done과 체크 아이콘, 화면 읽기용 '(다 봤어요)'를 붙여요.
// 정적 HTML에는 완료 표시가 없고, 브라우저가 진도를 읽은 뒤 붙어요.

export function TocLesson({ lessonId, now, mark, children }: { lessonId: string; now: boolean; mark: ReactNode; children: ReactNode }) {
  const { snapshot } = useLearnerProgress();
  const done = isLessonDone(snapshot.progress, lessonId);
  const cls = [now ? 'now' : '', done ? 'done' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <li className={cls} data-lesson={lessonId}>
      {children}
      {done ? (
        <>
          <span className="toc-check">{mark}</span>
          <span className="sr-only">{UI_TEXT.lesson.tocDone}</span>
        </>
      ) : null}
    </li>
  );
}
