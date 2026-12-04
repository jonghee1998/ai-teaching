'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Level, QuizItem } from '../../../lib/curriculum';
import type { WriteResult } from '../../../lib/learner-progress-store';
import { sharedProgressStore } from '../../../lib/learner-progress-store';
import { newUuid, type QuizResult } from '../../../lib/learner-store';
import { choiceLetter } from '../../../lib/lesson-page';
import {
  allAnswered,
  attemptFor,
  createOnceGate,
  pickAnswer,
  picksFor,
  quizKey,
  quizResultOf,
  scoreQuiz,
  type QuizAttemptId,
  type QuizPicks,
} from '../../../lib/lesson-progress';
import { UI_TEXT } from '../../../lib/ui-text';

// 확인 문제 3개. 보기를 고르면 바로 맞음/틀림과 정답·해설(why)을 보여 줘요(한 번 고르면 바뀌지 않아요).
// 레슨이나 수준이 바뀌면 답 상태를 비우고 새 시도(새 clientId)로 시작해요:
// LessonBody가 key={quizKey(레슨, 수준)}로 이 컴포넌트를 새로 마운트해서 답·결과·저장 상태가 함께 비워져요.
// 세 문제를 다 답했을 때만 결과를 한 번 저장해요. 시도의 clientId는 ref에 고정해서 재렌더·다시 기록하기에도 같아요.
// save가 false(Suspense 대체 본문)면 저장하지 않아요.

const t = UI_TEXT.lesson;

type SaveState = 'idle' | 'saving' | WriteResult;

export function Quiz({ lessonId, level, quiz, save }: { lessonId: string; level: Level; quiz: QuizItem[]; save: boolean }) {
  const key = quizKey(lessonId, level);
  const attemptRef = useRef<QuizAttemptId | null>(null);
  attemptRef.current = attemptFor(attemptRef.current, key, newUuid);
  const attempt = attemptRef.current;
  const resultRef = useRef<QuizResult | null>(null);
  const gateRef = useRef(createOnceGate());

  const [state, setState] = useState<QuizPicks | null>(null);
  const [saved, setSaved] = useState<{ clientId: string; status: SaveState } | null>(null);
  // 열쇠(레슨·수준)가 바뀔 때마다 답·저장 상태를 실제로 비워요(LessonBody의 key 새 마운트와 별개로, 이 컴포넌트만 봐도 초기화돼요).
  // 예전 시도의 답을 가려 두기만 하지 않고 버리므로, A→B→A로 돌아와도 예전 답이 새 시도로 저장되지 않아요.
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setState(null);
    setSaved(null);
  }
  // 답 상태는 시도(clientId)에 묶어요: 열쇠가 바뀔 때마다 새 시도라 A→B→A로 돌아와도 예전 답이 남지 않아요.
  const picksKey = attempt.clientId;
  const picks = picksFor(state, picksKey, quiz.length);
  const done = allAnswered(picks, quiz);
  const score = scoreQuiz(picks, quiz);
  const saveStatus: SaveState = saved && saved.clientId === attempt.clientId ? saved.status : 'idle';

  const send = useCallback((result: QuizResult) => {
    if (!gateRef.current.take(result.clientId)) return;
    setSaved({ clientId: result.clientId, status: 'saving' });
    sharedProgressStore()
      .addQuiz(result)
      .catch((): WriteResult => 'failed')
      .then((status) => {
        if (status === 'failed') gateRef.current.release(result.clientId);
        setSaved((cur) => (cur && cur.clientId !== result.clientId ? cur : { clientId: result.clientId, status }));
      });
  }, []);

  useEffect(() => {
    if (!save || !done) return;
    // 이 시도의 결과는 한 번만 만들고 자동으로는 한 번만 보내요(실패하면 '다시 기록하기'로 같은 clientId·같은 시각을 다시 보내요).
    if (resultRef.current && resultRef.current.clientId === attempt.clientId) return;
    resultRef.current = quizResultOf(attempt, lessonId, level, picks, quiz, new Date().toISOString());
    if (resultRef.current) send(resultRef.current);
  }, [save, done, attempt, lessonId, level, picks, quiz, send]);

  const retry = () => {
    if (resultRef.current && resultRef.current.clientId === attempt.clientId) send(resultRef.current);
  };

  return (
    <>
      <p className="pr-hint">{t.quizHint}</p>
      {quiz.map((q, qi) => {
        const pick = picks[qi];
        const answered = pick !== null;
        const right = answered && pick === q.answer;
        return (
          <div key={qi} className="qz">
            <p className="qz-q" id={`qz-${qi}`}>
              <b>{qi + 1}</b>
              {q.q}
            </p>
            <ol aria-labelledby={`qz-${qi}`}>
              {q.choices.map((c, ci) => {
                const cls = ['qz-c'];
                if (answered && ci === q.answer) cls.push('is-answer');
                if (answered && ci === pick && ci !== q.answer) cls.push('is-wrong');
                return (
                  <li key={ci}>
                    <button
                      type="button"
                      className={cls.join(' ')}
                      aria-pressed={pick === ci}
                      aria-disabled={answered ? 'true' : undefined}
                      onClick={() => {
                        if (answered) return;
                        setState((s) => pickAnswer(s, picksKey, quiz, qi, ci));
                      }}
                    >
                      <span className="qz-l" aria-hidden="true">
                        {choiceLetter(ci)}
                      </span>
                      <span className="qz-t">{c}</span>
                      {pick === ci ? <span className="sr-only">{` ${t.quizPicked}`}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="qz-live" aria-live="polite">
              {answered ? (
                <div className={`qz-why ${right ? 'ok' : 'no'}`}>
                  <b>{`${right ? t.quizRight : t.quizWrong} ${t.quizAnswer} ${choiceLetter(q.answer)}. ${q.choices[q.answer] ?? ''}`}</b>
                  <p>{q.why}</p>
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
      <div className="qz-score" aria-live="polite">
        {done ? (
          <>
            <p>
              <b>{`${score.total}문제 중 ${score.correct}문제를 맞혔어요.`}</b>
              {save ? ` ${saveMessage(saveStatus)}` : ''}
            </p>
            {save && saveStatus === 'failed' ? (
              <button type="button" className="ghost" onClick={retry}>
                {t.quizRetry}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </>
  );
}

function saveMessage(s: SaveState): string {
  switch (s) {
    case 'server':
      return t.quizSavedAccount;
    case 'browser':
      return t.quizSavedBrowser;
    case 'dropped':
      return t.quizDropped;
    case 'failed':
      return t.quizFailed;
    default:
      return t.quizSaving;
  }
}
