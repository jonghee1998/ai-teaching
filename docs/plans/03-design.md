# [plan] 진행 단계 3: 디자인 기준 문서와 데스크톱·모바일 시안

사용자가 확정한 시안 `docs/design/comp-lesson.html`(방향 계약 `docs/design/README.md`)을 Next.js 화면으로 옮기고, 그 결과로 `DESIGN.md`를 씁니다. 두 크기 스크린샷으로 사용자 검사를 받습니다. 기능(진도 저장·진단·퀴즈 채점)은 4단계입니다.

```json
{
  "goal": "디자인 기준 문서를 쓰고 홈·첫 설문·설정·레슨 화면의 데스크톱·모바일 시안을 만든다",
  "phase": "3",
  "model": "opus",
  "context": "Next.js 15 + TypeScript, DB 없음. 화면 스텝은 .claude/skills/impeccable을 따르되 실행 파일은 돌리지 않는다(Launcher unavailable 절차). Learn(읽기·학습) 화면: 읽기 쉬움·차분한 톤 우선, 게임 테마 금지, AI 티 나는 장식(보라 그라데이션·이모지 남발·유리 효과) 금지. 데스크톱(1280×800)과 모바일(390×844)을 둘 다 제대로 설계한다(docs/PROJECT_PLAN.md '화면' 절: 데스크톱은 목차·본문·용어/실습 패널, 모바일은 한 열·하단 탭·목차 시트). 글꼴: 제목 Wanted Sans(npm `wanted-sans`), 본문 Pretendard(npm `pretendard`)를 next/font/local로 자체 호스팅(외부 CDN 금지). 레이아웃·색·간격 수치는 docs/design/comp-lesson.html을 그대로 따른다. 그림은 레슨 diagram 데이터를 아이콘 도식 컴포넌트(Phosphor duotone, docs/design/comp-lesson-diagram.html)로 그린다. 손으로 그린 SVG 일러스트·이미지 생성 금지. 레슨 데이터는 content/ 아래 2단계 파일을 읽는다. 화면 테스트: scripts/screens/run.mjs가 있으면 CI screens 잡이 npm run build 후 npm run screens를 돌리고 .screens/를 아티팩트로 올린다(@playwright/test devDependency 추가 허용). .github/·scripts/orch/는 수정하지 않는다.",
  "max_retries": 3,
  "auto_merge": true,
  "try": "Actions ci 실행의 screens 아티팩트에서 desktop-*.png, mobile-*.png 확인",
  "steps": [
    {
      "id": 1,
      "title": "디자인 토큰·글꼴·공통 틀(머리·3단·하단 탭)",
      "task": "docs/design/comp-lesson.html의 색·글꼴·간격을 app/globals.css 토큰으로 옮기고, wanted-sans·pretendard를 devDependency가 아닌 dependency로 추가해 next/font/local로 연결한다. app/layout.tsx에 공통 머리(사이트 이름·장 이름·내 AI 알약)와 모바일 하단 탭, 3단 그리드 틀을 만든다. 마지막에 이 결과를 근거로 DESIGN.md를 Impeccable 형식으로 쓴다(1280·390 기준 크기 포함).",
      "done_when": ["DESIGN.md 존재, '1280'·'390'·'Wanted Sans'·'Pretendard'가 있음(node -e로 확인)", "외부 글꼴 CDN 주소(fonts.googleapis 등) 없음(node -e로 확인)", "npm test·npm run typecheck·npm run build 통과", ".orch/SUMMARY.md 기록"],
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
      "task": "app/learn/[lesson]/page.tsx(정적 생성): 도식(diagram, 데스크톱 가로·모바일 세로) → 3줄 요약 → 설명 → 내 AI에서 해보기(?ai 값에 맞는 byAi 블록, 없으면 none) → 퀴즈 3문제(정답 보기만, 채점·저장은 4단계) → 용어 칩(누르면 짧은 설명 표시). 데스크톱은 왼쪽 목차·오른쪽 용어/실습 패널, 모바일은 한 열과 하단 탭. 복붙 프롬프트 블록에 복사 버튼(navigator.clipboard, 실패 시 텍스트 선택 안내).",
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
