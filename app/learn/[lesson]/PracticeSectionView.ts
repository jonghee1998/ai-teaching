// 레슨 '실습' 칸의 그림(훅 없음). JSX 없이 createElement로 써서 npm test(node)가 바로 렌더해 순서·표시 횟수를 확인해요.
// 복사 상자(CopyBlock, 클라이언트)와 'AI 고르러 가기' 링크(next/link)는 LessonBody.tsx가 넘겨요.
//
// 그리는 순서
// - 옛 형식: 태그 → 실습 소개 → 예시 자료 → AI별 블록(각자 단계·프롬프트) → 확인할 것
// - 새 형식(format 2): 태그 → 실습 소개 → 예시 자료 → AI별 준비 블록(가입·기능 고르기 등 차이) → 공통 단계 → 공통 프롬프트 → 확인할 것
//   AI별 준비가 먼저 와야 위에서 아래로 따라 할 때 계정을 만들기 전에 프롬프트부터 보내지 않아요. 공통 단계·프롬프트는 AI가 몇 개든 한 번만 그려요.

import { createElement as h, Fragment, type ReactNode } from 'react';
import { isPracticeV2, type Practice } from '../../../lib/curriculum.ts';
import { aiName, aiPlanUnverified, aiWithPlan, practiceTags } from '../../../lib/lesson-page.ts';
import { practiceView, type PracticeItem } from '../../../lib/lesson-view.ts';
import type { Profile, Providers } from '../../../lib/providers.ts';
import { practiceNoteReasons, sharedPracticeUnverified } from '../../../lib/practice-note.ts';
import { UI_TEXT } from '../../../lib/ui-text.ts';
import { displayUnverified } from '../../../lib/unverified.ts';

const t = UI_TEXT.lesson;
/** 그릴 때만 TODO 표시를 지워요(원본은 그대로). */
const u = (s: string) => displayUnverified(s).text;

export type RenderCopy = (text: string, label: string, kind?: 'prompt' | 'material') => ReactNode;

export type PracticeSectionViewProps = {
  practice: Practice;
  profile: Profile | null;
  providers: Providers;
  /** 복사 상자 그리기(화면은 CopyBlock) */
  copy: RenderCopy;
  /** AI를 안 골랐을 때 '고르러 가기' 링크(화면은 next/link) */
  noAiLink: ReactNode;
};

function stepList(steps: string[]): ReactNode {
  const shown = steps.map(u).filter((x) => x !== '');
  if (shown.length === 0) return null;
  return h('ol', { className: 'steps' }, ...shown.map((s, i) => h('li', { key: i }, s)));
}

function unverifiedNote(reason: string): ReactNode {
  return h('p', { className: 'pr-hint pr-unverified', 'data-unverified': reason }, t.unverifiedNote);
}

function AiPractice(item: PracticeItem, profile: Profile, providers: Providers, copy: RenderCopy): ReactNode {
  const { ai, block } = item;
  const title = u(aiWithPlan(profile, providers, ai));
  const reasons = practiceNoteReasons(item, aiPlanUnverified(profile, providers, ai));
  const freeAlt = !item.canDo && item.freeAlt ? u(item.freeAlt) : '';
  const prompt = block.prompt ? u(block.prompt) : '';
  const note = block.note ? u(block.note) : '';
  return h(
    'div',
    { className: 'pr-ai', key: ai },
    h('h3', null, title, ai === 'none' && block.via ? h('small', null, `${aiName(block.via)} ${t.via}`) : null),
    freeAlt ? h('div', { className: 'note alt' }, h('b', null, t.freeAltTitle), `${t.freeAltLead} ${freeAlt}`) : null,
    note ? h('p', null, note) : null,
    stepList(block.steps),
    prompt ? copy(prompt, `${title} ${t.promptLabel}`) : null,
    reasons.length > 0 ? unverifiedNote(reasons.join(' ')) : null,
  );
}

/** 새 형식 실습의 공통 단계·프롬프트(모든 AI에 한 번만). AI별 준비 블록 뒤에 와요. */
function CommonSteps(steps: string[], prompt: string | undefined, copy: RenderCopy): ReactNode {
  // 표시를 지우기 전에 원본에서 TODO를 확인해요(AI별 블록 안내는 공통 문자열을 보지 않아요).
  const unverified = sharedPracticeUnverified(steps, prompt);
  const text = prompt ? u(prompt) : '';
  return h(
    'div',
    { className: 'pr-common' },
    stepList(steps),
    text ? copy(text, t.promptLabel) : null,
    unverified ? unverifiedNote('content') : null,
  );
}

export function PracticeSectionView({ practice, profile, providers, copy, noAiLink }: PracticeSectionViewProps): ReactNode {
  // 실습 블록 선택은 practiceView(→ practiceAis 순서 · canDo 판정)만 거쳐요.
  const items = practiceView(practice, profile, providers);
  const aiPart =
    profile && items.length > 0
      ? h(Fragment, null, ...items.map((item) => AiPractice(item, profile, providers, copy)))
      : h('div', { className: 'pr-empty' }, h('b', null, t.noAiTitle), h('p', null, t.noAiBody), noAiLink);
  const selfCheck = practice.selfCheck && practice.selfCheck.length > 0 ? practice.selfCheck : null;
  return h(
    'section',
    { className: 'practice', 'aria-labelledby': 'practice-title' },
    h('div', { className: 'sec' }, h('h2', { id: 'practice-title' }, t.practice)),
    h(
      'div',
      { className: 'tags' },
      ...practiceTags(practice.minPlan, practice.load).map((tag) => h('span', { key: tag.text, className: tag.tone }, tag.text)),
    ),
    practice.common ? h('p', null, u(practice.common)) : null,
    practice.material
      ? h(
          'div',
          { className: 'pr-material' },
          h('h3', null, t.material),
          h('p', { className: 'pr-hint' }, t.materialNote),
          copy(u(practice.material), t.material, 'material'),
        )
      : null,
    aiPart,
    isPracticeV2(practice) ? CommonSteps(practice.steps, practice.prompt, copy) : null,
    h(
      'div',
      { className: 'pr-check' },
      h('h3', null, t.check),
      h('p', null, u(practice.check)),
      selfCheck
        ? h(Fragment, null, h('h3', null, t.selfCheck), h('ul', null, ...selfCheck.map((s, i) => h('li', { key: i }, u(s)))))
        : null,
    ),
  );
}
