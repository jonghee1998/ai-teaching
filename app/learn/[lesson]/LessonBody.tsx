import Link from 'next/link';
import type { ReactNode } from 'react';
import { CopyBlock } from '../../../components/CopyBlock';
import type { Lesson, Level, Practice } from '../../../lib/curriculum';
import { aiName, aiWithPlan, choiceLetter, practiceTags } from '../../../lib/lesson-page';
import { levelView, practiceView, type PracticeItem } from '../../../lib/lesson-view';
import type { Profile, Providers } from '../../../lib/providers';
import { UI_TEXT } from '../../../lib/ui-text';

// 레슨 본문 중 수준·내 AI에 따라 바뀌는 부분(훅 없음).
// LessonFromQuery(클라이언트, ?level·?ai)와 page의 Suspense fallback(beginner0·AI 미선택)이 같이 써요.
// 수준과 무관한 도식·3줄 요약은 서버에서 그려 slot으로 받아요(시안 순서: lede → 도식 → 요약 → 설명).

export type LessonBodyProps = {
  lesson: Lesson;
  level: Level;
  profile: Profile | null;
  providers: Providers;
  diagram?: ReactNode;
  summary?: ReactNode;
};

const t = UI_TEXT.lesson;

function AiPractice({ item, profile, providers }: { item: PracticeItem; profile: Profile; providers: Providers }) {
  const { ai, block } = item;
  const title = aiWithPlan(profile, providers, ai);
  return (
    <div className="pr-ai">
      <h3>
        {title}
        {ai === 'none' && block.via ? <small>{`${aiName(block.via)} ${t.via}`}</small> : null}
      </h3>
      {!item.canDo && item.freeAlt ? (
        <div className="note alt">
          <b>{t.freeAltTitle}</b>
          {`${t.freeAltLead} ${item.freeAlt}`}
        </div>
      ) : null}
      {block.steps.length > 0 ? (
        <ol className="steps">
          {block.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      ) : null}
      {block.prompt ? <CopyBlock text={block.prompt} label={`${title} ${t.promptLabel}`} /> : null}
    </div>
  );
}

function PracticeSection({ practice, profile, providers }: { practice: Practice; profile: Profile | null; providers: Providers }) {
  // 실습 블록 선택은 practiceView(→ practiceAis 순서 · canDo 판정)만 거쳐요.
  const items = practiceView(practice, profile, providers);
  return (
    <section className="practice" aria-labelledby="practice-title">
      <div className="sec">
        <h2 id="practice-title">{t.practice}</h2>
      </div>
      <div className="tags">
        {practiceTags(practice.minPlan, practice.load).map((tag) => (
          <span key={tag.text} className={tag.tone}>
            {tag.text}
          </span>
        ))}
      </div>
      <p>{practice.common}</p>
      {practice.material ? (
        <div className="pr-material">
          <h3>{t.material}</h3>
          <p className="pr-hint">{t.materialNote}</p>
          <CopyBlock text={practice.material} label={t.material} kind="material" />
        </div>
      ) : null}
      {profile && items.length > 0 ? (
        items.map((item) => <AiPractice key={item.ai} item={item} profile={profile} providers={providers} />)
      ) : (
        <div className="pr-empty">
          <b>{t.noAiTitle}</b>
          <p>{t.noAiBody}</p>
          <Link className="textlink" href="/start">
            {t.noAiLink}
          </Link>
        </div>
      )}
      <div className="pr-check">
        <h3>{t.check}</h3>
        <p>{practice.check}</p>
        {practice.selfCheck && practice.selfCheck.length > 0 ? (
          <>
            <h3>{t.selfCheck}</h3>
            <ul>
              {practice.selfCheck.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </section>
  );
}

export function LessonBody({ lesson, level, profile, providers, diagram, summary }: LessonBodyProps) {
  const v = levelView(lesson, level);
  return (
    <>
      <p className="lede">{v.lede}</p>
      {diagram}
      {summary}

      <section aria-labelledby="body-title">
        <div className="sec">
          <h2 id="body-title">{t.body}</h2>
        </div>
        {v.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <div className="note">
          <b>{t.note}</b>
          {v.misconception}
        </div>
        <div className="stuck">
          <button type="button" className="ghost" aria-disabled="true" aria-describedby="stuck-soon">
            {t.stuck}
          </button>
          <span id="stuck-soon">{t.stuckSoon}</span>
        </div>
      </section>

      <PracticeSection practice={v.practice} profile={profile} providers={providers} />

      <section className="quiz" aria-labelledby="quiz-title">
        <div className="sec">
          <h2 id="quiz-title">{t.quiz}</h2>
          <small>{t.quizCount}</small>
        </div>
        <p className="pr-hint">{t.quizLater}</p>
        {v.quiz.map((q, qi) => (
          <div key={qi} className="qz">
            <p className="qz-q">
              <b>{qi + 1}</b>
              {q.q}
            </p>
            <ol>
              {q.choices.map((c, ci) => (
                <li key={ci}>
                  <span className="qz-l" aria-hidden="true">
                    {choiceLetter(ci)}
                  </span>
                  {c}
                </li>
              ))}
            </ol>
            <details>
              <summary>{t.quizReveal}</summary>
              <p>
                <b>{`${t.quizAnswer} ${choiceLetter(q.answer)}. ${q.choices[q.answer] ?? ''}`}</b>
                {q.why}
              </p>
            </details>
          </div>
        ))}
      </section>
    </>
  );
}
