# [plan] 연결 판정: 사이트 이름 상수 하나를 분리하고 테스트 추가

새 프로젝트 연결 판정(허브 `docs/NEW_PROJECT.md` 1장 '연결 판정' 2번)을 위한 아주 작은 계획입니다. 계획 감사 → 시작 → Claude 구현 → Codex(또는 Opus) 검수 → CI → 최종 반영까지 한 바퀴 도는 것이 목적입니다.

```json
{
  "goal": "연결 판정: 사이트 이름을 lib/site.ts 상수로 분리하고 테스트를 추가한다",
  "phase": "1",
  "context": "Next.js 15 + TypeScript, DB 없음. 지금 app/page.tsx 안에 지역 상수 SITE_NAME('AI 전문가 교육자료')이 있고, app/layout.tsx metadata.title에도 같은 문자열이 하드코딩돼 있다. 테스트는 node --experimental-strip-types --test tests/*.test.mjs 로 돌며 .ts 파일을 직접 import할 수 있다. .github/·scripts/orch/는 수정하지 않는다. 화면 모양·문구는 바꾸지 않는다.",
  "max_retries": 2,
  "auto_merge": true,
  "try": "npm test 로 tests/site.test.mjs 통과 확인",
  "steps": [
    {
      "id": 1,
      "title": "lib/site.ts에 SITE_NAME 상수를 두고 page·layout이 함께 쓰게 함",
      "task": "lib/site.ts를 새로 만들어 `export const SITE_NAME = 'AI 전문가 교육자료';`를 둔다. app/page.tsx의 지역 상수를 지우고 이 상수를 import해 쓴다. app/layout.tsx의 metadata.title도 이 상수를 쓴다. tests/site.test.mjs를 추가해 lib/site.ts를 import하고 SITE_NAME이 비어 있지 않은 문자열이며 'AI 전문가 교육자료'와 같음을 단언한다. 테스트를 먼저 쓰고 실패를 확인한 뒤 구현한다.",
      "done_when": [
        "npm test 통과, tests/site.test.mjs가 실행되어 통과",
        "npm run typecheck 통과",
        "npm run build 통과",
        "git status --short 기준 변경·새 파일이 lib/site.ts, app/page.tsx, app/layout.tsx, tests/site.test.mjs, .orch/ 아래 결과 파일뿐",
        ".orch/SUMMARY.md '완료 기준 확인'에 typecheck·test·build·diff 검토 결과가 있음"
      ],
      "stop_if": [
        "고치려면 .github/ 또는 scripts/orch/ 수정이 필요함"
      ]
    }
  ]
}
```
