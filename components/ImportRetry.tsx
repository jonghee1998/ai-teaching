'use client';

import { useEffect } from 'react';
import { retryPendingImport } from '../lib/learner-sync';

// 페이지를 열 때 남은 이관(로그인·가입·복구 직후 다 못 보낸 묶음)을 다시 보내요. 화면에는 아무것도 그리지 않아요.
// 대기 스냅샷('ait:import-pending')이 없으면 요청을 하지 않아요. 로그인 여부는 /api/me/profile 응답으로만 알아요
// (서버 세션 코드를 import하지 않아 홈·설문·레슨의 정적 생성을 그대로 지켜요).
export function ImportRetry() {
  useEffect(() => {
    void retryPendingImport();
  }, []);
  return null;
}
