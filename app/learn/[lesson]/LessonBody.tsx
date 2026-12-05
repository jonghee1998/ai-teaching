import Link from 'next/link';
import type { ReactNode } from 'react';
import { CopyBlock } from '../../../components/CopyBlock';
import { FeedbackButton } from '../../../components/FeedbackButton';
import { isPracticeV2, type Lesson, type Level, type Practice } from '../../../lib/curriculum';
import { aiName, aiPlanUnverified, aiWithPlan, practiceTags } from '../../../lib/lesson-page';
import { levelView, practiceView, type PracticeItem } from '../../../lib/lesson-view';
import type { Profile, Providers } from '../../../lib/providers';
import { practiceNoteReasons, sharedPracticeUnverified } from '../../../lib/practice-note';
import { UI_TEXT } from '../../../lib/ui-text';
import { displayUnverified } from '../../../lib/unverified';
import { QuizSection } from './QuizSection';

// 레슨 본문 중 수준·내 AI에 따라 바뀌는 부분(훅 없음).
// LessonFromQuery(클라이언트, ?level·?ai)와 page의 Suspense fallback(beginner0·AI 미선택)이 같이 써요.
// 수준과 무관한 도식·3줄 요약은 서버에서 그려 slot으로 받아요(시안 순서: lede → 도식 → 요약 → 설명).
// '이해 안 돼요'는 의견 보내기 시트를 종류 '이해 안 돼요'로 미리 고른 채 열어요 — 첨부 수준·AI는 이 본문이 적용한 level·profile이에요.
// 확인 문제는 QuizSection(클라이언트, 고르면 바로 채점)이 그리고, 레슨·수준이 바뀌면 key로 처음부터 다시 그려요.

export type LessonBodyProps = {
  lesson: Lesson;
  level: Level;
  profile: Profile | null;
  providers: Providers;
  diagram?: ReactNode;
  summary?: ReactNode;
  /** 퀴즈 결과를 저장할지(실제 레슨 LessonFromQuery만 켜요. Suspense fallback은 저장하지 않아요). */
  record?: boolean;
};

const t = UI_TEXT.lesson;
/** 그릴 때만 TODO 표시를 지워요(원본은 그대로). */
const u = (s: string) => displayUnverified(s).text;

function AiPractice({ item, profile, providers }: { item: PracticeItem; profile: Profile; providers: Providers }) {
  const { ai, block } = item;
  const title = u(aiWithPlan(profile, providers, ai));
  const reasons = practiceNoteReasons(item, aiPlanUnverified(profile, providers, ai));
  const freeAlt = !item.canDo && item.freeAlt ? u(item.freeAlt) : '';
  const steps = block.steps.map(u).filter((x) => x !== '');
  const prompt = block.prompt ? u(block.prompt) : '';
  const note = block.note ? u(block.note) : '';
  return (
    <div className="pr-ai">
      <h3>
        {title}
        {ai === 'none' && block.via ? <small>{`${aiName(block.via)} ${t.via}`}</small> : null}
      </h3>
      {freeAlt ? (
        <div className="note alt">
          <b>{t.freeAltTitle}</b>
          {`${t.freeAltLead} ${freeAlt}`}
        </div>
      ) : null}
      {note ? <p>{note}</p> : null}
      {steps.length > 0 ? (
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      ) : null}
      {prompt ? <CopyBlock text={prompt} label={`${title} ${t.promptLabel}`} /> : null}
      {reasons.length > 0 ? (
        <p className="pr-hint pr-unverified" data-unverified={reasons.join(' ')}>
          {t.unverifiedNote}
        </p>
      ) : null}
    </div>
  );
}

/** 새 형식 실습의 공통 단계·프롬프트(모든 AI에 한 번만) */
function CommonSteps({ steps, prompt }: { steps: string[]; prompt?: string }) {
  // 표시를 지우기 전에 원본에서 TODO를 확인해요(AI별 블록 안내는 공통 문자열을 보지 않아요).
  const unverified = sharedPracticeUnverified(steps, prompt);
  const shown = steps.map(u).filter((x) => x !== '');
  const text = prompt ? u(prompt) : '';
  return (
    <>
      {shown.length > 0 ? (
        <ol className="steps">
          {shown.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      ) : null}
      {text ? <CopyBlock text={text} label={t.promptLabel} /> : null}
      {unverified ? (
        <p className="pr-hint pr-unverified" data-unverified="content">
          {t.unverifiedNote}
        </p>
      ) : null}
    </>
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
      {practice.common ? <p>{u(practice.common)}</p> : null}
      {practice.material ? (
        <div className="pr-material">
          <h3>{t.material}</h3>
          <p className="pr-hint">{t.materialNote}</p>
          <CopyBlock text={u(practice.material)}label={t.material} kind="material" />
        </div>
      ) : null}
      {isPracticeV2(practice) ? <CommonSteps steps={practice.steps} prompt={practice.prompt} /> : null}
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
        <p>{u(practice.check)}</p>
        {practice.selfCheck && practice.selfCheck.length > 0 ? (
          <>
            <h3>{t.selfCheck}</h3>
            <ul>
              {practice.selfCheck.map((s, i) => (
                <li key={i}>{u(s)}</li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </section>
  );
}

export function LessonBody({ lesson, level, profile, providers, diagram, summary, record = false }: LessonBodyProps) {
  const v = levelView(lesson, level);
  return (
    <>
      <p className="lede">{u(v.lede)}</p>
      {diagram}
      {summary}

      <section aria-labelledby="body-title">
        <div className="sec">
          <h2 id="body-title">{t.body}</h2>
        </div>
        {v.body.map((p, i) => (
          <p key={i}>{u(p)}</p>
        ))}
        <div className="note">
          <b>{t.note}</b>
          {u(v.misconception)}
        </div>
        <div className="stuck">
          <FeedbackButton
            className="ghost"
            entry="lesson"
            kind="confused"
            context={{ lessonId: lesson.id, level, profile }}
          >
            {t.stuck}
          </FeedbackButton>
          <span id="stuck-hint">{t.stuckHint}</span>
        </div>
      </section>

      <PracticeSection practice={v.practice} profile={profile} providers={providers} />

      <QuizSection key={`${lesson.id}:${level}`} lessonId={lesson.id} level={level} quiz={v.quiz} record={record} />
    </>
  );
}
