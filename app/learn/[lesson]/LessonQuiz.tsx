'use client';

import { useEffect, useRef, useState } from 'react';
import { useProgress } from '../../../components/useProgress';
import type { Level } from '../../../lib/curriculum';
import { newUuid } from '../../../lib/learner-store';
import { choiceLetter } from '../../../lib/lesson-page';
import {
  answerQuiz,
  attemptFor,
  initialQuiz,
  quizComplete,
  quizKey,
  quizScore,
  shouldSaveQuiz,
  syncQuiz,
  type QuizAttempt,
} from '../../../lib/progress-view';
import { UI_TEXT } from '../../../lib/ui-text';

// 확인 문제(클라이언트). 보기를 고르면 바로 정답·해설(why)을 보여 줘요(한 번 고르면 바뀌지 않아요).
// 답 상태는 레슨·수준(quizKey)이 바뀌면 처음으로 돌아가요.
// 세 문제를 다 답했을 때만 한 번 저장해요(live일 때만 — Suspense 대체 본문은 저장하지 않아요).
// 그 시도의 clientId는 ref에 고정해 재렌더·재시도에도 같은 값이에요(서버·브라우저 모두 같은 clientId는 한 번만 저장).

export type QuizItemView = { q: string; choices: string[]; answer: number; why: string };

const t = UI_TEXT.lesson;

function useOptionalProgress(live: boolean) {
  // 훅 순서를 지키려고 항상 부르고, live가 아닐 때는 저장만 안 해요.
  const p = useProgress();
  return live ? p.store : null;
}

export function LessonQuiz({ lessonId, level, items, live }: { lessonId: string; level: Level; items: QuizItemView[]; live: boolean }) {
  const key = quizKey(lessonId, level);
  const [raw, setRaw] = useState(() => initialQuiz(key, items.length));
  const state = syncQuiz(raw, key, items.length);
  const attempt = useRef<QuizAttempt | null>(null);
  attempt.current = attemptFor(attempt.current, key, newUuid);
  const store = useOptionalProgress(live);
  const answers = items.map((q) => q.answer);
  const complete = quizComplete(state);
  const score = quizScore(state, answers);

  useEffect(() => {
    const a = attempt.current;
    if (!store || !a || !shouldSaveQuiz(a, state)) return;
    a.sent = true;
    void store
      .addQuiz({ clientId: a.clientId, lessonId, level, correct: score, total: items.length, at: new Date().toISOString() })
      .then((r) => {
        // 연결 실패면 같은 clientId로 다시 보낼 수 있게 풀어 둬요(버려진 쓰기는 다시 보내지 않아요).
        if (r === 'failed' && attempt.current === a) a.sent = false;
      });
  }, [state, store, lessonId, level, score, items.length]);

  return (
    <>
      <p className="pr-hint">{t.quizHint}</p>
      {items.map((q, qi) => {
        const picked = state.answers[qi];
        const answered = picked !== null;
        const right = answered && picked === q.answer;
        return (
          <div key={`${key}:${qi}`} className="qz" data-answered={answered ? (right ? 'right' : 'wrong') : undefined}>
            <p className="qz-q" id={`qz-${qi}`}>
              <b>{qi + 1}</b>
              {q.q}
            </p>
            <ol aria-labelledby={`qz-${qi}`}>
              {q.choices.map((c, ci) => {
                const cls = !answered ? '' : ci === q.answer ? ' is-answer' : ci === picked ? ' is-wrong' : ' is-off';
                return (
                  <li key={ci}>
                    <button
                      type="button"
                      className={`qz-c${cls}`}
                      aria-pressed={picked === ci}
                      aria-disabled={answered || undefined}
                      onClick={() => {
                        if (!answered) setRaw((s) => answerQuiz(syncQuiz(s, key, items.length), qi, ci));
                      }}
                    >
                      <span className="qz-l" aria-hidden="true">
                        {choiceLetter(ci)}
                      </span>
                      <span className="qz-t">{c}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="qz-why" aria-live="polite">
              {answered ? (
                <p>
                  <b>{right ? t.quizRight : `${t.quizWrong} ${choiceLetter(q.answer)}${t.quizWrongEnd}`}</b>
                  {q.why}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
      <p className="qz-score" aria-live="polite">
        {complete ? `${t.quizDone} ${score}/${items.length}` : ''}
      </p>
    </>
  );
}
