import Link from 'next/link';
import { Suspense } from 'react';
import { AccountLink } from './AccountLink';
import { AiPill } from './AiPill';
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

export type Chapter = { label: string; title: string };

/** 알약 오른쪽 ▾ 아이콘 */
export const PillCaret = () => <Icon name="caret-down" />;

export function SiteHeader({ chapter }: { chapter?: Chapter }) {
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
