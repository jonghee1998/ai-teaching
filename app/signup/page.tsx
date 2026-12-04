import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountShell } from '../../components/AccountShell';
import { currentUser } from '../../lib/server-session';
import { safeNextParam } from '../../lib/safe-next';
import { SITE_NAME } from '../../lib/site';
import { UI_TEXT } from '../../lib/ui-text';
import { SignupForm } from './SignupForm';

// 가입 화면. 이미 로그인했으면 next로 보내요(쿠키가 없으면 DB에 닿지 않음).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `${UI_TEXT.account.signupTitle} · ${SITE_NAME}`,
  robots: { index: false },
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNextParam((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <AccountShell>
      <SignupForm next={next} />
    </AccountShell>
  );
}
