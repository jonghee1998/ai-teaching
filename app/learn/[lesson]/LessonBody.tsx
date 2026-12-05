import Link from 'next/link';
import type { ReactNode } from 'react';
import { CopyBlock } from '../../../components/CopyBlock';
import { FeedbackButton } from '../../../components/FeedbackButton';
import type { Lesson, Level, Practice } from '../../../lib/curriculum';
import { levelView } from '../../../lib/lesson-view';
import type { Profile, Providers } from '../../../lib/providers';
import { UI_TEXT } from '../../../lib/ui-text';
import { displayUnverified } from '../../../lib/unverified';
import { PracticeSectionView } from './PracticeSectionView';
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

function PracticeSection({ practice, profile, providers }: { practice: Practice; profile: Profile | null; providers: Providers }) {
  // 순서·표시 횟수는 PracticeSectionView(npm test가 렌더해 확인)가 정해요. 여기서는 복사 상자와 링크만 넘겨요.
  return (
    <PracticeSectionView
      practice={practice}
      profile={profile}
      providers={providers}
      copy={(text, label, kind) => <CopyBlock text={text} label={label} kind={kind} />}
      noAiLink={
        <Link className="textlink" href="/start">
          {t.noAiLink}
        </Link>
      }
    />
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
