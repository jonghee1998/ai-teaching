'use client';

import { useEffect, useRef } from 'react';
import { useLearnerProgress } from '../../../components/useLearnerProgress';
import { doneStep, isLessonDone, startDoneTracker, type DoneEvent, type DoneTracker } from '../../../lib/lesson-progress';
import { UI_TEXT } from '../../../lib/ui-text';

// 레슨 끝 표시와 '다 봤어요' 버튼(실제 레슨에서만 그려요).
// done 기록: 버튼을 누르거나, 마운트 뒤 사용자 입력(스크롤·휠·터치·키)이 있은 다음에 이 끝 표시가 화면에 보일 때 한 번.
// 첫 렌더·뒤로 가기 스크롤 복원·짧은 화면만으로는 기록하지 않아요(판정은 lib/lesson-progress doneStep).

const t = UI_TEXT.lesson;

export function LessonEnd({ lessonId }: { lessonId: string }) {
  const { snapshot, store } = useLearnerProgress();
  const done = isLessonDone(snapshot.progress, lessonId);
  const endRef = useRef<HTMLDivElement | null>(null);
  const trackerRef = useRef<DoneTracker | null>(null);
  const feed = useRef<(e: DoneEvent) => void>(() => undefined);

  feed.current = (e: DoneEvent) => {
    const cur = trackerRef.current;
    if (!cur) return;
    const { state, record } = doneStep(cur, e);
    trackerRef.current = state;
    if (record && !isLessonDone(store.getSnapshot().progress, lessonId)) void store.markDone(lessonId).catch(() => undefined);
  };

  useEffect(() => {
    trackerRef.current = startDoneTracker(performance.now());
    const onInput = (ev: Event) => {
      if (ev.isTrusted) feed.current({ type: 'input' });
    };
    const onScroll = (ev: Event) => {
      if (ev.isTrusted) feed.current({ type: 'scroll', at: performance.now() });
    };
    const opts: AddEventListenerOptions = { passive: true };
    const inputs = ['wheel', 'touchstart', 'touchmove', 'keydown'] as const;
    for (const name of inputs) window.addEventListener(name, onInput, opts);
    window.addEventListener('scroll', onScroll, opts);
    let io: IntersectionObserver | null = null;
    const el = endRef.current;
    if (el && typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        for (const en of entries) feed.current({ type: 'end', visible: en.isIntersecting });
      });
      io.observe(el);
    }
    return () => {
      for (const name of inputs) window.removeEventListener(name, onInput);
      window.removeEventListener('scroll', onScroll);
      io?.disconnect();
      trackerRef.current = null;
    };
  }, [lessonId]);

  return (
    <div className="lesson-end" ref={endRef} data-lesson-end={lessonId}>
      {done ? (
        <p className="lesson-end-done" role="status">
          {t.endRecorded}
        </p>
      ) : (
        <>
          <button type="button" className="btn outline" onClick={() => feed.current({ type: 'button' })}>
            {t.endDone}
          </button>
          <p>{t.endHint}</p>
        </>
      )}
    </div>
  );
}
