# [plan] 진행 단계 3: 디자인 기준 문서와 데스크톱·모바일 시안

Impeccable 형식으로 `PRODUCT.md`·`DESIGN.md`를 쓰고, 정적 시안 화면(데이터는 2단계 레슨 파일)을 만들어 두 크기 스크린샷으로 사용자 검사를 받습니다. 기능(진도 저장·진단·퀴즈 채점)은 4단계입니다.

```json
{
  "goal": "디자인 기준 문서를 쓰고 홈·첫 설문·설정·레슨 화면의 데스크톱·모바일 시안을 만든다",
  "phase": "3",
  "model": "opus",
  "context": "Next.js 15 + TypeScript, DB 없음. 화면 스텝은 .claude/skills/impeccable을 따르되 실행 파일은 돌리지 않는다(Launcher unavailable 절차). Learn(읽기·학습) 화면: 읽기 쉬움·차분한 톤 우선, 게임 테마 금지, AI 티 나는 장식(보라 그라데이션·이모지 남발·유리 효과) 금지. 데스크톱(1280×800)과 모바일(390×844)을 둘 다 제대로 설계한다(docs/PROJECT_PLAN.md '화면' 절: 데스크톱은 목차·본문·용어/실습 패널, 모바일은 한 열·하단 탭·목차 시트). 폰트는 Pretendard(자체 호스팅 또는 next/font, 외부 CDN 의존 없이 빌드 가능해야 함 — 어려우면 시스템 폰트로 두고 SUMMARY에 적음). 레슨 데이터는 content/ 아래 2단계 파일을 읽는다. 화면 테스트: scripts/screens/run.mjs가 있으면 CI screens 잡이 npm run build 후 npm run screens를 돌리고 .screens/를 아티팩트로 올린다(@playwright/test devDependency 추가 허용). .github/·scripts/orch/는 수정하지 않는다.",
  "max_retries": 3,
  "auto_merge": true,
  "try": "Actions ci 실행의 screens 아티팩트에서 desktop-*.png, mobile-*.png 확인",
  "steps": [
    {
      "id": 1,
      "title": "PRODUCT.md·DESIGN.md 작성",
      "task": "Impeccable 형식으로 저장소 루트에 PRODUCT.md(대상 독자·목적·톤·하지 말 것)와 DESIGN.md(색·글꼴·간격·반응형 기준점·컴포넌트: 레슨 카드, 복붙 프롬프트 블록, 용어 칩, AI 선택 버튼, 퀴즈)를 쓴다. 기준점은 데스크톱 1024px 이상 3단, 그 아래 한 열. CLAUDE.md 디자인 절 3번('아직 없습니다')을 '있습니다, 기준 문서'로 고친다. 앱 코드는 바꾸지 않는다.",
      "done_when": ["PRODUCT.md·DESIGN.md 존재, DESIGN.md에 '1280'·'390' 두 기준 크기가 있음(node -e로 확인)", "npm test·npm run typecheck·npm run build 통과", ".orch/SUMMARY.md 기록"],
      "stop_if": ["고치려면 .github/ 또는 scripts/orch/ 수정이 필요함"]
    },
    {
      "id": 2,
      "title": "홈·AI 선택·모듈 목록 시안",
      "task": "app/page.tsx를 홈으로: 한 줄 소개, 10개 모듈 목록(content/curriculum.json). app/start/page.tsx 첫 설문 시안: ① 쓰는 AI 여러 개 선택(ChatGPT·Claude·Gemini·안 써봄, 안 써봄은 단독) ② 고른 AI마다 요금제 선택(content/providers.json). 결과는 지금은 URL 쿼리(?ai=chatgpt:free,claude:pro 형식)로만 넘김 — 브라우저 저장·설정 화면 수정은 4단계. 레슨 실습 영역은 이 구성에 맞춰 '내 요금제로 가능/유료 필요 + 무료 대안' 표시. app/globals.css에 DESIGN.md 토큰. 데스크톱·모바일 둘 다 DESIGN.md 레이아웃대로.",
      "done_when": ["npm run build 통과, 홈에 모듈 10개, 설문에 AI 선택 4개가 렌더(빌드 산출 HTML 또는 테스트로 확인)", "npm test·npm run typecheck 통과", ".orch/SUMMARY.md 기록"],
      "stop_if": ["고치려면 .github/ 또는 scripts/orch/ 수정이 필요함"]
    },
    {
      "id": 3,
      "title": "레슨 화면 시안",
      "task": "app/learn/[lesson]/page.tsx(정적 생성): 3줄 요약 → 비유 → 내 AI에서 해보기(?ai 값에 맞는 byAi 블록, 없으면 none) → 퀴즈 3문제(정답 보기만, 채점·저장은 4단계) → 용어 칩(누르면 짧은 설명 표시). 데스크톱은 왼쪽 목차·오른쪽 용어/실습 패널, 모바일은 한 열과 하단 탭. 복붙 프롬프트 블록에 복사 버튼(navigator.clipboard, 실패 시 텍스트 선택 안내).",
      "done_when": ["npm run build 통과, 2단계 레슨 전부가 정적 페이지로 생성됨", "npm test·npm run typecheck 통과", ".orch/SUMMARY.md 기록"],
      "stop_if": ["고치려면 .github/ 또는 scripts/orch/ 수정이 필요함"]
    },
    {
      "id": 4,
      "title": "두 크기 화면 테스트(스크린샷)",
      "task": "scripts/screens/run.mjs: 빌드된 앱을 띄워 홈(?ai=chatgpt), 레슨 1-3(?ai=chatgpt), 레슨 3-1(?ai=none)을 1280×800·390×844로 찍어 SCREENS_DIR(기본 .screens)에 desktop-*.png·mobile-*.png로 저장하고, 가로 스크롤(문서 폭 > 창 폭)이 생기면 실패. package.json에 screens 스크립트와 @playwright/test devDependency.",
      "done_when": ["npm run screens가 로컬에서 6장 이상 저장하고 가로 스크롤 검사 통과(또는 브라우저 설치 불가 시 SUMMARY에 적고 CI screens 잡에서 확인)", "npm test·npm run typecheck·npm run build 통과", ".orch/SUMMARY.md 기록"],
      "stop_if": ["고치려면 .github/ 또는 scripts/orch/ 수정이 필요함"]
    }
  ]
}
```
