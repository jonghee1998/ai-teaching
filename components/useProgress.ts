'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { sharedProgressStore, type ProgressSnapshot, type ProgressStore } from '../lib/progress-store';

// 레슨 진도 저장소(lib/progress-store) 구독 훅. 홈·레슨·목차가 같이 써요.
// 서버 세션을 읽지 않아요 — 로그인 여부는 브라우저가 /api/auth/me·/api/me/*로 알아요(정적 생성 유지).

export function useProgress(): { snapshot: ProgressSnapshot; store: ProgressStore } {
  const store = sharedProgressStore();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  useEffect(() => {
    // 한 번 읽은 뒤에는 쓰기가 저장소 값을 바로 고치므로, 화면 여러 곳이 마운트해도 처음 한 번만 읽어요.
    if (store.getSnapshot().status === 'idle') void store.load();
  }, [store]);
  return { snapshot, store };
}
