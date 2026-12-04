import Link from 'next/link';
import { Suspense } from 'react';
import { AccountLink } from './AccountLink';
import { AiPill } from './AiPill';
import { HeaderFeedback } from './FeedbackButton';
import { FeedbackHost } from './FeedbackHost';
import { MyAiControl } from './MyAiControl';
import { loadProviders } from '../lib/lesson-files';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT } from '../lib/ui-text';
import { Icon } from './Icon';

// 상단 고정 머리(docs/design/comp-account-topbar.png).
// 루트 layout은 지금 보는 레슨을 모르므로 페이지가 chapter를 넘겨 그립니다.
// '내 AI' 알약·'바꾸기'는 MyAiControl(클라이언트, Suspense)이 그려요: 주소의 ?level·?ai > 저장값 > 기본값으로 보이고,
// 누르면 '내 AI' 시트가 열려요. 정적 HTML에는 fallback(미선택 알약)이 들어가요.
// 로그인 표시(AccountLink)는 클라이언트에서 /api/auth/me로 그려요 — 여기서는 세션을 읽지 않아요(정적 생성 유지).
// 모바일(1023px 이하): '바꾸기' 글자는 숨기고 알약('내 AI 바꾸기')만, 계정·관리는 아이콘(사람·방패)으로 줄여 한 줄에 들어가요.
// '의견 보내기': 데스크톱은 '.me'의 글자 버튼, 모바일은 하단 탭이 없는 화면(hasBottomTabs 없음)만 상단 바 아이콘 버튼.
// 하단 탭이 있는 화면(PageFrame만 hasBottomTabs를 넘김)은 하단 탭 옆 메뉴가 모바일 진입점이에요.
// 시트는 FeedbackHost(클라이언트, Suspense)가 한 번만 그려요.

export type Chapter = { label: string; title: string };

/** 알약 오른쪽 ▾ 아이콘 */
export const PillCaret = () => <Icon name="caret-down" />;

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
          <span className="label">{t.myAi}</span>
          <Suspense
            fallback={
              <>
                <AiPill caret={<PillCaret />} />
                <button type="button" className="textbtn change" aria-haspopup="dialog" aria-label={t.changeLabel}>
                  {t.change}
                </button>
              </>
            }
          >
            <MyAiControl
              providers={providers}
              caret={<PillCaret />}
              closeIcon={<Icon name="x" />}
              addIcon={<Icon name="plus" />}
            />
          </Suspense>
          <span className="sep" aria-hidden="true" />
          <HeaderFeedback hasBottomTabs={hasBottomTabs} icon={<Icon name="chat-circle-text" weight="duotone" />} />
          <span className="sep" aria-hidden="true" />
          <AccountLink
            userIcon={<Icon name="user-circle" weight="duotone" />}
            adminIcon={<Icon name="shield-check" weight="duotone" />}
          />
          <Suspense fallback={null}>
            <FeedbackHost providers={providers} closeIcon={<Icon name="x" />} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
