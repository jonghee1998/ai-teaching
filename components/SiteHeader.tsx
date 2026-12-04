import Link from 'next/link';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT } from '../lib/ui-text';
import { Icon } from './Icon';

// 상단 고정 머리(docs/design/comp-account-topbar.png).
// 루트 layout은 지금 보는 레슨을 모르므로 페이지가 chapter를 넘겨 그립니다.
// '내 AI' 알약·바꾸기·의견 보내기는 이번 단계에서 자리만 둡니다(동작은 4단계).

export type Chapter = { label: string; title: string };

export function SiteHeader({ chapter, aiLabel }: { chapter?: Chapter; aiLabel?: string }) {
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
          <button type="button" className="pill" aria-haspopup="dialog" aria-label={`${t.myAiOpen}: ${aiLabel ?? t.myAiEmpty}`}>
            <i className={aiLabel ? undefined : 'empty'} />
            {aiLabel ?? t.myAiEmpty}
            <Icon name="caret-down" />
          </button>
          <button type="button" className="textbtn" aria-haspopup="dialog">
            {t.change}
          </button>
          <span className="sep" aria-hidden="true" />
          <a className="feedback" href="#feedback">
            {t.feedback}
          </a>
        </div>
      </div>
    </header>
  );
}
