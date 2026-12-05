// 레슨 형식 3(format 3) 본문의 그림(훅 없음). JSX 없이 createElement로 써서 npm test(node)가 바로 렌더해 순서를 확인해요.
// 확정 구성: docs/content/LESSON_V3_EXEMPLAR.md · 작성 기준: docs/CONTENT_GUIDE.md · 파일 모양: docs/LESSON_FORMAT.md
//
// 그리는 순서(제목 h1은 page가 그려요)
//   이 레슨에서 알게 되는 것(목록) → 왜 중요한가요 → 소제목 본문(도식은 그 소제목 안) → 자주 하는 실수 → 해 보기(있을 때만) → 체크
// 소제목 본문은 블록 목록이에요(문자열 = 문단): p 문단 · list 점 목록(굵은 머리말 + 설명 가능) · steps 번호 단계 ·
//   table 표(머리행 + 2~4열, 좁은 화면은 줄마다 카드) · callout 강조 한 줄(기억할 것·주의) · diagram 도식 자리.
//   도식 자리 블록이 없으면 도식은 블록들 아래에 그려요.
// 형식 3에는 3줄 요약·알아두기·예시 자료 칸이 없어요.
// 수준별 차이는 소제목의 levels(그 수준에서만 보임)와 왕초보용 용어 풀이 한 줄(v3Sections)뿐이에요.
//
// 클라이언트·서버 부품은 자리(slot)로 받아요:
// - diagrams: 소제목 원래 자리(index) → 도식(서버에서 그린 Diagram)
// - stuck: '이해 안 돼요' 버튼 줄(FeedbackButton)
// - practice: '해 보기'(PracticeSection — 고른 AI 하나·탭·'지금 ○○ 기준이에요' 한 줄). 레슨에 practice가 없으면 넘기지 않아요.
// - quiz: '체크'(QuizSection)

import { createElement as h, type ReactNode } from 'react';
import type { LessonV3, Level, SectionBlock } from '../../../lib/curriculum.ts';
import { v3Sections } from '../../../lib/lesson-view.ts';
import { UI_TEXT } from '../../../lib/ui-text.ts';
import { displayUnverified } from '../../../lib/unverified.ts';

const T = UI_TEXT.lessonV3;
/** 그릴 때만 TODO 표시를 지워요(원본은 그대로). */
const u = (s: string) => displayUnverified(s).text;

export type LessonV3ViewProps = {
  lesson: LessonV3;
  level: Level;
  /** 소제목 원래 자리(index) → 도식 */
  diagrams?: Readonly<Record<number, ReactNode>>;
  stuck?: ReactNode;
  practice?: ReactNode;
  quiz?: ReactNode;
};

function head(id: string, text: string): ReactNode {
  return h('div', { className: 'sec' }, h('h2', { id }, text));
}

const paras = (list: string[]) => list.map((p, i) => h('p', { key: i }, u(p)));

/** 소제목 본문 블록 하나. diagram 자리는 서버가 그린 도식(없으면 아무것도 안 그려요). */
function block(b: SectionBlock, key: number, diagram: ReactNode): ReactNode {
  if (typeof b === 'string') return h('p', { key }, u(b));
  switch (b.type) {
    case 'p':
      return h('p', { key }, u(b.text));
    case 'list':
      return h(
        'ul',
        { key, className: 'v3-list' },
        ...b.items.map((it, i) => h('li', { key: i }, ...(typeof it === 'string' ? [u(it)] : [h('b', null, u(it.head)), ' ', u(it.text)]))),
      );
    case 'steps':
      return h('ol', { key, className: 'v3-steps' }, ...b.items.map((it, i) => h('li', { key: i }, u(it))));
    case 'table': {
      // 첫 칸은 줄 머리(th scope=row). 좁은 화면에서는 줄마다 카드로 접히고, 나머지 칸은 data-label(머리행 이름)을 앞에 보여요.
      const head = b.head.map(u);
      return h(
        'div',
        { key, className: 'v3-table' },
        h(
          'table',
          null,
          h('thead', null, h('tr', null, ...head.map((c, i) => h('th', { key: i, scope: 'col' }, c)))),
          h(
            'tbody',
            null,
            ...b.rows.map((r, i) =>
              h(
                'tr',
                { key: i },
                ...r.map((c, j) => (j === 0 ? h('th', { key: j, scope: 'row' }, u(c)) : h('td', { key: j, 'data-label': head[j] }, u(c)))),
              ),
            ),
          ),
        ),
      );
    }
    case 'callout':
      return h('p', { key, className: `v3-callout v3-callout-${b.tone}` }, h('b', null, T.callout[b.tone]), ' ', u(b.text));
    case 'diagram':
      return diagram ?? null;
    default:
      return null;
  }
}

export function LessonV3View({ lesson, level, diagrams, stuck, practice, quiz }: LessonV3ViewProps): ReactNode {
  const sections = v3Sections(lesson, level);
  return h(
    'div',
    { className: 'lv3' },
    h(
      'section',
      { className: 'v3-learn', 'aria-labelledby': 'learn-title' },
      h('h2', { id: 'learn-title' }, T.learn),
      h('ul', null, ...lesson.learn.map((s, i) => h('li', { key: i }, u(s)))),
    ),
    h('section', { className: 'v3-why', 'aria-labelledby': 'why-title' }, head('why-title', T.why), ...paras(lesson.why)),
    ...sections.map(({ index, section }) =>
      h(
        'section',
        { key: `s${index}`, className: 'v3-sec', 'aria-labelledby': `sec-${index}-title` },
        head(`sec-${index}-title`, u(section.title)),
        ...section.paragraphs.map((b, i) => block(b, i, diagrams?.[index])),
        section.paragraphs.some((b) => typeof b !== 'string' && b.type === 'diagram') ? null : (diagrams?.[index] ?? null),
        section.terms && section.terms.length > 0
          ? h(
              'ul',
              { className: 'v3-terms', 'aria-label': T.termLabel },
              ...section.terms.map((t, i) => h('li', { key: i }, h('b', null, u(t.word)), ' ', u(t.plain))),
            )
          : null,
      ),
    ),
    h(
      'section',
      { className: 'v3-mistakes', 'aria-labelledby': 'mistakes-title' },
      head('mistakes-title', T.mistakes),
      h(
        'ul',
        null,
        ...lesson.mistakes.map((m, i) => h('li', { key: i }, h('b', null, u(m.title)), ' ', u(m.body))),
      ),
      stuck ?? null,
    ),
    practice ?? null,
    quiz ?? null,
  );
}
