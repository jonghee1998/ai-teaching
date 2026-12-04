import type { Metadata } from 'next';
import { LegalDocView } from '../../components/LegalDocView';
import { TERMS } from '../../lib/legal-text';
import { SITE_NAME } from '../../lib/site';

// 이용약관(정적, DB 미사용).
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: `${TERMS.title} · ${SITE_NAME}`,
};

export default function TermsPage() {
  return <LegalDocView doc={TERMS} />;
}
