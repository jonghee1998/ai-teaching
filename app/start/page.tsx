import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { SiteHeader } from '../../components/SiteHeader';
import type { Providers } from '../../lib/providers';
import { SITE_NAME } from '../../lib/site';
import { UI_TEXT } from '../../lib/ui-text';
import { StartSurvey } from './StartSurvey';

// 첫 설문(정적). 요금제 목록은 빌드 때 읽어 클라이언트 설문에 넘겨요.
// 이 페이지는 쿼리를 읽지 않아요. 설문 저장은 클라이언트(StartSurvey)가 /api/me/profile 응답으로 로그인 여부를 알아서 해요.

export const metadata: Metadata = {
  title: `${UI_TEXT.home.start} · ${SITE_NAME}`,
};

function loadProviders(): Providers {
  return JSON.parse(readFileSync(join(process.cwd(), 'content/providers.json'), 'utf8')) as Providers;
}

export default function StartPage() {
  const t = UI_TEXT.survey;
  return (
    <>
      <a className="skip" href="#main">
        {UI_TEXT.frame.skip}
      </a>
      <SiteHeader />
      <main id="main" className="page">
        <h1>{t.title}</h1>
        <p className="lede">{t.lede}</p>
        <StartSurvey providers={loadProviders()} />
      </main>
    </>
  );
}
