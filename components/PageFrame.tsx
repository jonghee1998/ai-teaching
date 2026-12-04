import type { ReactNode } from 'react';
import { UI_TEXT } from '../lib/ui-text';
import { BottomTabs, type TabId } from './BottomTabs';
import { SiteHeader, type Chapter } from './SiteHeader';

// 공통 틀: 상단 머리 + 3단(데스크톱 목차 260 · 본문 · 패널 300) + 모바일 하단 탭.
// 1023px 이하에서는 목차·패널을 숨기고 본문 한 열로 그립니다(레슨 목차는 본문 안 접는 목록으로).

export function PageFrame({
  chapter,
  aiLabel,
  aiPill,
  toc,
  rail,
  tab = 'learn',
  children,
}: {
  chapter?: Chapter;
  aiLabel?: string;
  aiPill?: ReactNode;
  toc?: ReactNode;
  rail?: ReactNode;
  tab?: TabId;
  children: ReactNode;
}) {
  return (
    <>
      <a className="skip" href="#main">
        {UI_TEXT.frame.skip}
      </a>
      <SiteHeader chapter={chapter} aiLabel={aiLabel} aiPill={aiPill} />
      <div className="wrap">
        <nav className="toc" aria-label={UI_TEXT.frame.toc}>
          {toc}
        </nav>
        <main id="main" className="sheet">
          {children}
          <p className="mobile-foot">
            <a className="feedback" href="#feedback">
              {UI_TEXT.header.feedback}
            </a>
          </p>
        </main>
        <aside className="rail" aria-label={UI_TEXT.frame.rail}>
          {rail}
        </aside>
      </div>
      <BottomTabs current={tab} />
    </>
  );
}
