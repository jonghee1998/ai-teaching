'use client';

import { useEffect, useRef } from 'react';
import { useLearnerSettings } from '../../../components/useLearnerSettings';
import { sharedProgressStore } from '../../../lib/learner-progress-store';
import { newUuid } from '../../../lib/learner-store';
import { visitFor, type Visit } from '../../../lib/lesson-progress';
import { LessonBody, type LessonBodyProps } from './LessonBody';
import { LessonEnd } from './LessonEnd';

// 내 수준·내 AI 구성에 맞춰 레슨 본문을 그려요. 값은 헤더 알약과 같은 훅(useLearnerSettings)에서 읽어요:
// 주소의 유효한 ?level·?ai(공유 링크) > 저장값 > 기본값.
// page에서 반드시 <Suspense>로 감싸요(fallback은 같은 LessonBody를 beginner0·AI 미선택으로 그린 것이라 정적 HTML에도 본문이 들어가요).
// 진도: 이 컴포넌트(실제 레슨)가 마운트된 뒤 레슨당 한 번 seen을 기록해요. 방문 id(visitId)는 마운트 때 만들어 ref에 고정해요.
// fallback 본문은 기록하지 않아요(퀴즈 저장·끝 표시도 실제 레슨에서만).

export function LessonFromQuery(props: Omit<LessonBodyProps, 'level' | 'profile' | 'live' | 'end'>) {
  const { level, profile } = useLearnerSettings(props.providers);
  const lessonId = props.lesson.id;
  const visitRef = useRef<Visit | null>(null);
  const sentRef = useRef<string | null>(null);

  useEffect(() => {
    const visit = visitFor(visitRef.current, lessonId, newUuid);
    visitRef.current = visit;
    if (sentRef.current === visit.visitId) return; // 같은 방문은 한 번만(개발 모드 이중 실행 포함)
    sentRef.current = visit.visitId;
    void sharedProgressStore()
      .markSeen(visit.lessonId, visit.visitId)
      .catch(() => undefined);
  }, [lessonId]);

  return <LessonBody {...props} level={level} profile={profile} live end={<LessonEnd lessonId={lessonId} />} />;
}
