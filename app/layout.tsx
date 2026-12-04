import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { ImportResume } from '../components/ImportResume';
import { SITE_NAME } from '../lib/site';
import './globals.css';

// 글꼴은 npm 패키지(wanted-sans, pretendard)의 가변 글꼴을 자체 호스팅합니다(외부 CDN 없음).
const wanted = localFont({
  src: '../node_modules/wanted-sans/fonts/webfonts/variable/complete/woff2/WantedSansVariable.woff2',
  variable: '--font-wanted',
  weight: '400 1000',
  display: 'swap',
  preload: false,
});

const pretendard = localFont({
  src: '../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
  variable: '--font-pretendard',
  weight: '45 920',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: SITE_NAME,
  description: '코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f3f4f6',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${wanted.variable} ${pretendard.variable}`}>
      <body>
        {children}
        <ImportResume />
      </body>
    </html>
  );
}
