import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { HomeContinue, ModuleProgressLine } from '../components/HomeContinue';
import { Icon } from '../components/Icon';
import { PageFrame } from '../components/PageFrame';
import type { Module } from '../lib/curriculum';
import { firstLessonByModule, plainText } from '../lib/home';
import { lessonKey, sortLessonIds } from '../lib/lesson-page';
import type { LessonRef } from '../lib/lesson-progress';
import { SITE_NAME } from '../lib/site';
import { UI_TEXT, chapterLabel } from '../lib/ui-text';

// 홈(정적): 한 줄 소개, 첫 버튼('시작하기' 또는 '이어서 하기'), 10개 모듈 목록.
// 레슨 파일이 있는 모듈은 그 모듈의 첫 레슨으로 링크해요.
// 첫 버튼·모듈 진도는 클라이언트(HomeContinue)가 저장된 설정·진도를 읽어 바꿔요(정적 HTML은 '시작하기').

function loadModules(): Module[] {
  return JSON.parse(readFileSync(join(process.cwd(), 'content/curriculum.json'), 'utf8')) as Module[];
}

function loadLessonIds(): string[] {
  const dir = join(process.cwd(), 'content/lessons');
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(dir, d.name)))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length));
}

export default function Home() {
  const modules = loadModules();
  const ids = sortLessonIds(loadLessonIds());
  const first = firstLessonByModule(ids);
  const lessons: LessonRef[] = ids.map((id) => ({ id, module: lessonKey(id)![0] }));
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
      <HomeContinue lessons={lessons} arrow={<Icon name="arrow-right" />} />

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
                  {lesson ? <ModuleProgressLine module={m.id} lessons={lessons.filter((l) => l.module === m.id)} /> : null}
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
