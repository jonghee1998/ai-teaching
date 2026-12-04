'use client';

import Link from 'next/link';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { sharedSettingsStore } from '../lib/learner-settings-store';
import { lessonNumber } from '../lib/lesson-page';
import { moduleProgress, pickContinue, progressText } from '../lib/progress-view';
import { UI_TEXT } from '../lib/ui-text';
import { useProgress } from './useProgress';

// 홈의 '시작하기 / 이어서 하기'와 모듈별 진도(클라이언트).
// 저장된 수준·AI(설정)가 있으면 '이어서 하기'(가장 최근 seenAt 레슨, 안 봤으면 첫 레슨)와 모듈별 'n/전체',
// 설정이 없으면 '시작하기'(/start). 정적 HTML과 읽기 전에는 '시작하기'로 그려요(저장이 막혀도 그대로).
// 서버 세션을 읽지 않아요 — 로그인 여부·계정 기록은 브라우저가 /api/auth/me·/api/me/*로 알아요(정적 생성 유지).

const t = UI_TEXT.home;

function useHomeState(lessonIds: readonly string[]) {
  const settingsStore = sharedSettingsStore();
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.getSnapshot, settingsStore.getServerSnapshot);
  useEffect(() => {
    void settingsStore.load();
  }, [settingsStore]);
  const { snapshot } = useProgress();
  const ready = settings.status === 'ready' && snapshot.status === 'ready';
  const hasSettings = ready && !!settings.saved;
  return { ready, hasSettings, progress: snapshot.progress, target: pickContinue({ hasSettings, progress: snapshot.progress, lessonIds }) };
}

export function HomeStart({ lessonIds, titles, arrow }: { lessonIds: string[]; titles: Record<string, string>; arrow: ReactNode }) {
  const { ready, target } = useHomeState(lessonIds);
  if (target.kind === 'start') {
    return (
      <div className="start" data-home-start={ready ? 'start' : 'loading'}>
        <Link className="btn" href="/start">
          {t.start}
          {arrow}
        </Link>
        <p>{t.startNote}</p>
      </div>
    );
  }
  return (
    <div className="start" data-home-start="continue">
      <Link className="btn" href={target.href}>
        {t.continue}
        {arrow}
      </Link>
      <p>
        {target.fresh ? t.continueFresh : t.continueLast}{' '}
        <b>{`${lessonNumber(target.lessonId)} ${titles[target.lessonId] ?? ''}`}</b>
      </p>
    </div>
  );
}

export function ModuleProgress({ moduleId, lessonIds }: { moduleId: number; lessonIds: string[] }) {
  const { hasSettings, progress } = useHomeState(lessonIds);
  if (!hasSettings) return null;
  const c = moduleProgress(lessonIds, progress).get(moduleId);
  if (!c) return null;
  return (
    <p className="mprog">
      {t.progressLabel}{' '}
      <b data-module-progress={moduleId}>{progressText(c)}</b>
    </p>
  );
}
