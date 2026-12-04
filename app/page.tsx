import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PageFrame } from '../components/PageFrame';
import type { Module } from '../lib/curriculum';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT } from '../lib/ui-text';

// 임시 첫 화면 — 공통 틀(머리·3단·하단 탭)을 빌드로 확인하는 자리. 진짜 홈은 다음 스텝에서 만듭니다.

function loadModules(): Module[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'content/curriculum.json'), 'utf8')) as Module[];
}

export default function Home() {
  const modules = loadModules();
  const t = UI_TEXT.home;
  return (
    <PageFrame
      toc={
        <>
          <p className="ct">{t.modulesTitle}</p>
          <ol>
            {modules.map((m) => (
              <li key={m.id}>
                <b>{m.id}</b>
                {m.title}
              </li>
            ))}
          </ol>
        </>
      }
      rail={
        <>
          <h2>{t.railTitle}</h2>
          {t.railBody.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </>
      }
    >
      <h1>{SITE_NAME}</h1>
      <p className="lede">{t.lede}</p>
      <p className="note">{t.status}</p>
    </PageFrame>
  );
}
