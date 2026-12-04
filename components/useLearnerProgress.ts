'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { sharedProgressStore, type ProgressSnapshot, type ProgressStore } from '../lib/learner-progress-store';
import { sharedSettingsStore, type SettingsSnapshot } from '../lib/learner-settings-store';

// 진도(목차 완료 표시·홈 이어서 하기·레슨 seen/done·퀴즈)와 저장된 설정을 같이 읽는 훅.
// 서버 세션을 읽지 않아요 — 로그인 여부는 브라우저가 /api/auth/me·/api/me/*로 알아요(정적 생성 유지).
// 첫 렌더(정적 HTML·하이드레이션)는 빈 진도·설정 없음이라 '시작하기' 같은 기본 상태예요.

export type LearnerProgress = { snapshot: ProgressSnapshot; settings: SettingsSnapshot; store: ProgressStore };

export function useLearnerProgress(): LearnerProgress {
  const store = sharedProgressStore();
  const settingsStore = sharedSettingsStore();
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot, settingsStore.getServerSnapshot);

  useEffect(() => {
    // 처음이면 읽고, 지난번이 일시 실패(로그인 여부 모름·진도 GET 실패)였으면 화면 이동 때 다시 읽어요.
    // 여러 곳이 동시에 불러도 요청은 한 번이에요(refresh가 읽는 중인 결과를 같이 기다려요).
    void store.refresh();
  }, [store]);

  return { snapshot, settings, store };
}
