import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountSection } from '../../components/AccountSection';
import { MeProgress } from '../../components/MeProgress';
import { SiteHeader } from '../../components/SiteHeader';
import { loadLessons, loadModules } from '../../lib/lesson-files';
import { ME_LOGIN_REDIRECT, ME_TEXT } from '../../lib/me-account';
import { currentUser } from '../../lib/server-session';
import { SITE_NAME } from '../../lib/site';
import { UI_TEXT } from '../../lib/ui-text';
import { MeActions } from './MeActions';

// 내 정보 화면(시안 docs/design/comp-account-me-d.png). 로그인이 필요해요.
// 쿠키가 없으면 DB에 닿지 않고 바로 /login?next=/me로 보내요(lib/server-session.ts).
// 내 AI 구성 칸은 자리만 두고('곧 저장돼요'), 다음 단계에서 이어요.
// 진도 칸(MeProgress)은 클라이언트가 GET /api/me/progress를 읽어 모듈마다 'n/전체'를 보여 줘요.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `${ME_TEXT.title} · ${SITE_NAME}`,
  robots: { index: false },
};

export default async function MePage() {
  const user = await currentUser();
  if (!user) redirect(ME_LOGIN_REDIRECT);
  const modules = loadModules().map((m) => ({ id: m.id, title: m.title }));
  const lessonIds = loadLessons().map((l) => l.id);
  return (
    <>
      <a className="skip" href="#main">
        {UI_TEXT.frame.skip}
      </a>
      <SiteHeader />
      <main id="main" className="acct-page">
        <h1>{ME_TEXT.title}</h1>
        <p className="lede">{ME_TEXT.lede}</p>
        <section className="acct-block soon" aria-labelledby="acct-ai-title">
          <h2 id="acct-ai-title">
            {ME_TEXT.aiTitle} <span className="acct-soon">{ME_TEXT.soon}</span>
          </h2>
          <p>{ME_TEXT.aiLede}</p>
        </section>
        <MeProgress modules={modules} lessonIds={lessonIds} />
        <AccountSection displayName={user.displayName} loginId={user.loginId} />
        <MeActions />
      </main>
    </>
  );
}
