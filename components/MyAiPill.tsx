'use client';

import { useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { aiPillLabel } from '../lib/lesson-page';
import { parseAiQuery } from '../lib/lesson-view';
import type { Providers } from '../lib/providers';
import { AiPill } from './AiPill';

// 주소의 ?ai를 읽어 '내 AI' 알약에 보여 줘요. 반드시 <Suspense>로 감싸 써요
// (fallback은 미선택 알약). 저장·시트 열기는 4단계.

export function MyAiPill({ providers, caret }: { providers: Providers; caret: ReactNode }) {
  const params = useSearchParams();
  const label = aiPillLabel(parseAiQuery(params.get('ai'), providers), providers);
  return <AiPill label={label?.short} full={label?.full} caret={caret} />;
}
