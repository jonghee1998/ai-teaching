'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { returnFocus } from '../lib/focus-return';
import { hasSettingsQuery, withoutSettingsQuery } from '../lib/learner-settings';
import { aiPillLabel } from '../lib/lesson-page';
import type { Providers } from '../lib/providers';
import { UI_TEXT } from '../lib/ui-text';
import { AiPill } from './AiPill';
import { AiSheet, SHEET_ID } from './AiSheet';
import { useLearnerSettings } from './useLearnerSettings';

// 상단 '내 AI' 알약 + '바꾸기'. 둘 다 같은 시트를 열어요. 반드시 <Suspense>로 감싸 써요(훅이 주소 쿼리를 읽어요).
// 시트는 body에 그려요(.mast의 backdrop-filter가 fixed 위치의 기준이 되지 않게).
// 저장하면 저장값이 곧바로 헤더·본문에 반영되고, 주소에 ?level·?ai가 있었으면 router.replace로 지워요
// (그래야 새로 고쳐도 저장값이 보이고, KeepQueryLink가 다음 레슨에 옛 쿼리를 넘기지 않아요).

export function MyAiControl({
  providers,
  caret,
  closeIcon,
  addIcon,
}: {
  providers: Providers;
  caret: ReactNode;
  closeIcon: ReactNode;
  addIcon: ReactNode;
}) {
  const t = UI_TEXT.header;
  const settings = useLearnerSettings(providers);
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [announce, setAnnounce] = useState('');
  const pillRef = useRef<HTMLButtonElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  // 닫히면 연 버튼으로 포커스를 돌려줘요. 그 버튼이 숨겨졌으면(화면 크기가 바뀜) 같은 시트를 여는 다른 버튼으로 —
  // 건너뛰기 링크(.skip)로는 보내지 않아요.
  useEffect(() => {
    if (wasOpen.current && !open) returnFocus([openerRef.current, pillRef.current, changeRef.current]);
    wasOpen.current = open;
  }, [open]);

  function openFrom(btn: HTMLButtonElement | null) {
    openerRef.current = btn;
    setAnnounce('');
    setOpen(true);
  }

  function onSaved(result: 'server' | 'browser') {
    setOpen(false);
    setAnnounce(result === 'server' ? UI_TEXT.sheet.savedAccount : UI_TEXT.sheet.savedBrowser);
    const search = window.location.search;
    if (hasSettingsQuery(search)) {
      router.replace(`${pathname}${withoutSettingsQuery(search)}${window.location.hash}`, { scroll: false });
    }
  }

  const label = aiPillLabel(settings.profile, providers);
  return (
    <>
      <AiPill
        label={label?.short}
        full={label?.full}
        caret={caret}
        buttonRef={pillRef}
        expanded={open}
        controls={open ? SHEET_ID : undefined}
        onClick={() => openFrom(pillRef.current)}
      />
      <button
        ref={changeRef}
        type="button"
        className="textbtn change"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? SHEET_ID : undefined}
        aria-label={t.changeLabel}
        onClick={() => openFrom(changeRef.current)}
      >
        {t.change}
      </button>
      <span className="sr-only" role="status">
        {announce}
      </span>
      {open
        ? createPortal(
            <AiSheet
              settings={settings}
              ready={settings.snapshot.status === 'ready'}
              providers={providers}
              save={settings.store.save}
              onClose={() => setOpen(false)}
              onSaved={onSaved}
              closeIcon={closeIcon}
              addIcon={addIcon}
            />,
            document.body,
          )
        : null}
    </>
  );
}
