import type { Metadata } from 'next';
import { LegalDocView } from '../../components/LegalDocView';
import { PRIVACY } from '../../lib/legal-text';
import { SITE_NAME } from '../../lib/site';

// 개인정보 처리방침(정적, DB 미사용).
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: `${PRIVACY.title} · ${SITE_NAME}`,
};

export default function PrivacyPage() {
  return <LegalDocView doc={PRIVACY} />;
}
