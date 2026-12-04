'use client';

import { useLearnerSettings } from '../../../components/useLearnerSettings';
import { LessonBody, type LessonBodyProps } from './LessonBody';
import { LessonTracker } from './LessonTracker';

// 내 수준·내 AI 구성에 맞춰 레슨 본문을 그려요. 값은 헤더 알약과 같은 훅(useLearnerSettings)에서 읽어요:
// 주소의 유효한 ?level·?ai(공유 링크) > 저장값 > 기본값.
// page에서 반드시 <Suspense>로 감싸요(fallback은 같은 LessonBody를 beginner0·AI 미선택으로 그린 것이라 정적 HTML에도 본문이 들어가요).
// 진도 기록(seen·done·퀴즈 저장)은 여기(실제 레슨)에서만 켜요 — fallback LessonBody는 기록하지 않아요.

export function LessonFromQuery(props: Omit<LessonBodyProps, 'level' | 'profile' | 'record'>) {
  const { level, profile } = useLearnerSettings(props.providers);
  return (
    <>
      <LessonBody {...props} level={level} profile={profile} record />
      <LessonTracker lessonId={props.lesson.id} />
    </>
  );
}
