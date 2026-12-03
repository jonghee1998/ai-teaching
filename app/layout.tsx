import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_NAME } from '../lib/site';

export const metadata: Metadata = {
  title: SITE_NAME,
  description: '코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
