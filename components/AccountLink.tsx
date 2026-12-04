'use client';

import { useEffect, useState } from 'react';
import { ACCOUNT_CHANGED_EVENT, accountLinkView } from '../lib/account-flow';

// 상단 바 로그인 표시. 서버에서 세션을 읽지 않고(레슨 정적 생성 유지) 브라우저에서 GET /api/auth/me를 불러요.
// 불러오는 동안·실패하면 '로그인' 링크, 로그인했으면 'OO 님'(→ /me).
// 내 정보 화면에서 이름을 바꾸면 ACCOUNT_CHANGED_EVENT로 새 이름을 받아 다시 그려요.

export function AccountLink() {
  const [view, setView] = useState(() => accountLinkView(null));

  useEffect(() => {
    let alive = true;
    const here = () => window.location.pathname + window.location.search;
    setView(accountLinkView(null, here()));
    fetch('/api/auth/me', { cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data) => {
        if (alive) setView(accountLinkView(data, here()));
      });
    const onChanged = (e: Event) => {
      const displayName = (e as CustomEvent<{ displayName?: unknown }>).detail?.displayName;
      if (alive) setView(accountLinkView({ user: { displayName } }, here()));
    };
    window.addEventListener(ACCOUNT_CHANGED_EVENT, onChanged);
    return () => {
      alive = false;
      window.removeEventListener(ACCOUNT_CHANGED_EVENT, onChanged);
    };
  }, []);

  return (
    <a className="who" href={view.href} title={view.loggedIn ? view.label : undefined}>
      {view.label}
    </a>
  );
}
