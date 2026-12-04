'use client';

import { meProgressState } from '../lib/learner-progress-store';
import type { LessonRef } from '../lib/lesson-progress';
import { MeProgressView, type ModuleName } from './MeProgressView';
import { useLearnerProgress } from './useLearnerProgress';

// 내 정보 '진도' 칸. 홈·목차와 같은 진도 저장소(lib/learner-progress-store.ts)를 구독해요:
// 화면을 열 때 GET /api/me/progress로 다시 읽고(useLearnerProgress의 refresh), 로그인 뒤 남은 이관이 끝나거나
// (ImportResume → invalidate) 다른 탭에서 계정이 바뀌면 이미 열린 칸도 새 값으로 바뀌어요.
// 계정 진도를 확정해 읽었을 때만 그려요. 일시 실패(연결·5xx)·로그아웃은 빈 진도나 브라우저 기록 대신
// 'failed'로 두어 '다시 불러오기'(인증부터 다시 확인)로 다시 읽어요. 그림은 MeProgressView(npm test가 렌더해 확인)가 그려요.

export function MeProgress({ lessons, modules }: { lessons: LessonRef[]; modules: ModuleName[] }) {
  const { snapshot, store } = useLearnerProgress();
  const view = meProgressState(snapshot);
  return (
    <MeProgressView
      status={view.status}
      progress={view.progress}
      lessons={lessons}
      modules={modules}
      onRetry={() => void store.load({ fresh: true })}
    />
  );
}
