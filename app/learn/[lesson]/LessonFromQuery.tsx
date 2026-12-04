'use client';

import { useSearchParams } from 'next/navigation';
import { parseAiQuery, parseLevel } from '../../../lib/lesson-view';
import { LessonBody, type LessonBodyProps } from './LessonBody';

// 주소의 ?level·?ai를 읽어 레슨 본문을 그려요. page에서 반드시 <Suspense>로 감싸요
// (fallback은 같은 LessonBody를 beginner0·AI 미선택으로 그린 것이라 정적 HTML에도 본문이 들어가요).

export function LessonFromQuery(props: Omit<LessonBodyProps, 'level' | 'profile'>) {
  const params = useSearchParams();
  const level = parseLevel(params.get('level'));
  const profile = parseAiQuery(params.get('ai'), props.providers);
  return <LessonBody {...props} level={level} profile={profile} />;
}
