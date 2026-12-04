// 홈 화면 계산. 순수 TypeScript(JSX·파일 읽기 없음).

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

/** 커리큘럼 요약의 마크다운 굵게 표시(**)를 화면용으로 빼요. */
export function plainText(s: string): string {
  return s.replace(/\*\*/g, '');
}
