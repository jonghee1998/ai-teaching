'use client';

import { useEffect, useState } from 'react';
import { accountLinkView } from '../lib/account-flow';

// 상단 바 로그인 표시. 서버에서 세션을 읽지 않고(레슨 정적 생성 유지) 브라우저에서 GET /api/auth/me를 불러요.
// 불러오는 동안·실패하면 '로그인' 링크, 로그인했으면 'OO 님'(→ /me).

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
    return () => {
      alive = false;
    };
  }, []);

  return (
    <a className="who" href={view.href} title={view.loggedIn ? view.label : undefined}>
      {view.label}
    </a>
  );
}
