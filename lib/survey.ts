// 첫 설문(수준·AI·요금제) 상태 계산과 완료 주소. 순수 TypeScript(JSX·파일 읽기 없음).
// 선택지는 lib/lesson-view.ts의 LEVEL_OPTIONS·UNSURE_LEVEL·AI_OPTIONS, 요금제는 content/providers.json.

import { AI_IDS, type AiId, type Level, type RealAiId } from './curriculum.ts';
import { formatAiQuery } from './lesson-view.ts';
import { validateProfile, type Profile, type ProfileEntry, type ProviderPlan, type Providers } from './providers.ts';

/** 설문을 마치면 처음 여는 레슨 */
export const FIRST_LESSON_ID = '1-1';

/**
 * AI 선택을 켜고 끄기. '안 써봄'(none)은 단독이라 고르면 다른 AI가 모두 빠지고,
 * 다른 AI를 고르면 '안 써봄'이 빠져요. 결과 순서는 AI_IDS 순서.
 */
export function toggleAi(selected: readonly AiId[], ai: AiId): AiId[] {
  if (selected.includes(ai)) return selected.filter((x) => x !== ai);
  const next = ai === 'none' ? ['none' as AiId] : [...selected.filter((x) => x !== 'none'), ai];
  return AI_IDS.filter((x) => next.includes(x));
}

/** AI 하나의 요금제 목록(안 써봄·모르는 AI는 빈 목록) */
export function plansFor(providers: Providers, ai: AiId): ProviderPlan[] {
  return providers.find((p) => p.ai === ai)?.plans ?? [];
}

/**
 * 화면에 보이는 요금제 이름. 데이터의 'TODO(확인 필요)' 표시는 확인이 끝날 때까지
 * 학습자 화면에도 그대로 남겨요(확인 안 된 요금제를 단정하지 않기 위해). 공백만 정리해요.
 */
export function planDisplayLabel(label: string): string {
  return label.replace(/\s+/g, ' ').trim();
}

/**
 * 고른 AI와 요금제로 Profile을 만들어요. AI가 없거나, 요금제를 안 고른 AI가 있거나,
 * validateProfile을 통과하지 못하면 null.
 */
export function surveyProfile(
  ais: readonly AiId[],
  plans: Partial<Record<RealAiId, string>>,
  providers: unknown,
): Profile | null {
  if (ais.length === 0) return null;
  const entries: ProfileEntry[] = [];
  for (const ai of ais) {
    if (ai === 'none') entries.push({ ai: 'none' });
    else {
      const plan = plans[ai];
      if (!plan) return null;
      entries.push({ ai, plan });
    }
  }
  const profile: Profile = { ais: entries };
  return validateProfile(profile, providers).length === 0 ? profile : null;
}

/** 설문 완료 주소: /learn/1-1?level=…&ai=… (ai 값은 formatAiQuery 결과) */
export function surveyHref(level: Level, profile: Profile, lessonId: string = FIRST_LESSON_ID): string {
  const q = new URLSearchParams({ level, ai: formatAiQuery(profile) });
  return `/learn/${lessonId}?${q.toString()}`;
}
