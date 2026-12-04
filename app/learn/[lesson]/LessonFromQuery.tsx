'use client';

import { useEffect, useRef } from 'react';
import { useLearnerProgress } from '../../../components/useLearnerProgress';
import { useLearnerSettings } from '../../../components/useLearnerSettings';
import { newUuid } from '../../../lib/learner-store';
import { visitFor, type Visit } from '../../../lib/lesson-progress';
import { LessonBody, type LessonBodyProps } from './LessonBody';
import { LessonEnd } from './LessonEnd';

// 내 수준·내 AI 구성에 맞춰 레슨 본문을 그려요. 값은 헤더 알약과 같은 훅(useLearnerSettings)에서 읽어요:
// 주소의 유효한 ?level·?ai(공유 링크) > 저장값 > 기본값.
// page에서 반드시 <Suspense>로 감싸요(fallback은 같은 LessonBody를 beginner0·AI 미선택으로 그린 것이라 정적 HTML에도 본문이 들어가요).
// 진도: 이 컴포넌트(실제 레슨)가 마운트된 뒤 레슨당 한 번 seen을 기록해요. 방문 id(visitId)는 마운트 때 만들어 ref에 고정해요.
// fallback 본문은 기록하지 않아요(퀴즈 저장·끝 표시도 실제 레슨에서만).
// seen 기록이 'failed'(로그인 여부를 잠깐 모름·브라우저 저장 막힘)면, 나중에 로그인 여부가 확인될 때 같은 visitId로 한 번 더 보내요.

export function LessonFromQuery(props: Omit<LessonBodyProps, 'level' | 'profile' | 'live' | 'end'>) {
  const { level, profile } = useLearnerSettings(props.providers);
  const lessonId = props.lesson.id;
  const visitRef = useRef<Visit | null>(null);
  const sentRef = useRef<string | null>(null);
  // 마지막 seen 기록이 실패한 방문(visitId). 로그인 여부가 바뀌어 확인되면 다시 보내요.
  const failedRef = useRef<string | null>(null);
  const { snapshot, store } = useLearnerProgress();

  const send = useRef((visit: Visit) => {
    failedRef.current = null;
    void store
      .markSeen(visit.lessonId, visit.visitId)
      .catch(() => 'failed' as const)
      .then((r) => {
        if (r === 'failed' && visitRef.current?.visitId === visit.visitId) failedRef.current = visit.visitId;
      });
  });

  useEffect(() => {
    const visit = visitFor(visitRef.current, lessonId, newUuid);
    visitRef.current = visit;
    if (sentRef.current === visit.visitId) return; // 같은 방문은 한 번만(개발 모드 이중 실행 포함)
    sentRef.current = visit.visitId;
    send.current(visit);
  }, [lessonId]);

  // 로그인 여부가 '모름'에서 확인으로 바뀌면 실패했던 seen을 같은 방문으로 다시 보내요(바뀔 때만이라 반복 요청은 없어요).
  const known = snapshot.status === 'ready' && snapshot.loggedIn !== null;
  const loggedIn = snapshot.loggedIn;
  useEffect(() => {
    const visit = visitRef.current;
    if (!known || !visit || failedRef.current !== visit.visitId) return;
    send.current(visit);
  }, [known, loggedIn]);

  return <LessonBody {...props} level={level} profile={profile} live end={<LessonEnd lessonId={lessonId} />} />;
}
