import Link from 'next/link';
import { UI_TEXT } from '../lib/ui-text';
import { FeedbackButton } from './FeedbackButton';
import { Icon } from './Icon';

// 모바일 하단 탭(배우기·용어·내 진도). 1024px 이상에서는 CSS로 숨깁니다.
// 아직 없는 화면은 링크 대신 '곧 열려요' 표시만 둡니다.
// 탭 옆(오른쪽 끝)에 '의견 보내기' 메뉴 버튼을 둬요(docs/PROJECT_PLAN.md 피드백 절) — 모바일에서 홈·레슨의 의견 진입점이에요.

export type TabId = 'learn' | 'glossary' | 'progress';

const TABS: { id: TabId; label: string; href?: string }[] = [
  { id: 'learn', label: UI_TEXT.tabs.learn, href: '/' },
  { id: 'glossary', label: UI_TEXT.tabs.glossary },
  { id: 'progress', label: UI_TEXT.tabs.progress },
];

export function BottomTabs({ current = 'learn' }: { current?: TabId }) {
  return (
    <nav className="tabs" aria-label={UI_TEXT.tabs.label}>
      {TABS.map((tab) =>
        tab.href ? (
          <Link key={tab.id} href={tab.href} aria-current={tab.id === current ? 'page' : undefined}>
            {tab.label}
          </Link>
        ) : (
          <span key={tab.id} aria-disabled="true" title={UI_TEXT.tabs.soon}>
            {tab.label}
          </span>
        ),
      )}
      <FeedbackButton className="tab-feedback" entry="tabs">
        <Icon name="chat-circle-text" weight="duotone" />
        <span>{UI_TEXT.feedback.open}</span>
      </FeedbackButton>
    </nav>
  );
}
