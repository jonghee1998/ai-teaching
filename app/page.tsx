import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { HomeStart, ModuleProgress } from '../components/HomeProgress';
import { Icon } from '../components/Icon';
import { PageFrame } from '../components/PageFrame';
import type { Module } from '../lib/curriculum';
import { firstLessonByModule, plainText } from '../lib/home';
import { loadLessons } from '../lib/lesson-files';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT, chapterLabel } from '../lib/ui-text';

// 홈(정적): 한 줄 소개, '시작하기'/'이어서 하기'(HomeStart, 클라이언트), 10개 모듈 목록.
// 레슨 파일이 있는 모듈은 그 모듈의 첫 레슨으로 링크하고, 저장된 설정이 있으면 모듈별 진도('n/전체')를 보여 줘요.

function loadModules(): Module[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'content/curriculum.json'), 'utf8')) as Module[];
}

export default function Home() {
  const modules = loadModules();
  const lessons = loadLessons();
  const lessonIds = lessons.map((l) => l.id);
  const titles = Object.fromEntries(lessons.map((l) => [l.id, l.title]));
  const first = firstLessonByModule(lessonIds);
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
                  {lesson ? <Link href={`/learn/${lesson}`}>{m.title}</Link> : m.title}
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
      <HomeStart lessonIds={lessonIds} titles={titles} arrow={<Icon name="arrow-right" />} />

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
                <div className="what">
                  <h3>{m.title}</h3>
                  <p>{plainText(m.summary)}</p>
                  {lesson ? <ModuleProgress moduleId={m.id} lessonIds={lessonIds} /> : null}
                </div>
                {lesson ? (
                  <Link className="go" href={`/learn/${lesson}`} aria-label={`${chapterLabel(m.id)} ${m.title} — ${t.openLesson}`}>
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
