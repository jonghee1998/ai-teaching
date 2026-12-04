'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useProgress } from '../../../components/useProgress';
import { newUuid } from '../../../lib/learner-store';
import { INITIAL_DONE_GATE, USER_INPUT_EVENTS, stepDoneGate, type DoneGate } from '../../../lib/progress-view';
import { UI_TEXT } from '../../../lib/ui-text';

// 레슨 진도 기록(실제 레슨 = LessonFromQuery 안에서만 그려요. Suspense 대체 본문에는 넣지 않아요).
// - seen: 마운트 뒤 레슨당 한 번, 마운트 때 만든 visitId(ref에 고정)와 함께.
// - done: '다 봤어요' 버튼, 또는 마운트 뒤 사용자 입력(휠·터치·키·마우스 누름)이 있은 다음 끝 표시가 보이게 될 때만.
//   첫 렌더·뒤로 가기 스크롤 복원·짧은 화면만으로는 기록하지 않아요(lib/progress-view stepDoneGate).
// 쓰기는 진도 저장소가 epoch·세션 티켓을 붙여 보내요(로그인 전이면 이 브라우저에).

const t = UI_TEXT.lesson;

export function LessonTracker({ lessonId, doneIcon }: { lessonId: string; doneIcon?: ReactNode }) {
  const { snapshot, store } = useProgress();
  const visit = useRef<{ lessonId: string; id: string } | null>(null);
  if (!visit.current || visit.current.lessonId !== lessonId) visit.current = { lessonId, id: newUuid() };
  const seenFor = useRef<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const done = !!snapshot.progress[lessonId]?.doneAt;
  const doneSent = useRef<string | null>(null);

  const markDone = () => {
    if (doneSent.current === lessonId) return;
    doneSent.current = lessonId;
    void store.markDone(lessonId).then((r) => {
      // 버려졌거나 실패하면 다음 기회에 다시 기록할 수 있게 풀어 둬요.
      if (r === 'dropped' || r === 'failed') doneSent.current = null;
    });
  };

  // seen: 레슨당 한 번(재렌더·StrictMode 재실행에도 한 번)
  useEffect(() => {
    if (seenFor.current === lessonId || !visit.current) return;
    seenFor.current = lessonId;
    void store.markSeen(lessonId, visit.current.id);
  }, [lessonId, store]);

  // done: 사용자 입력 뒤 끝 표시가 보이게 될 때
  useEffect(() => {
    const el = endRef.current;
    if (!el || typeof window === 'undefined') return;
    let gate: DoneGate = INITIAL_DONE_GATE;
    const step = (ev: Parameters<typeof stepDoneGate>[1]) => {
      const r = stepDoneGate(gate, ev);
      gate = r.state;
      if (r.fire) markDone();
    };
    const onInput = () => {
      step({ type: 'input' });
      for (const name of USER_INPUT_EVENTS) window.removeEventListener(name, onInput);
    };
    for (const name of USER_INPUT_EVENTS) window.addEventListener(name, onInput, { passive: true });
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver((entries) => {
        for (const e of entries) step({ type: 'visible', visible: e.isIntersecting });
      });
      io.observe(el);
    }
    return () => {
      for (const name of USER_INPUT_EVENTS) window.removeEventListener(name, onInput);
      io?.disconnect();
    };
    // markDone은 lessonId만 바뀌면 새로 만들어도 같은 일을 해요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  return (
    <div className="lesson-end" ref={endRef} data-lesson-end={lessonId} data-done={done ? 'true' : 'false'}>
      {done ? (
        <p className="lesson-done" role="status">
          {doneIcon}
          {t.doneAlready}
        </p>
      ) : (
        <>
          <button type="button" className="btn outline" onClick={markDone}>
            {t.doneButton}
          </button>
          <p>{t.doneLede}</p>
        </>
      )}
    </div>
  );
}
