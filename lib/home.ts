// 홈 화면 계산. 순수 TypeScript(JSX·파일 읽기 없음).

import { isLessonV3, type Lesson } from './curriculum.ts';
import { v3ReadingMinutes } from './lesson-view.ts';
import { UI_TEXT } from './ui-text.ts';

/** '1-10' 같은 레슨 id를 [모듈, 순번] 숫자로. 형식이 틀리면 null */
function lessonKey(id: string): [number, number] | null {
  const m = /^(\d+)-(\d+)$/.exec(id);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** 레슨 id 목록에서 모듈마다 첫 레슨 id(숫자 순서로 가장 앞). 레슨이 없는 모듈은 빠져요. */
export function firstLessonByModule(ids: readonly string[]): Map<number, string> {
  const best = new Map<number, [number, string]>();
  for (const id of ids) {
    const k = lessonKey(id);
    if (!k) continue;
    const cur = best.get(k[0]);
    if (!cur || k[1] < cur[0]) best.set(k[0], [k[1], id]);
  }
  return new Map([...best].map(([mod, [, id]]) => [mod, id]));
}

/** 장 하나의 레슨 수와 읽는 시간 합(분) */
export type ModuleStats = { lessons: number; minutes: number };

/**
 * 장마다 레슨 수와 분: 그 장 형식 3 레슨의 v3ReadingMinutes(이미 올림)를 그대로 더해요.
 * 레슨이 없는 장은 빠져요.
 */
export function moduleStats(lessons: readonly Lesson[]): Map<number, ModuleStats> {
  const out = new Map<number, ModuleStats>();
  for (const l of lessons) {
    const cur = out.get(l.module) ?? { lessons: 0, minutes: 0 };
    cur.lessons += 1;
    if (isLessonV3(l)) cur.minutes += v3ReadingMinutes(l);
    out.set(l.module, cur);
  }
  return out;
}

/** 장 메타 한 줄 '레슨 N개 · 약 M분' */
export function chapterMeta(lessonCount: number, minutes: number): string {
  return UI_TEXT.home.moduleMeta(lessonCount, minutes);
}
