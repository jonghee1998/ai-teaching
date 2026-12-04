import { notFound } from 'next/navigation';
import { AdminView } from '../../../components/AdminView';
import { requireAdminPage } from '../../../lib/admin';
import { adminCookieHeader, loadAdminFeedback } from '../../../lib/admin-pages';
import { AdminFrame } from '../AdminFrame';

// 관리 화면 — 피드백 탭(ADMIN_ROUTES의 GET /admin/feedback).
// ① requireAdminPage(): 관리자가 아니면 404 ② 페이지 전용 로더: 가드를 다시 통과해야만 데이터를 읽고, 아니면 null → 404.
export const dynamic = 'force-dynamic';

export default async function AdminFeedbackPage() {
  await requireAdminPage();
  const data = await loadAdminFeedback(await adminCookieHeader());
  if (!data) notFound();
  return (
    <AdminFrame>
      <AdminView data={data} />
    </AdminFrame>
  );
}
