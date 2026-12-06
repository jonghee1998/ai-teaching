import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { HomeNews } from '../components/HomeNews';
import { HomeStart, ModuleCount } from '../components/HomeProgress';
import { Icon } from '../components/Icon';
import { ModuleIntroView } from '../components/ModuleIntroView';
import { PageFrame } from '../components/PageFrame';
import type { Module } from '../lib/curriculum';
import { firstLessonByModule, moduleStats } from '../lib/home';
import { loadLessons } from '../lib/lesson-files';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT, chapterLabel } from '../lib/ui-text';

// 홈(정적): 한 줄 소개, '시작하기'(/start) 또는 '이어서 하기', 10개 모듈 목록(장마다 promise 한 문장 + '레슨 N개 · 약 M분', ModuleIntroView).
// 레슨 파일이 있는 모듈은 그 모듈의 첫 레슨으로 링크해요.
// 진도 부분(HomeStart·ModuleCount)은 클라이언트에서 저장값·진도를 읽어 바꿔요(정적 HTML에는 '시작하기').
// '새 소식'(HomeNews)도 클라이언트에서 진도·학습 시작 시각을 읽은 뒤에만 그려요(정적 HTML에는 없음).

function loadModules(): Module[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'content/curriculum.json'), 'utf8')) as Module[];
}

function loadLessonTitles(): Record<string, string> {
  const dir = join(process.cwd(), 'content/lessons');
  const out: Record<string, string> = {};
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(dir, d.name))) {
      if (!f.endsWith('.json')) continue;
      const lesson = JSON.parse(readFileSync(join(dir, d.name, f), 'utf8')) as { id: string; title: string };
      out[lesson.id] = lesson.title;
    }
  }
  return out;
}

export default function Home() {
  const modules = loadModules();
  const titles = loadLessonTitles();
  const lessonIds = Object.keys(titles);
  const first = firstLessonByModule(lessonIds);
  // 새 소식 판정에 쓸 레슨(추가 표시가 있는 것만): 클라이언트가 진도·startedAt을 읽은 뒤 판정해요.
  const allLessons = loadLessons();
  const stats = moduleStats(allLessons);
  const newsLessons = allLessons
    .filter((l) => l.updates?.some((u) => u.level === 'added'))
    .map((l) => ({ id: l.id, updates: l.updates }));
  const t = UI_TEXT.home;
  return (
    <PageFrame
      toc={
        <>
          <p className="ct">{t.modulesTitle}</p>
          <ol>
            {modules.map((m) => {
              const lesson = first.get(m.id);
              return (
                <li key={m.id}>
                  <b>{m.id}</b>
                  {lesson ? (
                    // 목차·모듈 목록 링크는 미리 받지 않아요(레슨 하나가 64KB쯤이라 10개를 미리 받으면 첫 화면이 무거워요 — docs/QUALITY.md).
                    <Link href={`/learn/${lesson}`} prefetch={false}>
                      {m.title}
                    </Link>
                  ) : (
                    m.title
                  )}
                </li>
              );
            })}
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
      <p className="about-link">
        <Link className="textlink" href="/about">
          {t.aboutLink}
        </Link>
      </p>
      <HomeStart lessonIds={lessonIds} titles={titles} arrow={<Icon name="arrow-right" />} />
      <HomeNews lessons={newsLessons} titles={titles} arrow={<Icon name="caret-right" />} />

      <section className="modules" aria-labelledby="modules-title">
        <div className="sec">
          <h2 id="modules-title">{t.modulesTitle}</h2>
        </div>
        <p className="sec-lede">{t.modulesLede}</p>
        <ol>
          {modules.map((m) => {
            const lesson = first.get(m.id);
            return (
              <li key={m.id} className={lesson ? 'open' : undefined}>
                <b className="num">{chapterLabel(m.id)}</b>
                <ModuleIntroView module={m} stats={stats.get(m.id)}>
                  {lesson ? <ModuleCount module={m.id} lessonIds={lessonIds} /> : null}
                </ModuleIntroView>
                {lesson ? (
                  <Link className="go" href={`/learn/${lesson}`} prefetch={false} aria-label={`${chapterLabel(m.id)} ${m.title} — ${t.openLesson}`}>
                    {t.openLesson}
                    <Icon name="caret-right" />
                  </Link>
                ) : (
                  <span className="soon">{t.soon}</span>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </PageFrame>
  );
}
