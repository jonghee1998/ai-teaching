'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CopyBlock } from '../../../components/CopyBlock';
import type { Practice, RealAiId } from '../../../lib/curriculum';
import { STORAGE_KEYS, browserStorage } from '../../../lib/learner-store';
import type { Profile, Providers } from '../../../lib/providers';
import { UI_TEXT } from '../../../lib/ui-text';
import { PracticeSectionView } from './PracticeSectionView';

// 실습 칸(클라이언트). 순서·표시 횟수는 PracticeSectionView(npm test가 렌더해 확인)가 정하고,
// 여기서는 AI 고르기 탭에서 고른 AI를 이 브라우저('ait:practice-ai')에 기억해요.
// 처음(기억한 값이 없거나 지금 고른 AI 목록에 없으면)은 사용자가 처음 고른 AI를 열어요.
// 기억한 값은 그린 뒤(useEffect)에 읽어요 — 정적 HTML·첫 렌더와 어긋나지 않게요.

function readPicked(): string | null {
  try {
    return browserStorage()?.getItem(STORAGE_KEYS.practiceAi) ?? null;
  } catch {
    return null;
  }
}

function savePicked(ai: RealAiId): void {
  try {
    browserStorage()?.setItem(STORAGE_KEYS.practiceAi, ai);
  } catch {
    /* 저장이 막혀도 이번 화면에서는 바뀌어요 */
  }
}

export function PracticeSection({ practice, profile, providers }: { practice: Practice; profile: Profile | null; providers: Providers }) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(readPicked()), []);
  return (
    <PracticeSectionView
      practice={practice}
      profile={profile}
      providers={providers}
      picked={picked}
      onPick={(ai) => {
        setPicked(ai);
        savePicked(ai);
      }}
      copy={(text, label, kind) => <CopyBlock text={text} label={label} kind={kind} />}
      noAiLink={
        <Link className="textlink" href="/start">
          {UI_TEXT.lesson.noAiLink}
        </Link>
      }
    />
  );
}
