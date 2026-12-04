# Run #110 Step 1 — 빈·오류·저장 준비 중·소개 화면의 '의견 보내기'를 시트 버튼으로 연결

## 변경 요약
- `components/FeedbackButton.ts`에 entry `'inline'`을 더하고, 새 `components/StatusFeedbackLine.ts`(createElement, .ts import, 훅 없음)가 카드 끝 줄을 시트 버튼(.linkbtn)으로 그려요. `StatusPanel`은 이것을 쓰고, `STATUS_LINKS.feedback('#feedback')`은 지웠어요. `/about` 연락 링크도 `FeedbackButton entry="inline" className="textlink linkbtn"`로 바꿨어요(force-static 유지).
- 오류 화면 시트 호스트: `components/StatusFeedbackHost.tsx`('use client', `content/providers.json` 정적 import — `loadProviders`도 검증 없이 읽어서 같은 방식, `<Suspense fallback={null}>` 안 `FeedbackHost`)를 `StatusShell`만 그려요. 닫기 아이콘은 `components/CloseIcon.ts`(Phosphor x regular path 상수, aria-hidden). 404·저장 준비 중(AccountShell → SiteHeader)에는 호스트를 더하지 않았어요.
- 스타일: `app/globals.css`에 `.linkbtn`(버튼 초기화 + `color: var(--spot)`)과 `.card .alt .linkbtn`(font inherit, 650, hover 밑줄 offset 3px)을 더했어요. 전역 `:focus-visible`(82행)이 버튼에도 그대로 적용되고 `.linkbtn`은 outline을 지우지 않아 따로 포커스 규칙은 두지 않았어요(캡처에서 포커스 링 확인). `DESIGN.md` 의견 시트 절에 한 줄을 더했어요(같은 커밋).
- 화면 검사: 배포되지 않는 별도 Next 프로젝트 `scripts/screens/error-fixture/`(맨 위 app/layout.tsx 없음, `(main)`·`(global)` 그룹 루트 layout, `(main)/error.tsx`·`global-error.tsx`는 루트 파일 재수출)를 만들고, `scripts/screens/run.mjs`가 두 번째(DATABASE_URL '' 최소 env)·세 번째(fixture build+start, 같은 최소 env) 서버를 spawn env로 띄워 inline 버튼을 검사해요. 끝나면 finally에서 세 서버를 모두 끄고 꺼졌는지 확인해요. 루트 `tsconfig.json` exclude에 fixture 폴더를 더했어요.
- PR #112 실패 패턴 수정: 오류 그룹(/boom·/layout-boom)만 `page.goto(..., { waitUntil: 'domcontentloaded' })`로 들어가고, 제한 시간(WAIT_MS) 안에 오류 제목과 body 표식(main / 속성 없음)이 **함께** 맞을 때까지 `waitForFunction`으로 기다린 뒤 시트를 검사해요. 실패하면 단계(탐색·오류 경계 표시·시트 조작)와 브라우저 오류(pageerror·console error·requestfailed)를 메시지에 남겨요. networkidle 대기 시간은 늘리지 않았어요.

## 완료 기준 확인
- ✅ `#feedback` 파일 순회 테스트: `tests/feedback-sheet.test.mjs` 새 테스트가 app·components·lib의 .ts·.tsx·.mjs 전부에서 `href="#feedback"`·`'#feedback'`·`"#feedback"`이 없음을 단언(남으면 파일 이름과 함께 실패). `npm test` → tests 669, pass 663, fail 0, skipped 6(기존 DB 테스트 생략).
- ✅ `tests/status-pages.test.mjs`: StatusFeedbackLine을 renderToStaticMarkup으로 렌더해 inline 버튼(aria-haspopup="dialog", class linkbtn, 글자 STATUS_TEXT.links.feedback, href="#feedback" 없음), StatusPanel의 StatusFeedbackLine 사용·'use client'/훅/서버 전용 import 없음, StatusShell·StatusFeedbackHost의 Suspense 안 FeedbackHost와 서버 전용 import 없음, not-found·SaveUnavailable에 호스트 추가 없음, x 아이콘 path = `@phosphor-icons/core` `assets/regular/x.svg`, fixture 재수출(경로가 루트 app/error·global-error를 가리키고 본문 복사 없음), fixture 맨 위 app/layout.tsx 없음·두 그룹 layout 있음을 단언. `tests/about.test.mjs`는 FeedbackButton·entry="inline"·#feedback 없음 기대로 바꿈. `npm test` 전체 통과.
- ✅ `npm run typecheck` 통과(출력 오류 없음). `npm run build` 통과 — 루트 빌드 경로 목록에 /boom·/layout-boom 등 fixture 경로 없음(루트 app/에 새 경로 없음).
- ✅ `npm run build` 후 `npm run screens`를 따로 한 번 실행(셸 환경변수 앞붙임 없음) → "모든 화면 검사 통과". 처음 실행은 이 실행 환경에 Playwright chromium이 없어 브라우저 실행 단계에서 실패했고, `npx playwright install chromium` 뒤 다시 실행해 통과했어요. fixture `next build`: 종료 코드 0, 사전 렌더링 오류 없음(/boom·/layout-boom 정적 생성). 크기별 결과(inline 버튼 하나 → 대화상자 정확히 하나(role=dialog 1, #feedback-sheet 1) → Esc 닫힘 → 같은 버튼 포커스 복귀 → 열림·닫힘 가로 넘침 없음):
  | 화면 | desktop 1280×800 | mobile 390×844 |
  |---|---|---|
  | /about (상단 진입점 하나 header / header-mobile) | ✅ | ✅ |
  | /no-such-page 404 (상단 진입점 하나) | ✅ | ✅ |
  | 두 번째 서버 /login — 제목 '지금은 저장 기능을 준비 중이에요' 먼저 확인 | ✅ | ✅ |
  | fixture /boom — 제목 + body[data-fixture-root="main"] (app/error 경계), 머리 진입점 없음 | ✅ | ✅ |
  | fixture /layout-boom — 제목 + body에 data-fixture-root 없음 (app/global-error 경계), 머리 진입점 없음 | ✅ | ✅ |
  
  기존 '진입점 정확히 하나' 검사(FEEDBACK_ENTRY_PAGES)도 두 크기에서 통과. 캡처는 기존 장수 그대로 + 404·오류 화면 크기별 1장씩(4장).
- ✅ 세 서버 종료: finally에서 `stopServerAndWait`로 모두 끄고 확인 → "next 서버 3개 모두 꺼짐 (3개 꺼짐)". 브라우저 실행 실패한 첫 실행에서도 finally 경로로 "next 서버 1개 모두 꺼짐" 확인.
- ✅ `.linkbtn` CSS와 `DESIGN.md` 한 줄은 같은 커밋에 있어요.
- ✅ 이 파일에 바꾼 파일과 결과를 적음.

## 바꾼 파일
DESIGN.md, app/about/page.tsx, app/globals.css, components/{FeedbackButton.ts, StatusPanel.tsx, StatusFeedbackLine.ts(새), StatusFeedbackHost.tsx(새), CloseIcon.ts(새)}, lib/status-text.ts, scripts/screens/{checks.mjs, run.mjs}, scripts/screens/error-fixture/**(새, 배포 안 함), tests/{about,feedback-sheet,status-pages}.test.mjs, tsconfig.json.

## 참고
- `scripts/screens/error-fixture/.next`는 .gitignore의 `.next` 규칙(앞에 / 없음)으로 무시돼요(빌드 뒤 git status에 나오지 않음).
- fixture 캡처(*-error.png)는 fixture layout이 루트의 next/font 자체 호스팅 글꼴을 불러오지 않아, 한글 시스템 글꼴이 없는 이 실행 환경에서는 한글이 비어 보여요. 검사는 DOM 글자로 하므로 결과에는 영향이 없어요. 운영 global-error도 루트 layout 글꼴 없이 그려지는 기존 구조 그대로예요.
- Docs-Impact: 구조·환경변수 변경 없음(새 환경변수를 읽는 코드 없음 — run.mjs는 기존 DATABASE_URL을 빈 값으로 넘길 뿐). 디자인 문서는 DESIGN.md에 반영.
