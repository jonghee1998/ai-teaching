'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { meProgressState } from '../lib/progress-store';
import { MeProgressView, type MeProgressState } from './MeProgressView';

// 내 정보(/me) '진도' 칸(클라이언트). GET /api/me/progress를 읽어 모듈마다 'n/전체'를 보여 줘요.
// 일시 실패(연결·5xx)면 빈 진도로 두지 않고 '다시 불러오기'를 보여 줘요. 401이면 로그인이 풀렸다고 알려요.
// /me는 서버에서 로그인을 확인하는 페이지라 CI 화면 검사에서는 찍히지 않아요 — 렌더는 npm test가 MeProgressView로 확인해요.

export function MeProgress({ modules, lessonIds }: { modules: { id: number; title: string }[]; lessonIds: string[] }) {
  const [state, setState] = useState<MeProgressState>({ status: 'loading' });
  const seq = useRef(0);
  const read = useCallback(() => {
    const mine = ++seq.current;
    setState({ status: 'loading' });
    void meProgressState().then((s) => {
      if (mine === seq.current) setState(s); // 나중에 시작한 읽기만 반영해요
    });
  }, []);
  useEffect(() => {
    read();
    return () => {
      seq.current += 1;
    };
  }, [read]);
  return <MeProgressView state={state} modules={modules} lessonIds={lessonIds} onRetry={read} />;
}
