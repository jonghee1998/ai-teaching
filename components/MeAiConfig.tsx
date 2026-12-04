'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { meProfileState } from '../lib/learner-store';
import type { Providers } from '../lib/providers';
import { MeAiConfigView, type MeAiState } from './MeAiConfigView';

// 내 정보(/me) '내 AI 구성' 칸(클라이언트). GET /api/me/profile을 읽어 내 수준과 AI·요금제를 보여 줘요.
// 일시 실패(연결·5xx)면 '다시 불러오기', 401이면 로그인이 풀렸다고 알려요. 바꾸기는 상단 '내 AI' 시트가 맡아요.
// /me는 CI 화면 검사에서 찍히지 않아요 — 렌더는 npm test가 MeAiConfigView로 확인해요.

export function MeAiConfig({ providers }: { providers: Providers }) {
  const [state, setState] = useState<MeAiState>({ status: 'loading' });
  const seq = useRef(0);
  const read = useCallback(() => {
    const mine = ++seq.current;
    setState({ status: 'loading' });
    void meProfileState().then((s) => {
      if (mine === seq.current) setState(s); // 나중에 시작한 읽기만 반영해요
    });
  }, []);
  useEffect(() => {
    read();
    return () => {
      seq.current += 1;
    };
  }, [read]);
  return <MeAiConfigView state={state} providers={providers} onRetry={read} />;
}
