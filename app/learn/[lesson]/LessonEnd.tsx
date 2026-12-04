'use client';

import { useEffect, useRef, useState } from 'react';
import { useLearnerProgress } from '../../../components/useLearnerProgress';
import { doneFailed, doneStep, isLessonDone, shouldRetryDone, startDoneTracker, type DoneEvent, type DoneTracker } from '../../../lib/lesson-progress';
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
  const mountRef = useRef(0); // 레슨이 바뀐 뒤 늦게 온 실패 결과가 새 tracker를 건드리지 않게
  const feed = useRef<(e: DoneEvent) => void>(() => undefined);
  // 마지막 기록이 실패했는지(브라우저 저장 막힘·일시 오류). 버튼 아래에 다시 누르라는 안내를 보여 줘요.
  const [failedFor, setFailedFor] = useState<string | null>(null);

  feed.current = (e: DoneEvent) => {
    const cur = trackerRef.current;
    if (!cur) return;
    const { state, record } = doneStep(cur, e);
    trackerRef.current = state;
    if (!record || isLessonDone(store.getSnapshot().progress, lessonId)) return;
    // 기록 중에는 tracker.done이 true라 중복 요청이 없어요. 일시 오류로 실패하면 풀어서 다시 누를 수 있게 해요.
    const mount = mountRef.current;
    setFailedFor(null);
    void store
      .markDone(lessonId)
      .catch(() => 'failed' as const)
      .then((result) => {
        if (shouldRetryDone(result) && mountRef.current === mount && trackerRef.current) {
          trackerRef.current = doneFailed(trackerRef.current);
          setFailedFor(lessonId);
        }
      });
  };

  useEffect(() => {
    mountRef.current += 1;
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
          <p role={failedFor === lessonId ? 'alert' : undefined}>{failedFor === lessonId ? t.endFailed : t.endHint}</p>
        </>
      )}
    </div>
  );
}
