import Link from 'next/link';
import { Suspense } from 'react';
import { AccountLink } from './AccountLink';
import { AiSheetHost } from './AiSheetHost';
import { HeaderFeedback } from './FeedbackButton';
import { FeedbackHost } from './FeedbackHost';
import { loadProviders } from '../lib/lesson-files';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT } from '../lib/ui-text';
import { Icon } from './Icon';

// 상단 고정 머리(docs/design/comp-account-topbar.png).
// 루트 layout은 지금 보는 레슨을 모르므로 페이지가 chapter를 넘겨 그립니다.
// 위쪽 바에는 사이트 이름·(하단 탭 없는 화면만 모바일) 의견·관리·계정만 있어요. '내 AI' 알약·'바꾸기'는 두지 않아요.
// '내 AI' 시트는 AiSheetHost(클라이언트, Suspense)가 그리고, 레슨 실습 칸 위·/me의 버튼(AiSheetButton)이 열어요.
// 로그인 표시(AccountLink)는 클라이언트에서 /api/auth/me로 그려요 — 여기서는 세션을 읽지 않아요(정적 생성 유지).
// 모바일(1023px 이하): 계정·관리는 아이콘(사람·방패)으로 줄여 한 줄에 들어가요.
// '의견 보내기': 데스크톱은 '.me'의 글자 버튼, 모바일은 하단 탭이 없는 화면(hasBottomTabs 없음)만 상단 바 아이콘 버튼.
// 하단 탭이 있는 화면(PageFrame만 hasBottomTabs를 넘김)은 하단 탭 넷째 칸가 모바일 진입점이에요.
// 의견 시트는 FeedbackHost(클라이언트, Suspense)가 한 번만 그려요.

export type Chapter = { label: string; title: string };

export function SiteHeader({ chapter, hasBottomTabs = false }: { chapter?: Chapter; hasBottomTabs?: boolean }) {
  const t = UI_TEXT.header;
  const providers = loadProviders();
  return (
    <header className="mast">
      <div className="mast-in">
        <Link className="brand" href="/" aria-label={`${SITE_NAME} — ${t.homeLabel}`}>
          {SITE_NAME}
        </Link>
        <span className="chap">
          {chapter ? (
            <>
              <b>{chapter.label}</b>
              {chapter.title}
            </>
          ) : null}
        </span>
        <div className="me">
          <HeaderFeedback hasBottomTabs={hasBottomTabs} icon={<Icon name="chat-circle-text" weight="duotone" />} />
          <span className="sep" aria-hidden="true" />
          <AccountLink
            userIcon={<Icon name="user-circle" weight="duotone" />}
            adminIcon={<Icon name="shield-check" weight="duotone" />}
          />
          <Suspense fallback={null}>
            <FeedbackHost providers={providers} closeIcon={<Icon name="x" />} />
          </Suspense>
          <Suspense fallback={null}>
            <AiSheetHost providers={providers} closeIcon={<Icon name="x" />} addIcon={<Icon name="plus" />} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
