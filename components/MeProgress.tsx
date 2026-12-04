'use client';

import { useEffect, useState } from 'react';
import { fetchProgress } from '../lib/learner-progress-store';
import type { Progress } from '../lib/learner-validate';
import type { LessonRef } from '../lib/lesson-progress';
import { MeProgressView, type MeProgressStatus, type ModuleName } from './MeProgressView';

// 내 정보 '진도' 칸. /me는 서버에서 로그인을 확인한 화면이라 여기서는 GET /api/me/progress만 읽어요.
// 그림은 MeProgressView(훅 없음, npm test가 렌더해 확인)가 그려요.

export function MeProgress({ lessons, modules }: { lessons: LessonRef[]; modules: ModuleName[] }) {
  const [state, setState] = useState<{ status: MeProgressStatus; progress: Progress }>({ status: 'loading', progress: {} });
  useEffect(() => {
    let alive = true;
    void fetchProgress().then((r) => {
      if (alive) setState(r.status === 200 ? { status: 'ready', progress: r.progress } : { status: 'failed', progress: {} });
    });
    return () => {
      alive = false;
    };
  }, []);
  return <MeProgressView status={state.status} progress={state.progress} lessons={lessons} modules={modules} />;
}
