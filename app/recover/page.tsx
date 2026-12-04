import type { Metadata } from 'next';
import { AccountShell } from '../../components/AccountShell';
import { safeNextParam } from '../../lib/safe-next';
import { SITE_NAME } from '../../lib/site';
import { UI_TEXT } from '../../lib/ui-text';
import { RecoverForm } from './RecoverForm';

// 비밀번호 다시 만들기. 로그인한 상태에서도 열 수 있어요(세션은 읽지 않음).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: `${UI_TEXT.account.recoverTitle} · ${SITE_NAME}`,
  robots: { index: false },
};

export default async function RecoverPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNextParam((await searchParams).next);
  return (
    <AccountShell>
      <RecoverForm next={next} />
    </AccountShell>
  );
}
