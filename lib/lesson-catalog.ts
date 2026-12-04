// 서버 API(app/api/me/**)가 값을 검사할 때 쓰는 레슨 목록·요금제 목록(서버 전용, node:fs).
// 레슨 ID와 수준별 퀴즈 수만 뽑아 한 번 읽고 기억한다. 'use client' 파일에서 불러오지 않는다.
// 배포 묶음에 content/**가 들어가도록 next.config.ts의 outputFileTracingIncludes가 /api/me/**에 content를 포함한다.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LEVELS, type Level } from './curriculum.ts';
import type { LessonCatalog } from './learner-validate.ts';

let catalog: LessonCatalog | null = null;
let providers: unknown = null;

const contentDir = () => join(process.cwd(), 'content');

export function lessonCatalog(): LessonCatalog {
  if (catalog) return catalog;
  const dir = join(contentDir(), 'lessons');
  const map = new Map<string, Record<Level, number>>();
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const f of readdirSync(join(dir, d.name))) {
      if (!f.endsWith('.json')) continue;
      const lesson = JSON.parse(readFileSync(join(dir, d.name, f), 'utf8')) as {
        id?: unknown;
        byLevel?: Partial<Record<Level, { quiz?: unknown[] }>>;
      };
      if (typeof lesson.id !== 'string') continue;
      const counts = {} as Record<Level, number>;
      for (const level of LEVELS) {
        const quiz = lesson.byLevel?.[level]?.quiz;
        counts[level] = Array.isArray(quiz) ? quiz.length : 0;
      }
      map.set(lesson.id, counts);
    }
  }
  catalog = map;
  return catalog;
}

export function providerList(): unknown {
  if (providers) return providers;
  providers = JSON.parse(readFileSync(join(contentDir(), 'providers.json'), 'utf8'));
  return providers;
}
