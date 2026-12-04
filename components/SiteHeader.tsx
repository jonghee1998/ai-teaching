import Link from 'next/link';
import type { ReactNode } from 'react';
import { AccountLink } from './AccountLink';
import { AiPill } from './AiPill';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT } from '../lib/ui-text';
import { Icon } from './Icon';

// 상단 고정 머리(docs/design/comp-account-topbar.png).
// 루트 layout은 지금 보는 레슨을 모르므로 페이지가 chapter를 넘겨 그립니다.
// '내 AI' 알약·바꾸기·의견 보내기는 이번 단계에서 자리만 둡니다(동작은 4단계).
// 로그인 표시(AccountLink)는 클라이언트에서 /api/auth/me로 그려요 — 여기서는 세션을 읽지 않아요(정적 생성 유지).

export type Chapter = { label: string; title: string };

/** 알약 오른쪽 ▾ 아이콘. 클라이언트 알약(MyAiPill)에 넘길 때도 써요. */
export const PillCaret = () => <Icon name="caret-down" />;

export function SiteHeader({
  chapter,
  aiLabel,
  aiPill,
}: {
  chapter?: Chapter;
  aiLabel?: string;
  /** 알약 자리를 통째로 바꿔요(레슨 화면: ?ai를 읽는 MyAiPill + Suspense) */
  aiPill?: ReactNode;
}) {
  const t = UI_TEXT.header;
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
          {aiPill ?? <AiPill label={aiLabel} caret={<PillCaret />} />}
          <button type="button" className="textbtn" aria-haspopup="dialog">
            {t.change}
          </button>
          <span className="sep" aria-hidden="true" />
          <a className="feedback" href="#feedback">
            {t.feedback}
          </a>
          <span className="sep" aria-hidden="true" />
          <AccountLink />
        </div>
      </div>
    </header>
  );
}
