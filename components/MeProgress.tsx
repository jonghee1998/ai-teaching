'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readMeProgress, type MeProgressState } from '../lib/learner-progress-store';
import type { LessonRef } from '../lib/lesson-progress';
import { MeProgressView, type ModuleName } from './MeProgressView';

// 내 정보 '진도' 칸. /me는 서버에서 로그인을 확인한 화면이라 여기서는 GET /api/me/progress만 읽어요.
// 그림은 MeProgressView(훅 없음, npm test가 렌더해 확인)가 그려요.
// 읽기가 실패하면(연결·5xx·401) 빈 진도로 그리지 않고 'failed'로 두어 '다시 불러오기'로 다시 읽어요.

export function MeProgress({ lessons, modules }: { lessons: LessonRef[]; modules: ModuleName[] }) {
  const [state, setState] = useState<MeProgressState>({ status: 'loading', progress: {} });
  const alive = useRef(true);
  const read = useCallback(() => {
    setState({ status: 'loading', progress: {} });
    void readMeProgress().then((s) => {
      if (alive.current) setState(s);
    });
  }, []);
  useEffect(() => {
    alive.current = true;
    read();
    return () => {
      alive.current = false;
    };
  }, [read]);
  return <MeProgressView status={state.status} progress={state.progress} lessons={lessons} modules={modules} onRetry={read} />;
}
