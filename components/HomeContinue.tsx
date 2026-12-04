'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { continueTarget, moduleProgress, progressText, type LessonRef } from '../lib/lesson-progress';
import { UI_TEXT } from '../lib/ui-text';
import { useLearnerProgress } from './useLearnerProgress';

// 홈 첫 버튼과 모듈별 진도(정적 HTML에는 기본 상태 '시작하기'가 들어가요).
// 저장된 수준·AI가 있으면 '이어서 하기'(가장 최근 본 레슨, 안 봤으면 첫 레슨)와 모듈별 'n/전체'를 보여 줘요.
// 저장값·진도는 브라우저(로그인 전) 또는 계정(/api/me/profile·/api/me/progress)에서 읽어요. localStorage가 막혀도 기본 상태예요.

const t = UI_TEXT.home;

export function HomeContinue({ lessons, arrow }: { lessons: LessonRef[]; arrow: ReactNode }) {
  const { snapshot, settings } = useLearnerProgress();
  const target = continueTarget(settings.saved !== null, snapshot.progress, lessons.map((l) => l.id));
  const seenAny = lessons.some((l) => snapshot.progress[l.id]?.seenAt);
  // 계정 진도를 잠깐 못 읽었으면(readFailed) '안 봤어요'로 단정하지 않고 안내만 바꿔요(다음 화면 이동 때 다시 읽어요).
  const note =
    target.kind === 'start' ? t.startNote : snapshot.readFailed && !seenAny ? t.progressUnknownNote : seenAny ? t.continueNote : t.firstNote;
  return (
    <div className="start" data-home-action={target.kind}>
      <Link className="btn" href={target.href}>
        {target.kind === 'start' ? t.start : t.continue}
        {arrow}
      </Link>
      <p>{note}</p>
    </div>
  );
}

/** 홈 모듈 한 줄의 진도(저장된 설정이 있을 때만). 예: '2/4 레슨을 봤어요' */
export function ModuleProgressLine({ module, lessons }: { module: number; lessons: LessonRef[] }) {
  const { snapshot, settings } = useLearnerProgress();
  // 계정 진도를 잠깐 못 읽었으면 '0/전체'처럼 틀린 값을 보여 주지 않아요.
  if (settings.saved === null || snapshot.readFailed) return null;
  const row = moduleProgress(snapshot.progress, lessons).find((m) => m.module === module);
  if (!row || row.total === 0) return null;
  const pct = Math.round((row.seen / row.total) * 100);
  return (
    <p className="mprog" data-module-progress={module}>
      <span className="mprog-bar" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </span>
      <span className="mprog-n">{progressText(row.seen, row.total)}</span> {t.moduleSeen}
    </p>
  );
}
