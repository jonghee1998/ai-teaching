import { SITE_NAME } from '../lib/site';

// 임시 첫 화면 — 진행 단계 3(화면 시안 확정) 전까지의 자리표시.

export default function Home() {
  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>{SITE_NAME}</h1>
      <p>코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳. 준비 중입니다.</p>
    </main>
  );
}
