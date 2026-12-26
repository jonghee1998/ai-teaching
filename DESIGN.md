---
name: AI 전문가 교육자료
description: 완전 초보가 내 AI로 실습하며 읽는 차분한 학습 페이지
colors:
  ink: "#17202c"
  text: "#2a313c"
  sub: "#5f6b7f"
  faint: "#98a1b0"
  spot: "#2f5fd0"
  spot-soft: "#eaf0fc"
  select: "#d5e1fb"
  ground: "#f3f4f6"
  sheet: "#ffffff"
  rule: "#e6e8ec"
  note: "#fbf6e8"
  note-ink: "#7a5c12"
  ok: "#126b54"
  ok-soft: "#e6f5f0"
  ai-dot: "#10a37f"
  diagram-soft: "#f6efe1"
  diagram-soft-ink: "#8a6a2b"
  diagram-line: "#9fb2dc"
  diagram-dash: "#a9bdea"
typography:
  display:
    fontFamily: "Wanted Sans, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  display-mobile:
    fontFamily: "Wanted Sans, system-ui, sans-serif"
    fontSize: "31px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Wanted Sans, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 750
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  brand:
    fontFamily: "Wanted Sans, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  lede:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.75
  body:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.85
  side:
    fontFamily: "Pretendard, system-ui, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Wanted Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
rounded:
  btn: "6px"
  box: "8px"
  sheet: "10px"
  pill: "999px"
  tile: "14px"
spacing:
  frame-pad: "32px"
  col-toc: "260px"
  col-rail: "300px"
  frame-max: "1320px"
  sheet-pad-desktop: "56px 64px 64px"
  sheet-pad-mobile: "26px 20px"
  mast-h-desktop: "64px"
  mast-h-mobile: "56px"
  tabs-h: "56px"
components:
  sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.sheet}"
    padding: "56px 64px 64px"
  summary-box:
    backgroundColor: "{colors.spot-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "22px 26px"
  note-box:
    backgroundColor: "{colors.note}"
    textColor: "{colors.note-ink}"
    rounded: "{rounded.box}"
    padding: "18px 22px"
  ai-pill:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "5px 10px 5px 8px"
  text-button:
    textColor: "{colors.spot}"
  bottom-tabs:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.sub}"
    height: "56px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.box}"
    padding: "14px 22px"
  survey-block:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.sheet}"
    padding: "28px 32px"
  choice:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.box}"
    padding: "14px 18px"
  choice-selected:
    backgroundColor: "{colors.spot-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
  segment-pill-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  diagram-box:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.sheet}"
    padding: "22px 22px 16px 0"
  diagram-tile:
    backgroundColor: "{colors.spot-soft}"
    textColor: "{colors.spot}"
    rounded: "{rounded.tile}"
    size: "54px"
  diagram-tile-analogy:
    backgroundColor: "{colors.diagram-soft}"
    textColor: "{colors.diagram-soft-ink}"
    rounded: "{rounded.tile}"
    size: "54px"
  practice-tag-free:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  practice-tag:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.sub}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
  copy-box:
    backgroundColor: "#fbfcfd"
    textColor: "{colors.ink}"
    rounded: "{rounded.box}"
    padding: "18px 20px"
  copy-button:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.spot}"
    rounded: "{rounded.btn}"
    padding: "6px 12px"
  no-ai-box:
    backgroundColor: "{colors.spot-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "18px 22px"
  quiz-choice:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "14px 18px"
  quiz-answer:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.text}"
    rounded: "{rounded.box}"
    padding: "16px 20px"
  next-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.box}"
    padding: "12px 20px"
  progress-dot:
    backgroundColor: "{colors.rule}"
    rounded: "2px"
    size: "22px x 4px"
---

# Design System: AI 전문가 교육자료

## Overview

**Creative North Star: "잘 정돈된 설명서 한 장"**

옅은 회색 바탕 위에 흰 종이 한 장을 펼쳐 둔 학습 페이지예요. 본문은 종이 위에, 목차와 용어는 종이 양옆 바탕에 얇게 깔려 읽기를 방해하지 않아요. 독자는 완전 초보이고, PC에서는 내 AI 창을 옆에 띄워 실습하며, 폰에서는 복습·퀴즈·용어를 봐요. 그래서 데스크톱(1280×800)과 모바일(390×844)을 둘 다 1급으로 설계해요.

장식보다 읽기가 먼저예요. 색은 먹색 글자와 코발트 하나로 끝내고, 강조는 굵기·크기·옅은 면으로 해요. 근거 시안은 `docs/design/comp-lesson.html`(방향 계약은 `docs/design/README.md`)이고, 이 문서는 그 시안을 `app/globals.css`·`components/`로 옮긴 결과에서 썼어요. 코드와 다르면 코드가 기준이에요.

**Key Characteristics:**
- 바탕(#f3f4f6) 위 흰 종이 한 장, 아주 약한 그림자
- 먹색(#17202c) + 코발트(#2f5fd0) 한 색, 메모만 미색·황토
- 제목 Wanted Sans 800, 본문 Pretendard 17px/1.85, `word-break: keep-all`
- 데스크톱 3단(목차 260 · 본문 · 패널 300), 모바일 한 열 + 하단 탭
- 그림은 Phosphor duotone 아이콘 도식만

## Colors

코발트 하나만 쓰는 절제된 팔레트예요. 회색은 모두 먹색 쪽으로 살짝 푸른 기운을 띠어요.

- **ink #17202c** 제목·강조 글자·현재 위치.
- **text #2a313c** 본문 글자.
- **sub #5f6b7f** 보조 글자(장 이름, 패널 설명, 메타 정보, 목차 라벨·번호, 하단 탭, 입력 도움말, 보기 글자 A·B·C)와 선택지 앞 동그라미 테두리(고르기 전). 시안의 #667085를 접근성 점검(docs/QUALITY.md)으로 조금 진하게 했어요 — 연파랑 면(spot-soft) 위에서도 4.5:1을 넘겨요.
- **faint #98a1b0** AI 미선택 점·누를 수 없는 버튼 글자 같은 꾸밈에만 써요. 글자에는 쓰지 않아요(흰 바탕 2.6:1로 대비 부족 — 라벨·비활성 탭·지난 목차도 sub로 옮겼어요).
- **spot #2f5fd0** 코발트. 링크형 버튼('바꾸기'), 목차 번호 강조, 요약 제목, 포커스 링.
- **spot-soft #eaf0fc** 3줄 요약 면, 도식의 실제 개념 쪽 타일.
- **select #d5e1fb** 글자 선택 배경.
- **ground #f3f4f6** 데스크톱 바탕(모바일은 종이 흰색이 바탕).
- **sheet #fff** 본문 종이.
- **rule #e6e8ec** 얇은 선(알약 테두리, 모바일 머리 아래 선, 하단 탭 위 선).
- **note #fbf6e8 / note-ink #7a5c12** '알아두기' 메모 면과 제목. 본문 글자는 #4a3d1e.
- **ok #126b54 / ok-soft #e6f5f0** 실습 태그 '무료로 가능'.
- **ai-dot #10a37f** 데스크톱 위쪽 바 '내 AI' 알약의 점(AI를 안 골랐으면 faint).
- **diagram-soft #f6efe1 / diagram-soft-ink #8a6a2b** 도식의 비유 쪽(첫 행) 타일 면과 아이콘.
- **diagram-line #9fb2dc** 도식 화살표. **diagram-dash #a9bdea** 도식 강조 칸의 점선 테두리.

## Typography

- 글꼴은 npm 패키지 `wanted-sans`(Wanted Sans Variable)와 `pretendard`(Pretendard Variable)를 `next/font/local`로 자체 호스팅해요. 외부 글꼴 CDN은 쓰지 않아요. CSS 변수 `--font-wanted`·`--font-pretendard`를 `--hf`(제목)·`--bf`(본문)가 받아요.
- **제목(Wanted Sans)**: 레슨 제목 44px/1.2 800 -0.035em(390에서는 31px), 절 제목 24px/1.35 750(390에서는 21px), 사이트 이름 19px 800(390에서는 17px), 라벨 12px 700.
- **본문(Pretendard)**: 17px/1.85, 핵심 한 문장(lede) 19px/1.75(390에서는 17.5px), 측면 목차·패널 14.5px, 머리 보조 13.5px.
- 한국어 줄바꿈은 `word-break: keep-all`, 큰 제목은 `text-wrap: balance`. lede 폭은 36em까지.
- 숫자(목차 번호)는 `tabular-nums`.
- **레슨 형식 3 본문**(`.lv3`): 17px/1.7(1023px 이하 16px), 문단·목록 폭 38em까지, 문단 사이 16px, 칸 사이 52px + 소제목 위 8px. 아래 Components '레슨 형식 3' 절.

## Layout

**데스크톱(1024px 이상, 기준 1280×800)**
- 최대 폭 1320px, 좌우 여백 32px.
- 상단 머리 64px, sticky. 반투명 바탕(rgba(243,244,246,.92)) + 흐림 8px — 스크롤할 때 본문이 비치지 않게 하는 기능용이에요.
- 머리 격자: 사이트 이름(260 칸) · 장 이름(가운데) · 오른쪽 묶음('용어'·'내 진도' 글자 링크(sub 색 600, 지금 화면은 ink, 16px 간격 — 데스크톱은 하단 탭이 숨겨져 여기가 진입점, 모바일은 숨김), 구분선, '의견 보내기', 구분선, '로그인' 또는 'OO 님', 관리자는 그 앞 '관리'). 데스크톱(1024px 이상)은 '용어'·'내 진도' 다음, 구분선 뒤에 '내 AI' 라벨(sub) · 알약(sheet 면, rule 테두리, 999px, 점 8px + 이름 최대 220px 말줄임 + ▾, hover 코발트 테두리) · '바꾸기'(코발트 글자) · 구분선이 있어요(run #121 이전 모양 그대로 되살림). 누르면 '내 AI' 시트가 열려요. 1023px 이하에서는 알약·'바꾸기'를 숨겨요 — 레슨 실습 칸 위 한 줄과 /me '내 AI 구성' 칸에서 시트를 열어요(두 크기 모두 보여요).
- 본문 격자: 목차 260px · 본문 `minmax(0,1fr)` · 패널 300px. 목차·패널은 `top: 88px` sticky, 안쪽 여백 28px.
- 종이 안쪽 여백 56 / 64 / 64px. 1280 화면에서 본문 종이 폭은 약 656px로, 본문 한 줄이 한국어 기준 읽기 좋은 길이에 들어와요.

**모바일(1023px 이하, 기준 390×844)**
- 한 열. 목차·패널은 숨기고 바탕은 흰색. 레슨 목차는 본문 맨 위 접는 목록(목차 시트, `<details>`)으로, 용어 패널은 본문 끝 '이 레슨의 용어' 절로 옮겨요.
- 머리 56px, 흰 반투명 + 아래 얇은 선, 좌우 18px. 사이트 이름(17px, 420px 이하 16px — 이름을 줄여 쓰지 않음)이 보여요('내 AI' 알약·'바꾸기'는 CSS로 숨겨요). 로그인 전은 '로그인' 글자, 로그인하면 이름 대신 사람 아이콘(user-circle duotone, 먹색, 접근 이름 '내 정보 (이름)', → /me), 관리자는 그 앞에 코발트 방패 아이콘(shield-check duotone, 접근 이름 '관리'), 하단 탭 없는 화면은 의견 아이콘(chat-circle-text). 아이콘 버튼은 테두리 없이 누르는 영역 44×44로 서로 붙여 두고(안 여백이 간격), 마지막 사람 아이콘은 안 여백만큼 오른쪽 여백에 겹쳐요. 아이콘이 없을 때 묶음 간격은 8px.
- 종이 여백 26 / 20px, 아래는 하단 탭 높이 + 안전 영역(`--safe-b`) + 38px. 내 정보·약관 같은 `.page`·`.acct-page`도 아래는 하단 탭 높이 + 안전 영역 + 28px.
- 하단 탭 줄 56px(`--tabs-h`) 고정. 같은 모양 4칸(배우기·용어·내 진도·의견 보내기, `repeat(4, 1fr)`), 세로 구분선 없음. 칸마다 Phosphor 아이콘 22px(배우기 book-open, 용어 text-aa, 내 진도 chart-line-up, 의견 보내기 chat-circle-text)을 위에, 11.5px 600 글자를 아래에 4px 간격으로 두고, 이 묶음을 56px 칸 안에서 세로 가운데에 둬요. 지금 탭은 아이콘 fill + 먹색(ink) 글자, 나머지는 regular + sub 색. 칸 전체가 누르는 영역(44px 이상)이에요. 아이폰 홈 표시줄·Safari 떠 있는 막대 자리(`--safe-b` = `env(safe-area-inset-bottom)`)는 탭 줄 아래 `padding-bottom`으로만 더하고, 배경은 탭과 같은 흰색에 위쪽 rule 선 1px 하나라 빈 띠도 탭의 일부처럼 보여요. 이 값이 실제로 잡히도록 viewport에 `viewport-fit=cover`를 둬요(`app/layout.tsx`).
- '의견 보내기' 모바일 진입점은 한 화면에 하나: 하단 탭이 있는 화면(PageFrame: 홈·레슨·용어·내 진도)은 하단 탭 네 번째 칸(다른 탭과 같은 모양, 버튼이라 aria-current 없음), 하단 탭이 없는 화면(계정·내 정보·약관·시작)은 상단 바 44×44 아이콘 버튼(테두리 없음, 코발트 chat-circle-text duotone 22px, 접근 이름 '의견 보내기'). 이때 상단 바 오른쪽 묶음은 간격 0으로 붙이고 칸 폭에 맞춰요('로그인'은 줄이지 않음).

**간격 리듬**: 무리 안은 좁게, 덩어리 사이는 넓게. 요약 아래 44px, 절 사이 46px, 절 제목 아래 14px.

## Elevation & Depth

평평한 면 위에 종이 한 장만 떠 있어요. 그림자는 종이에만 쓰고, 오프셋+블러로 아주 약하게: `0 1px 2px rgba(23,32,44,.05), 0 8px 28px rgba(23,32,44,.06)`. 모바일에서는 종이 그림자와 둥근 모서리를 없애고 화면 전체가 종이가 돼요. 다른 상자(요약·메모)는 그림자 없이 옅은 면 색으로만 구분해요.

## Shapes

- 종이 10px, 상자(요약·메모·프롬프트·퀴즈 선택지) 8px, 작은 버튼 6px, 알약·태그 999px, 도식 아이콘 타일 14px.
- 테두리는 1px rule 색 하나. 두꺼운 선이나 한쪽 테두리 강조는 쓰지 않아요.
- 아이콘은 Phosphor(`@phosphor-icons/core`) 한 벌만. 화면 조작 아이콘은 regular, 설명 도식은 duotone(타일 54px, 모서리 14px). `components/Icon.tsx`가 빌드 때 SVG를 읽어 인라인으로 그려요.

## Components

- **SiteHeader** (`components/SiteHeader.tsx`): 사이트 이름(`lib/site.ts` SITE_NAME, 처음 화면 링크), `chapter` 속성으로 받는 장 이름(없으면 비움), '의견 보내기' 글자 버튼(1024px 이상에서만 보임, 누르면 의견 보내기 시트), 계정·관리 링크, 데스크톱 전용 '내 AI' 알약·'바꾸기'(`components/AiPill.ts` 모양, `components/MyAiControl.tsx`가 Suspense 안에서 글자를 정함 — 주소의 ?level·?ai > 저장값 > 기본값, 정적 HTML은 미선택 알약). '내 AI' 시트는 `components/AiSheetHost.tsx`(클라이언트, Suspense, 보이는 버튼 없음)가 하나만 그리고, 알약·'바꾸기'와 진입점 버튼 `components/AiSheetButton.ts`(레슨 실습 칸 위·/me)가 같은 저장소(`lib/ai-sheet.ts`)로 열어요.
- **'내 AI' 시트** (`components/AiSheet.tsx`, 시안 comp-account-sheet-d.png `.scrim`·`.side`): 먹색 28% 막(누르면 닫힘) 위 흰 패널. 데스크톱은 오른쪽 440px 세로 패널(28/30px, 왼쪽 그림자), 390은 아래에서 올라오는 패널(폭 전체, 최대 86dvh — dvh를 모르면 86vh, 위 모서리 16px). 여는 움직임은 0.2초 미끄러짐(움직임 줄이기 설정이면 없음). 제목 Wanted Sans 750 22px + sub 안내, 오른쪽 위 36px 닫기(x 아이콘, rule 테두리). 공유 링크 쿼리로 보고 있으면 spot-soft 안내 한 줄. AI마다 줄(이름 Wanted Sans 700 16px · 오른쪽 sub '빼기' · 아래 요금제 알약 .seg, 줄 사이 rule 선), 코발트 점선 '+ AI 추가하기'(누르면 더할 AI 알약 목록). 그 아래 rule 선 뒤 '내 수준' 알약 4개와 고른 수준 설명(sub). 맨 아래 '저장'(먹색)·'취소'(흰 테두리) 반반 — 이 버튼 줄(.aisheet-foot)은 시트 안 맨 아래에 붙어 있어(sticky, 흰 바탕) 스크롤해도 보이고, 390에서는 위 rule 선과 아래 16px + 안전 영역(`--safe-b`) 여백이 있어 Safari 막대에 가리지 않아요(의견 시트도 같아요). 오류 문구는 #a3332b. 열면 제목으로 포커스, Tab은 시트 안에서만 돌고 Esc로 닫히며 닫으면 연 버튼으로 포커스가 돌아가요(저장해서 그 버튼이 사라졌으면 남은 진입점으로). 패널은 body에 그려요(.mast의 backdrop-filter 안에 두면 fixed 기준이 바뀌어서). 설정을 못 읽으면 편집 칸 대신 실패 문구(alert)와 '다시 불러오기' 버튼(btn outline)을 보이고 저장 버튼은 꺼져 있어요.
- **의견 보내기 시트** (`components/FeedbackSheet.tsx`·`FeedbackSheetView.ts`, 진입점 `components/FeedbackButton.ts`, 시트는 상단 바의 `FeedbackHost`가 하나만 그림): '내 AI' 시트와 같은 틀(막·자리·닫기·움직임·포커스 규칙). 제목 '의견 보내기' + sub 안내, '어떤 의견인가요?' 종류 알약 5개(.seg, 고르면 먹색), '내용' 글 칸(rule보다 진한 #d5dae2 테두리, 8px 모서리, 포커스는 코발트 2px 윤곽), 아래 sub 13px 안내와 오른쪽 '남은 글자 n/1000'. 그 아래 ground 바탕 상자 '함께 보내는 정보'(화면·레슨·수준·내 AI 줄, 이름 sub 60px 칸). 맨 아래 '보내기'(먹색, 보내는 중 비활성·실패 뒤 '다시 보내기')·'취소'(흰 테두리). 오류 문구는 #a3332b, 보낸 뒤에는 제목 '고마워요!'와 안내, '닫기' 하나.
- 본문 글자 버튼(.linkbtn): 빈·오류·저장 준비 중·소개 화면, 주변 링크와 같은 코발트 글자·hover 밑줄·전역 포커스 링. 누르면 같은 의견 시트가 열리고(진입점 entry inline), 오류 화면은 SiteHeader 대신 StatusShell의 StatusFeedbackHost가 시트를 그려요.
- 레슨 '이해 안 돼요'(.ghost): 흰 바탕·rule 테두리 버튼, hover는 코발트 테두리. 누르면 의견 시트를 종류 '이해 안 돼요'로 미리 고른 채 열어요.
- **PageFrame** (`components/PageFrame.tsx`): 머리 + 3단 틀 + 하단 탭을 묶어요. `toc`·`rail` 칸이 비어도 열 폭을 지켜 종이 위치가 흔들리지 않아요. '본문으로 바로 가요' 건너뛰기 링크(`.skip`)를 맨 앞에 둬요. 이 링크는 키보드 포커스(`:focus-visible`)일 때만 위쪽 바 가운데에 겹치는 작은 칩(13px)으로 보이고, 터치·마우스·페이지 로드·시트 닫기 뒤 포커스(`:focus`만)로는 보이지 않아요(사이트 이름을 덮지 않아요). 시트를 닫으면 포커스는 연 버튼으로 돌아가고 `.skip`으로는 가지 않아요(`lib/focus-return.ts`).
- **BottomTabs** (`components/BottomTabs.tsx`): 모바일 전용. 아이콘+글자 4칸(`TAB_ICONS`), 마지막 칸은 의견 시트를 여는 `FeedbackButton`(.tab). 현재 탭은 `aria-current`로 아이콘 fill + 먹색, 나머지는 regular + sub. 세 화면 탭은 모두 링크(배우기 `/`, 용어 `/glossary`, 내 진도 `/progress`)이고, 지금 탭은 `PageFrame`의 `tab`(홈·레슨 learn, 용어 glossary, 내 진도 progress)으로 받아요.
- **용어 화면** (`app/glossary`, `components/GlossaryView.ts`): PageFrame 틀. 맨 위에 장 거르기(select, 9rem)와 검색 칸(type=search)을 한 줄 2칸(`.gl-filter`, 입력 높이 48px·16px 글자 — iOS 확대 방지), 그 아래 '용어 N개'(sub 13.5px), 가나다순 목록(`dl.gl-list`). 항목은 위 rule 선으로 나누고 용어 17px 700 먹색 + 장 번호 sub, 설명 15.5px text, 비유 14.5px sub, '처음 나오는 곳' + 레슨 링크(코발트). 장식·아이콘 없음.
- **내 진도 화면** (`app/progress`): PageFrame 틀. 제목·소개 아래 비로그인이면 sub 한 줄 + '로그인' 글자 링크(`.pg-login`), 홈과 같은 '시작하기/이어서 하기'(`.start`)와 장 목록(`.modules` — 홈과 같은 장 소개: 제목 → promise → 메타 줄 → 진도 막대 `.mcount`).
- **3줄 요약(.sum)**: spot-soft 면, 코발트 제목 14px, 번호 표시도 코발트.
- **알아두기(.note)**: 미색 면, 황토 제목.
- **기본 버튼(.btn)**: 먹색 면 + 흰 글자, Wanted Sans 700 16px, 모서리 8px, 여백 14/22px. 못 누를 때는 rule 면 + faint 글자. 390에서는 폭을 꽉 채워요.
- **홈** (`app/page.tsx`): 종이 안에 사이트 이름(44px) · 한 줄 소개(lede) · 그 아래 소개 페이지로 가는 코발트 밑줄 글자 링크(.about-link > .textlink, '이 사이트가 어떤 곳인지 알아봐요') · '시작하기' 버튼과 옆 설명(390에서는 버튼 아래; 아직 AI를 안 골랐으면 설명 아래 둘째 줄 '쓰는 AI는 시작하기를 누른 뒤 나오는 질문에서 골라요…', 줄 사이 6px) · '배울 순서' 목록. 목록은 카드가 아니라 얇은 선으로 나눈 줄이에요(시안 A: 장 번호 52px(390은 44px, 코발트 Wanted Sans 700) · 장 제목 19px 700 · 그 아래 '이 장을 마치면 할 수 있는 것' 한 문장(.promise, curriculum.json `promise`, .what p의 sub 글자 그대로 + `text-wrap: pretty`로 끝말만 다음 줄에 남지 않게) · 메타 줄 '레슨 N개 · 약 M분'(.mmeta, 13px/1.5 sub, tabular-nums, 위 4px, 레슨 없는 장은 없음) — 장 소개는 `components/ModuleIntroView.ts`(홈·내 진도 공용) · 그 아래 제목 들여쓰기에 맞춘 레슨 목록(`.ml-list`). 레슨 줄은 작은 코발트 tabular 번호(12.5px, '5.10') + 레슨 제목(15px text), 줄 사이는 아주 옅은 ground 선 1px, 줄 전체가 링크. 처음엔 레슨 3개만 보이고 그 아래 코발트 글자 버튼 '나머지 N개 레슨'(caret-down 14px, aria-expanded·aria-controls)을 누르면 전부 펼치고 버튼은 '접기'(caret-up). 펼침은 저장하지 않아요. 데스크톱도 같은 한 열·3개예요(본문 칸 폭에서 레슨 제목이 두 열이면 줄바꿈이 많아져서). 진도를 읽었고 본 레슨이 있으면 본 레슨 제목은 sub 색(번호는 코발트 그대로), 이어서 할 레슨은 굵게 ink(aria-current=step, 화면 읽기용 덧말). 레슨이 없는 장은 sub '준비 중이에요'). 쉼표 요약(curriculum summary)과 '첫 레슨 읽기' 링크는 화면에 없어요. 왼쪽 목차에도 같은 장 목록을 두고, 레슨이 있는 장은 링크예요. 저장된 수준·AI가 있으면 같은 자리 버튼이 '이어서 하기'(가장 최근 본 레슨, 안 봤으면 첫 레슨)로 바뀌고 옆 설명은 '레슨 1.2 …부터 이어서 봐요.'예요(정적 HTML은 '시작하기'). 레슨이 있는 장 줄의 레슨 목록 아래에는 진도(.mcount): 88×4px rule 막대(채운 부분 spot) + 코발트 tabular 'n/전체' + sub '봤어요'(13.5px). '시작하기' 줄 아래 **'새 소식'**(.news, 6단계, 보일 때만): 3줄 요약과 같은 spot-soft 상자 하나(제목 코발트 14px + sub 안내) 안에 새 레슨 줄들(select 색 선으로 구분 — 같은 크기 카드 나열 대신 한 상자): '레슨 3.3 제목'(Wanted Sans 700 15.5px) · note · sub 날짜, 오른쪽 코발트 '읽어 보기'(caret-right). 390에서는 링크가 아래로 내려가요.
- **소개** (`app/about/page.tsx`, 문구 `lib/about-text.ts`): 약관·처리방침처럼 목차·패널 없는 한 열 페이지(.page.about). 제목 · lede(홈 한 줄 소개와 같은 문장) · 흰 블록(.block)들: '누구를 위한 곳인가요', 절 제목 '이렇게 도와줘요'(.about-sec, Wanted Sans 750 24px / 390에서 21px) 아래 세 블록(제목 앞 spot-soft 동그라미 번호 .step), '이렇게 만들어요', '운영자에게 연락하기'('의견 보내기' 코발트 밑줄 링크). 블록 제목은 19px 750, 본문은 16px/1.75 text 색. 끝에 절 제목 '시작해 볼까요'와 홈과 같은 '시작하기'(저장값이 있으면 '이어서 하기') 버튼. 지어낸 후기·숫자는 넣지 않아요.
- **첫 설문** (`app/start/page.tsx` + `StartSurvey.tsx`): 목차·패널 없는 한 열 페이지(.page, 최대 760px, 제목 36px / 390에서 28px). 질문 하나가 흰 블록 하나(.block, 28/32px, 종이 그림자 — 390에서는 그림자 대신 1px 선)이고, 제목 앞에 spot-soft 동그라미 번호(24px)를 둬요. 저장이 실패하면 이동하지 않고 버튼 아래(.end 밖)에 alert 문구와 '저장하지 않고 시작해요' 글자 링크(textlink)를 보이며, 그동안 '고른 내용은 저장돼요' 안내는 숨겨요.
  - ① 수준: 세로 선택지(.choice, 8px 모서리, 퀴즈 선택지와 같은 크기) — 이름(Wanted Sans 16px) + '이런 사람' 예시(sub 14.5px). 고르기 전 동그라미는 18px, 흰 면, 1.5px sub 테두리예요(흰 바탕과 5.39:1, 그림 요소 기준 3:1). 고르면 테두리 코발트 + spot-soft 면 + 동그라미가 코발트 링. '잘 모르겠어요'는 점선 테두리로 살짝 떨어뜨려 둬요.
  - **수준 진단**(`app/start/DiagnosisPanel.tsx`, 5단계): '잘 모르겠어요'를 고르면 같은 블록 안에 rule 선 아래로 열려요(.dx). 제목 Wanted Sans 750 17px + sub 안내, 문제 5개는 확인 문제(.qz)와 같은 모양(보기 15.5px, 해설은 ground 면 15px). 다 풀면 spot-soft 상자(.dx-result)에 '5문제 중 n문제를 맞혔어요. 추천 수준은 ○○이에요.' + 수준 알약 4개(.seg, 추천이 미리 골라져 있고 '· 추천' 표시) + 먹색 작은 버튼 '이 수준으로 정해요'(10/16px 15px) + 코발트 밑줄 글자 '처음부터 다시 풀어요'. 정하면 버튼 자리에 ok색 '수준을 정했어요…'. 확정 전에는 '이대로 시작해요'가 못 누르는 상태이고 아래 안내가 '진단을 마치고 수준을 정하면…'으로 바뀌어요.
  - ② AI·③ 요금제: 알약 묶음(.seg) — 고르면 먹색 면 + 흰 글자. 요금제는 고른 AI마다 한 줄(AI 이름 150px · 알약, 390에서는 위아래). 데이터의 'TODO(확인 필요)' 표시는 요금제 정보를 확인할 때까지 화면에도 그대로 남겨요(확인 안 된 정보를 단정하지 않기).
  - 끝: '이대로 시작해요' 버튼 + 안내 한 줄. 셋을 다 고르기 전에는 버튼이 못 누르는 상태예요.
  - 실제 입력은 숨긴 라디오·체크박스라 키보드로 고를 수 있고, 포커스 링은 선택지·알약 바깥에 그려요.
- **Diagram** (`components/Diagram.tsx`, 시안 `docs/design/comp-lesson-diagram.html`): 레슨 `diagram`을 그리는 서버 컴포넌트(JS 없음). `<figure>` 안에 흰 상자(1px rule 테두리, 10px 모서리)와 캡션(.cap, sub 14px, 앞에 먹색 '도식 1.3')을 둬요. 아이콘은 Phosphor duotone 타일(54px, 모서리 14px, 아이콘 34px) + 굵은 이름(Wanted Sans 700 15px) + 작은 설명(12.5px sub). 아이콘은 `aria-hidden`이고 뜻은 글자 라벨로 전해요. 이름 → 파일 경로는 `lib/diagram-icons.ts`, 배치 계산은 `lib/diagram-layout.ts`(둘 다 순수 함수).
  - **compare**: 데스크톱은 왼쪽 86px 행 이름 칸(faint 12.5px) + 열마다 한 칸(위 비유 = 아래 실제, 사이 '=' faint). 첫 행(비유)은 미색 타일, 나머지 행은 옅은 코발트 타일. 노드 하나라도 `emphasis`인 열은 spot-soft 면 + 1.5px 점선(#a9bdea), 그 안 타일은 흰색. 열 사이에 화살표는 두지 않아요(비교 도식은 순서가 아닌 것도 있어서 — 순서는 flow로). 1023px 이하는 열 하나가 한 줄(비유 = 실제 가로)이 되고, 행 이름은 맨 위 머리줄로 옮겨요. 스크린 리더에는 칸마다 행 이름을 숨은 글자로 붙여요.
  - **flow**: 데스크톱은 가로 한 줄, 칸 사이 40px에 가는 화살표(Phosphor light `arrow-right`, #9fb2dc). 1023px 이하는 세로 목록(타일 왼쪽 + 글자 오른쪽), 화살표는 아래로 돌려요. `emphasis` 칸은 compare 강조와 같아요. 순서가 있어 `<ol>`이에요.
  - **layers·cycle**: 전용 배치 전까지 캡션 + 노드 목록(타일 + 글자, 한 줄씩)으로 단순 나열해요.
  - **칸 detail 펼치기(아이콘 도식만, 2026-12-07)**: 칸에 `detail`이 있을 때만 그 칸을 누를 수 있어요(`components/DiagramExplore.ts` 클라이언트 + `DiagramExploreView.ts` 그림). detail이 없는 도식·screen 도식은 그대로 서버에서만 그려요. 칸 그림(아이콘)은 서버가 그려 넘기고, 클라이언트에는 이름·설명 글만 가요.
    - JS 전(서버 HTML = 첫 렌더): 도식 상자 아래·캡션 위에 '칸 이름 — 설명' 목록(.dg-dl, 14px/1.6 text, 이름은 먹색 650). JS가 꺼져도 읽혀요.
    - JS 뒤: 누를 수 있는 칸은 버튼(.dg-cell-btn, 6px 안쪽 여백 + 10px 모서리, 이름에 dg-line 점선 밑줄, 호버 기기에서만 ground 면). 목록 대신 안내 한 줄(.dg-hint, sub 13px '칸을 누르면 자세한 설명이 보여요.') + 설명 칸(.dg-detail, sheet 면 + dg-line 1px 테두리 + 10px 모서리, 12/16px, 14.5px/1.6, 굵은 칸 이름 + 설명, `aria-live=polite`, 닫히면 숨김). 한 번에 하나만 열리고 같은 칸을 다시 누르면 닫혀요. 눌린 칸은 em(spot-soft + 점선)과 구분되게 sheet 면 + 코발트 1.5px 실선 안쪽 테두리. 포커스는 전역 코발트 2px 윤곽. 동작 없는 칸에는 커서·호버가 없어요. 좁은 화면에서도 설명 칸은 도식 폭 안에서 줄바꿈해요(overflow-wrap: anywhere).
  - **screen(안내 도식, 2026-12-06)**: 실제 화면 캡처·로고·브랜드 그림 대신 화면 구조만 단순하게 그린 가짜 화면 틀이에요(GitHub 저장소 화면·VS Code 화면 구조용, 첫 사용 5-3, 이어서 5-7 VS Code 소스 제어·5-8 GitHub 저장소 화면). 같은 흰 상자(.dg, 22px 여백) 안에 위아래로 **틀 → 번호 설명 목록**(사이 18px, 1023px 이하 14px). 새 색 없이 기존 토큰만 써요.
    - 틀(.scr, `aria-hidden`): rule 1px 테두리 + 8px 모서리 + sheet 면. 위쪽 바(.scr-bar)는 ground 면 + 아래 rule 선, 7/12px, 제목 먹색 Wanted Sans 700 13px(서비스 이름은 글자만). 그 아래 격자(.scr-grid, 열 비율은 데이터 `cols`, 칸 사이 6px·여백 8px, 줄 높이 최소 52px)에 칸(.scr-area): ground 면 + 6px 모서리, 9/10px, 코발트 동그라미 번호(.scr-num, 22px, spot 면 + 흰 Wanted Sans 700 12.5px) + 먹색 Wanted Sans 700 14px 이름표.
    - 번호 설명 목록(.scr-list, `<ol>`): 줄마다 같은 코발트 번호(화면 읽기에서는 숨김 — 순서는 `<ol>`이 전해요) + 먹색 굵은 이름표 + text 색 설명, 15px/1.6, 줄 사이 10px.
    - 1023px 이하(390 포함): 틀 배치는 그대로 좁히고(칸 사이 4px·여백 6px, 줄 최소 48px), 칸 안은 번호 위·이름표 아래로 쌓아(13px) 좁은 열에서도 글자가 잘리지 않아요. 가로 스크롤이 없어요.
- **레슨 화면** (`app/learn/[lesson]/page.tsx`, 레슨 파일마다 정적 HTML — 개수는 `content/lessons`에서): 시안 comp-lesson.html 순서 그대로예요. 서버 page는 주소 쿼리를 읽지 않고, 수준과 무관한 부분(머리 장 이름, 제목, 형식 3 메타 한 줄, 도식, 3줄 요약, 왼쪽 목차, 오른쪽 '이 레슨의 용어', 이전·다음)을 그려요. 제목 위 눈높이 줄('레슨 1.3' + 장 진도 막대 .eyeline·.dots)은 레슨 본문 v3(2026-12-06)에서 없앴어요 — 제목 위 작은 라벨(eyebrow)이라서요. 수준·내 AI에 따라 바뀌는 부분은 `LessonFromQuery`(클라이언트, `<Suspense>` 안, fallback은 왕초보·AI 미선택으로 그린 같은 `LessonBody`)가 그려요.
  - **목차**: 데스크톱은 이 장 레슨(지금 레슨은 먹색 굵게 + 왼쪽 코발트 점) + '다음 장' 목록. 링크는 지금 주소의 `?level`·`?ai`를 그대로 붙여요(`KeepQueryLink`). 390에서는 본문 위 1px 선 상자 안 접는 목록(목록 아이콘 + '이 장의 레슨 목록').
  - **본문**: lede(핵심 한 문장) → 도식 → 3줄 요약 → '차근차근 알아봐요'(설명 문단) + 알아두기(흔한 오해) + '이해 안 돼요' 자리(흰 바탕 1px 선 작은 버튼, 아직 못 누름 + 안내 한 줄).
  - **레슨 형식 3**(`format: 3`, `app/learn/[lesson]/LessonV3View.ts`, 확정 구성 `docs/content/LESSON_V3_EXEMPLAR.md`) — **레슨 본문 v3**(2026-12-06, 시안 `docs/design/comp-lesson-v3.html`, `docs/design/README.md` '레슨 본문 v3'): 제목 아래 순서는 **메타 한 줄 → 도입 문단 → 부탁 비교(있으면) → 목차(소제목 2개 이상) → 덧붙임(있으면) → 소제목 본문 → 자주 하는 실수(있으면) → 실습(있으면) → 체크(있으면)**예요. '이 레슨에서 알게 되는 것'·'왜 중요한가요' 같은 칸 이름은 그리지 않아요('자주 하는 실수'·'실습'·'체크'는 기능 구역이라 칸 제목을 둬요). lede·3줄 요약·'차근차근 알아봐요'·알아두기·예시 자료 칸도 없어요. 새 색·글꼴 없이 기존 토큰만 써요. 카드·아이콘 상자·한쪽 색 띠·제목 위 작은 라벨·01/02 번호는 쓰지 않아요.
    - 읽기 타이포: 본문 Pretendard 17px/1.7(1023px 이하 16px), `word-break: keep-all`, 문단 사이 16px, 문단·목록 폭 38em까지. 칸 사이 52px이고 소제목 칸은 위 8px을 더 둬서 소제목 위가 넉넉해요. 절 제목은 기존 h2(24px/390 21px) 그대로예요. 굵은 글자(strong)는 먹색 700.
    - **메타 한 줄**(.v3-meta, page가 h1 바로 아래): sub 13.5px '8장 직접 만들기 · 읽는 데 4분 · 실습 있음'. 읽는 시간은 본문 글자 500자에 1분(올림, 최소 2분).
    - **도입 문단**(.v3-lead, `why`): 칸 이름 없이 제목 바로 아래, 17.5px/1.65(1023px 이하 17px) text 색. 첫 문단은 첫 문장을 먹색 굵게(그 문장이 '왜 중요한지').
    - **부탁 비교**(.v3-ask, `lead_compare`): rule 1px 테두리 + 8px 모서리 상자 안 두세 줄(사이 rule 선). 줄마다 위 작은 머리말(sub 600 12.5px — `good` 줄은 코발트) + 오른쪽 작은 설명(sub 500, 오른쪽 맞춤 — 시안은 faint지만 faint는 글자에 쓰지 않아서 sub), 아래 실제 문장(먹색 15.5px/1.55). `plain`은 흰 바탕, `good`은 spot-soft 면.
    - **목차**(.v3-toc, `<nav aria-label="이 레슨 목차">`): 지금 수준에 보이는 소제목 목록. 먹색 1px 윗선, 항목마다 rule 1px 아랫선, 11px 위아래, 먹색 15px. 오른쪽 끝 작은 아래 화살표(Phosphor light `arrow-down` 16px, faint 면 — 꾸밈). hover는 글자·화살표 코발트. 누르면 그 소제목(`#sec-<자리>-title`)으로 이동하고, 소제목은 `scroll-margin-top`(상단 고정 머리 높이)으로 머리에 가리지 않아요. '알게 되는 것' 목록은 목차가 대신해요.
    - **덧붙임**(.v3-aside, `aside`): 목차 아래 14px/1.6 sub 한 줄, 첫 문장만 먹색 600.
    - **소제목**(.v3-sec): 절 제목 + 문단(두 문장 이상이면 첫 문장을 굵게, 글에 `**굵게**` 표시가 있으면 그 표시만). 도식은 그 소제목 문단 아래(위 8px·아래 24px). 왕초보에게만 보이는 용어 풀이(.v3-terms)는 ground 면 상자(8px 모서리, 12/16px, 15px/1.6)에 '굵은 용어 + 풀이' 한 줄씩.
    - **소제목 본문 블록**(문단 외): 기존 토큰만 쓰고 장식을 늘리지 않아요. 문단과 같은 38em 폭, 블록 아래 16~24px.
      - 점 목록(.v3-list): 코발트 점, 항목 사이 8px, 굵은 머리말(먹색 700) + 설명. 번호 단계(.v3-steps): 번호는 코발트 Wanted Sans 700.
      - 강조 한 줄(.v3-callout): **한쪽 색 띠·머리말 없이** 옅은 면 상자(12/16px, 8px 모서리) + 첫 문장 굵게(한 문장이면 전체). '기억할 것'은 spot-soft 면, '주의'는 note(미색) 면이고 화면 읽기에는 '주의:' 앞말을 숨은 글자로 붙여요.
      - 두 칸 비교(.v3-pair): 먹색 1px 윗선, 두 칸 사이 rule 1px 세로선(왼쪽 칸 오른쪽 선), 칸 12/16px. 칸마다 sub 600 12.5px 머리말 → Wanted Sans 700 16.5px 제목 → 14.5px/1.8 항목(점 없음). 왼쪽(빼는 쪽) 항목은 sub 글자 + faint 취소선, 오른쪽(남기는 쪽) 제목은 코발트. 390에서도 두 칸이고, 제목·항목에 12자보다 긴 글이 있으면(.v3-pair-stack) 767px 이하에서 위아래로 접고 사이를 rule 가로선으로 나눠요.
      - 흐름(.v3-flow, `<ol>`): Wanted Sans 600 16px 먹색 단계 이름을 가로로 늘어놓고(넘치면 줄바꿈) 사이에 가는 화살표(Phosphor light `arrow-right` 16px, faint 면), 이름마다 select 색 2px 밑줄. 상자·아이콘 타일 없음.
      - 장단점(.v3-pc, `proscons`): pair와 같은 결 — 먹색 1px 윗선, 두 칸 사이 rule 1px 세로선(왼쪽 칸 오른쪽 선), 아이콘 상자·한쪽 색 띠 없음. 칸 제목 Wanted Sans 700 16.5px('좋은 점'은 코발트, '조심할 점'은 먹색), 항목은 15px/1.6 먹색 700 한 줄 + text 설명(점 없음, 항목 사이 10px). 아래 한 줄 표(.v3-pc-cost, `<dl>`)는 rule 윗선 + 칸마다 sub 600 13px 이름 · 먹색 15px 값(자동 칸 나눔, 좁으면 줄바꿈). 767px 이하는 늘 위아래로 접고 사이를 rule 가로선으로 나눠요.
      - 따라 하기(.v3-wt, `walkthrough` — 본문이나 실습 칸 안 공통 단계 뒤): 먹색 1px 윗선 → 목표 한 줄(16.5px, 전체 굵게) → '준비물'(Wanted Sans 700 15px) 코발트 점 목록 → 번호 단계(코발트 Wanted Sans 700 번호, 단계마다 rule 아랫선 12px 위아래, 할 일은 먹색) — 단계 아래 작은 회색 줄(sub 14px/1.55): '이렇게 보이면 성공'(머리말 ok 초록 600)·'막히면'(머리말 sub 600) → '끝난 모습'(spot-soft 면 12/16px 8px 모서리, 머리말 코발트 700).
      - 준비물 목록(.v3-cl, `checklist`): Wanted Sans 700 16px 제목 + rule 윗선·줄마다 rule 아랫선 목록. 줄 앞 16px 체크 상자 모양(faint 1.5px 테두리, 4px 모서리, 흰 바탕 — 꾸밈이라 `aria-hidden`, 누르거나 저장하지 않음) + 먹색 15.5px 글자 + 아래 sub 13.5px 설명.
      - 시크릿 키(.v3-secret, `secret`): 키 이름(고정폭 600 15px 먹색 `code` — 실제로 입력하는 글자라 고정폭) 아래 pair 결 두 칸 '넣는 곳'(코발트 제목)·'넣으면 안 되는 곳'(noteink 황토 제목), 항목은 15px 점 없는 목록. 12자보다 긴 항목이 있으면(.v3-secret-stack) 767px 이하에서 위아래로 접어요.
      - 부탁 바꿔 보기(.v3-sw, `askswitch` — 2026-12-07): 제목(선택, Wanted Sans 700 16px 먹색) → 세그먼트 버튼 묶음(ground 면 + rule 1px 테두리 8px 모서리, 안쪽 3px. 버튼 600 14.5px sub, 고른 버튼은 흰 면 + rule 1px 그림자선 + 코발트 글자, `aria-pressed`. 높이 40px, 767px 이하 44px, 넘치면 줄바꿈) → '보낸 부탁'(sub 600 12.5px 머리말 + ground 면 10/14px 8px 모서리 먹색 15.5px 한 줄) → 'AI 답 예시'(같은 머리말 + rule 1px 테두리 상자 12/16px, 15px/1.6, 점·번호는 sub — 짧은 목록·굵게만) → 작은 설명(선택, sub 13.5px) → '실제 답은 AI·요금제마다 달라요'(sub 12.5px). 선택지를 모두 같은 grid 칸에 겹쳐 두고 고른 것만 보여서(나머지는 visibility:hidden + `aria-hidden`) 바꿔도 높이가 튀지 않아요. 바꿀 때 0.16s 옅게 나타나기(움직임 줄이기면 없음), 스크린 리더에는 `aria-live=polite` 한 줄로 바뀐 부탁을 알려요. 한쪽 색 띠·아이콘 상자·eyebrow 없음.
      - 토큰 쪼개 보기(.v3-tk, `tokens` — 2026-12-07): 입력 칸 이름(sub 600 12.5px) → 입력 칸(흰 면 #d5dae2 1px 테두리 8px 모서리, 15.5px/1.55 먹색, 767px 이하 16px — iOS 확대 방지, 초점은 코발트 2px) → 예시 버튼 두 개(흰 면 + rule 1px 테두리 6px 모서리, 600 14px sub, 높이 36px·767px 이하 44px) → '토큰으로 나눈 모습' 머리말 + rule 1px 테두리 상자 안 조각들(줄 높이 2, 조각마다 spot-soft·dg-soft 면을 번갈아, 3px 모서리, 빈칸·줄바꿈 그대로 + 줄바꿈은 ↵) → '글자 N자 → 토큰 약 M개'(Wanted Sans 700 15.5px 먹색, 대략 계산이면 뒤에 sub 600 13.5px '· 대략 계산') → 창 막대(있을 때만: 위 줄 sub 13.5px 이름 + 오른쪽 먹색 600 'N% 찼어요', 아래 8px 둥근 막대 ground 면 + rule 안쪽 선, 채움 코발트 — 넘치면 noteink 황토와 황토 한 줄, 0.2s 넓어짐·움직임 줄이기면 없음) → sub 13.5px '실제 창은 훨씬 커요' → sub 12.5px 'OpenAI 모델 기준이에요…'. 한쪽 색 띠·아이콘 상자·eyebrow 없음.
      - 연습용 터미널(.v3-term, `terminal`·`practice.terminal` — 2026-12-07): 소개(선택, 15.5px 본문색) → 두 칸(왼쪽 터미널 1fr · 오른쪽 할 일 232px, 간격 20px. 767px 이하는 한 칸, 할 일이 위). 터미널은 아주 진한 남색 면(#131b2e, 글자 #dfe5f0)과 고정폭 글꼴(ui-monospace 계열 14px/1.6, 767px 이하 13.5px): 지난 줄 상자(높이 260px·767px 이하 200px, 스크롤, 위 8px 모서리, 위치·프롬프트는 옅은 코발트 #9fb6ee, 오류 줄은 옅은 황토 #f0c27e) 바로 아래 입력 줄(같은 면, 흰 8% 윗선, 아래 8px 모서리: 위치 + 프롬프트 · 투명 입력 칸 흰 글자 높이 36px(767px 이하 44px·16px — iOS 확대 방지) · 흰 22% 테두리 '실행' 버튼). 입력 칸 아래 sub 12.5px 도움말. 할 일은 Wanted Sans 700 15.5px '할 일' + 오른쪽 sub 600 'N/M', rule 아랫선 목록(14.5px 먹색) — 줄 앞 16px 체크 상자(checklist 결, 끝나면 코발트 면 + 흰 Phosphor check bold, 글자는 sub). 다 끝나면 ok 초록 13.5px 한 줄. 아래 줄은 sub 12.5px '브라우저 안의 연습용 터미널이에요…' + 오른쪽 흰 면 rule 테두리 '처음부터' 버튼(36px, 767px 이하 44px, 줄바꿈하면 위아래). 실습 칸 안에서는 rule 윗선 + h3 '먼저 여기서 연습해요' → 터미널 → h3 '내 컴퓨터에서 해 보기' → 따라 하기. 스크린 리더: 묶음 role=group '연습용 터미널', 입력 칸 라벨 '명령 입력 (지금 위치)', 지난 줄은 role=log(aria-live off, 키보드로 스크롤), 결과·끝낸 할 일은 따로 aria-live=polite 한 줄. 한쪽 색 띠·아이콘 상자·eyebrow 없음.
      - 표(.v3-table, 머리행 2~5칸): 15px/1.6, 줄 아래 rule 1px 선만(세로선·면 없음), 머리행은 sub 600 13.5px + faint 선, 첫 칸(줄 머리)은 먹색 600. 767px 이하(390 포함)는 관리 표와 같은 방식으로 줄마다 rule 테두리 카드(8px 모서리)로 접히고, 칸은 '칸 이름(sub 13px, data-label) | 값' 2열(6.5em)이에요. 가로 스크롤이 없어요.
      - 도식: `{ type: 'diagram' }` 자리에, 자리가 없으면 소제목 블록들 아래에 그려요.
    - **자주 하는 실수**(.v3-mistakes, `mistakes`가 있을 때만): 코발트 점 목록, 줄마다 먹색 굵은 한 줄 + 이어지는 설명(줄 사이 12px). 그 아래 '이해 안 돼요' 줄. 실수가 0개면 칸 없이 '이해 안 돼요' 줄만 본문 끝(.v3-stuck, 아래 52px)에 둬요.
    - **실습**(레슨에 practice가 있을 때만 — 없으면 실수 칸 다음 바로 체크): 아래 '내 AI로 실습'과 같은 칸(고른 AI 하나·탭·'지금 ○○ 기준이에요' 한 줄)이고 제목만 '실습'이에요. 실습 소개·예시 자료·'스스로 점검해요'는 없어요.
    - **체크**(`quiz`가 있을 때만 — 0개면 칸 없음, 10장 실전 가이드처럼): 아래 '확인 문제'와 같은 칸이고 제목만 '체크'예요.
    - **장마다 다른 구성**(2026-12-06): 목차는 이 수준에 보이는 소제목이 2개 이상일 때만 그려요. 체크·실수·실습 칸은 레슨에 있을 때만이라 기초 장은 짧게 끝나고, 10장은 따라 하기 중심이에요(작성 기준 `docs/CONTENT_GUIDE.md` '장 성격별 구성'). 화면 검사는 8-1 화면 본문 자리에 픽스처(`scripts/screens/v3-guide-fixture.mjs`)를 넣어 390·1280에서 찍어요(`lesson-v3-guide`).
  - **내 AI로 실습**: 태그 알약('무료로 가능'은 ok 색, 나머지는 ground 면) → (고른 AI가 둘 이상이면) AI 고르기 탭(.seg.pr-pick — 설문과 같은 알약 라디오, 14px·7/16px로 조금 크게, 고른 탭은 먹색 면 + 흰 글자, 이 브라우저에 기억) → 공통 설명 → 예시 자료(있으면) → AI 블록 **하나**(머리 'AI 이름 + 요금제', 안 써봄은 '○○ 무료로 가입해서 해 봐요' 작은 줄, 단계 번호는 코발트, 복사 상자) → '확인할 것'·'스스로 점검해요'. 같은 실습을 AI마다 세로로 늘어놓지 않아요. 내 요금제로 안 되는 AI 블록에는 맨 위에 미색 메모('내 요금제로는 그대로 하기 어려워요' + 무료 대안). AI 미선택이면 spot-soft 상자로 안내 + '/start' 코발트 밑줄 링크를 두고 그 아래 안 써봄(무료 가입) 블록을 보여 줘요. 블록은 카드로 감싸지 않고 위 1px 선으로만 나눠요. 탭이 없을 때(고른 AI가 하나·미선택)는 탭 자리에 '지금 ○○ 기준이에요 · 바꾸기' 한 줄(.pr-basis, 버튼은 '내 AI' 시트)을 둔다.
  - **복사 상자(.copy)**: 1px 선, 8px 모서리, #fbfcfd 면, 오른쪽 위 '복사' 작은 버튼(코발트 글자). 누르면 '복사했어요'로 잠시 바뀌고, 클립보드를 못 쓰면 상자 아래 황토 글자로 '길게 눌러 선택해 복사해요'를 보여 주고 글 전체가 한 번에 선택돼요. 390에서는 버튼이 글 아래로 내려가 글을 가리지 않아요. 예시 자료는 15px, 줄바꿈 유지.
  - **확인 문제**(`QuizSection`, 4단계 채점): 질문(코발트 번호 + 먹색 600) 아래 보기는 줄 전체가 버튼(.qz-c, 8px 모서리, rule 테두리, A·B·C faint 글자, hover는 dg-line 테두리 + spot-soft 면). 고르면 바로 잠기고, 정답 보기는 ok 테두리 + ok-soft 면, 내가 고른 오답은 #c9837d 테두리 + #fbeeed 면, 나머지는 sub 글자. 아래 ground 면에 '맞았어요./아쉬워요. 정답 B. …'(맞으면 ok, 틀리면 #a3332b 굵은 줄) + 해설. 모든 문제를 답하면 spot-soft 띠에 '{문제 수}문제 중 n문제를 맞혔어요.'(제목 옆 작은 글자도 실제 문제 수, 예 1-1은 '2문제')와 저장 상태(실패면 #a3332b 글 + 흰 테두리 '다시 저장하기').
  - **레슨 끝 '다 봤어요'**(`.lesson-end`, `LessonTracker`): 확인 문제 아래 1px rule 상자(8px 모서리, 18/20px). 왼쪽 '이 레슨을 끝까지 봤나요?'(Wanted Sans 700 16px) + 안내(sub 14.5px), 오른쪽 흰 테두리 버튼 '다 봤어요'(390에서는 줄바꿈). 끝냈으면 상자가 ok-soft 면 + ok 글자 '이 레슨을 다 봤어요.'로 바뀌어요. 이 상자가 자동 done 판정의 끝 표시예요.
  - **목차 완료 표시**(`TocLesson`): 끝까지 본 레슨 줄은 `.done`(번호 코발트, 글자 faint — 시안 comp-lesson.html) + 오른쪽 끝 ok색 체크(Phosphor check bold 14px) + 화면 읽기용 '(다 봤어요)'. 390 접는 목록도 번호가 코발트예요.
  - **내용 변경 표시**(`components/UpdatesView.ts`, 6단계): 제목 아래 본문 앞. '업데이트됨'은 ground 면 알약(13px Wanted Sans 600, sub 글자, '업데이트됨'만 먹색 굵게 + 날짜). '다시 보기 권장'(.upd-review)은 알아두기와 같은 미색 면 상자(8px 모서리, 20/24px — 390은 18px): 황토 제목 16px + 안내 한 줄 + 변경마다 황토 날짜와 요약 목록(15px). 한쪽 테두리 강조는 쓰지 않아요.
  - **이전·다음(.next)**: 위 1px 선, 왼쪽 sub 글자 이전 링크(arrow-left), 오른쪽 먹색 버튼 '다음: 1.4 …'(arrow-right). 마지막 레슨은 처음 화면으로. 390에서는 세로로 쌓고 다음 버튼이 위·꽉 찬 폭.
  - **내 AI 기준 한 줄**: 실습 블록 머리의 '지금 ○○ 기준이에요'는 레슨 본문과 같은 `useLearnerSettings` 훅 값(주소의 유효한 `?level`·`?ai` > 저장값 > 기본값)으로 그려요. 시트 호스트(`AiSheetHost`)와 데스크톱 위쪽 바 알약(`MyAiControl`)도 같은 훅을 읽어요.
- **상단 바 로그인 표시** (`components/AccountLink.tsx`, 시안 comp-account-topbar.png): 머리 오른쪽 끝, 구분선 뒤 먹색 600 글자 링크. 로그인 전·불러오는 중·실패는 '로그인', 로그인 뒤 'OO 님'. 390에서도 13px로 남아요(구분선·의견 보내기는 숨김). 이름은 최대 20자라 링크 폭을 묶고(데스크톱 14em, 390은 min(8em, 30vw)) 넘치면 말줄임(…)해요 — 전체 이름은 링크 글자와 title에 남아요. 390 머리 격자는 `auto minmax(0, 1fr)`라 오른쪽 묶음이 줄어들어도 가로 스크롤이 생기지 않아요.
  - **'관리' 링크**(관리자에게만): `/api/auth/me`의 admin이 true일 때 이름 링크 앞에 코발트 600 글자 '관리'(→ /admin, hover 밑줄). 390에서는 13px로 남고 줄어들지 않아요. 비관리자 화면에는 없어요.
- **관리 화면** (`app/admin`, `components/AdminView.ts`): 내 정보 화면과 같은 틀(.acct-page 760px 열, 제목 '관리' 36px/390 28px, lede sub 16px — 끝에 굵은 자기 이름 '… 님으로 보고 있어요.'). 그 아래 탭 알약(.admin-tabs, .seg 알약과 같은 모양: #d5dae2 테두리 흰 알약, 지금 탭은 먹색 면 + 흰 글자, hover는 코발트 테두리, 포커스는 코발트 2px 윤곽) '가입자'·'피드백', 그 아래 흰 칸(.acct-block) 하나에 칸 제목과 빈 상태 안내(sub 14.5px).
  - **관리 표**(.admin-table, run #91 Step 5 — 가입자 목록·레슨별 기록): 칸 위 안내는 sub 13.5px(.admin-note). 머리줄은 sub 600 12.5px, 줄 사이는 --rule 1px, 본문 14px, 숫자·시각 칸은 tabular-nums + 줄바꿈 없음, 줄 머리(이름·레슨)는 먹색 650, 이름 링크는 코발트. 보조 시각은 줄 아래 sub 12.5px(small). 기록 없음은 sub '-'. **720px 이하에서는 줄마다 카드**: 머리줄은 화면에서 숨기고(읽기 도구에는 남김), 줄은 --rule 테두리 + --r-box 둥근 카드, 칸은 '칸 이름(sub 13px, data-label) | 값' 2열(7.5em)로 접혀 가로 스크롤이 없어요.
  - **비밀번호 초기화 칸**(.admin-reset, run #91 Step 6 — 가입자 상세 맨 아래 흰 칸): 처음엔 테두리 버튼 '비밀번호 초기화' 하나. 누르면 '진도 처음부터 다시'와 같은 연한 빨강 확인 상자(.acct-reset-box: 제목 16px 700, 안내 세 줄 점 목록 14.5px, 빨강 면 '네, 초기화할게요' + 테두리 '취소'). 결과는 흰 상자(.admin-reset-done, --rule 테두리) 안에 빨강 굵은 '지금 한 번만 보여요…' 한 줄, 복구 코드 칸과 같은 큰 고정폭 글자(24px, 1023px 이하 20px, 전체 선택) 칸, 전달·/me 안내, '복사'(테두리)·'옮겨 적었어요, 닫기'(먹색) 버튼. 결과가 나오면 제목으로 초점이 가요.
  - **피드백 탭**(/admin/feedback, run #91 Step 7 — `AdminFeedbackView`): 흰 칸 두 개. ① '이해 안 돼요'가 많은 레슨 순위(.admin-rank-list: 줄마다 sub 순번 · 코발트 600 레슨 링크 · 오른쪽 먹색 650 'n개', 줄 사이 --rule 1px). ② '피드백' 칸: 거르기 GET 폼(.admin-fb-filter — 칸 이름 sub 600 13px, select 16px #d5dae2 테두리 --r-box, 1280은 종류·레슨·처리 세 칸 + 먹색 '거르기' 한 줄, 720px 이하는 종류 한 줄·레슨|처리 두 칸·버튼 줄), 칸 위 안내(.admin-note), 의견 카드 목록(.admin-fb: --rule 윗줄로 나눔 — 종류 알약(--ground 면 12.5px, '이해 안 돼요'만 --spot-soft 면 코발트 글자) + sub 시각, 본문 15px/1.7 pre-wrap(보낸 글자 그대로), 화면·레슨·수준·AI·보낸 사람 메타 13px(칸 이름 sub), 아래 상태 줄: 미처리는 갈색 600 '미처리' + 테두리 작은 버튼 '처리 완료', 처리됨은 --ok 600 '처리됨 · 시각'), 맨 아래 가운데 쪽 넘기기(.admin-pager: 코발트 '이전 쪽'·'다음 쪽', 끝 쪽은 --faint).
  - **가입자 진도 상세**(/admin/users/[id]): 탭 알약 아래 코발트 '가입자 목록으로 돌아가기' 링크, 흰 칸 두 개 — ① '○○ 님의 진도' 요약(내 정보 화면 .acct-row 줄 모양, 칸 이름 150px | 값, 1023px 이하에서는 위아래로) ② '레슨별 기록' 표와 아래 안내(sub 13.5px). 상세에서는 '가입자' 탭이 지금 위치(aria-current="true")로 먹색이에요.
- **계정 화면** (`app/signup`·`app/login`·`app/recover`, 시안 comp-account-signup.html·comp-account-mobile-all.png): 바탕 위 가운데 흰 카드(.card, 최대 440px, 44/44/36px, 종이 그림자 — 390에서는 그림자 없이 화면 전체가 흰 면, 여백 8/4px). 제목 Wanted Sans 800 30px, lede sub 15.5px. 입력 칸(.field)은 위 라벨(Wanted Sans 650 14px 먹색) + 입력(16px, 12/14px, 1px #d5dae2, 8px 모서리, 포커스는 코발트 2px 링) + 아래 도움말(faint 13px). 오류는 입력 테두리 #c4473d + 아래 #a3332b 글자(aria-describedby로 연결), 폼 오류는 버튼 위 한 줄(role=alert). 약관 동의는 체크박스 + 코발트 밑줄 링크(새 창). 복구 코드 안내는 spot-soft 상자(.hint). 버튼은 꽉 찬 폭 먹색, 아래 가운데 sub 글자 + 코발트 링크(.alt). 로그인은 첫 진입 화면이라 맨 위 사이트 아이콘(.entry-mark 56px, 14px 모서리, rule 테두리)·첫 방문용 제목('AI를 제대로 쓰는 법')을 두고, 게스트 버튼은 '또는' 구분선(.or-rule) 아래, 안내는 sub 13px 한 줄(.guest-note)이에요.
- **내 정보 화면** (`app/me`, 시안 comp-account-me-d.png·comp-account-me.html `.page`·`.block`·`.row`·`.end`): 바탕 위 가운데 760px 열(40/20/90px). 제목 Wanted Sans 800 36px(390은 28px), lede sub 16px. 칸(.acct-block)은 흰 카드(10px 모서리, 종이 그림자, 28/32px — 390은 그림자 대신 1px rule 테두리, 22/18px), 칸 제목 Wanted Sans 750 19px. 내 AI 구성 칸(`MeAiConfig`)은 계정 줄과 같은 줄 모양으로 '내 수준'·'쓰는 AI'(AI 이름 굵게 · 요금제, 확인 중 요금제는 sub 13px 안내) 두 줄 — 390은 라벨이 위로. 칸 맨 아래 흰 테두리 버튼(.btn.outline) '바꾸기'(다 읽었는데 고른 AI가 없으면 '고르기')가 '내 AI' 시트를 열어요(위 16px, 다시 읽는 동안에도 남아 포커스가 사라지지 않음). 고른 AI가 없으면 text 14.5px 안내 한 줄. 진도 칸(`MeProgress`)은 요약 한 줄(text 15px '레슨 13개 중 n개를 봤고, m개는 끝까지 봤어요.') 아래 장마다 한 줄(rule 선 구분, 장 이름 · 88×4px 막대 · 코발트 'n/전체' 3열). 읽기 실패면 #a3332b 안내 + 흰 테두리 '다시 불러오기'. 진도 목록 아래 #a3332b 글자 버튼 '진도 처음부터 다시' — 누르면 그 자리에 탈퇴 칸과 같은 연한 빨강 테두리 확인 상자(.acct-reset-box, #fffafa 바탕, 제목 Wanted Sans 700 16px, 안내 한 줄 '되돌릴 수 없어요 · 내 AI 구성과 수준은 그대로', #a3332b '네, 처음부터 할게요' + 흰 테두리 '취소', 지우는 중엔 둘 다 잠금). 끝나면 ok 초록 '진도를 지웠어요' 안내와 0/전체 진도. 계정 줄(.acct-row)은 150px 라벨(sub) · 값(먹색) · 코발트 '바꾸기' 글자 버튼 3열, 줄 사이 rule 선 — 390은 라벨이 위 줄로 올라가요. '바꾸기'를 누르면 줄 아래에 연한 회색 편집 상자(.acct-edit)가 열리고(한 번에 하나), 비밀번호 상자 맨 위에 spot-soft 안내 '다른 기기에서는 로그아웃돼요'. 저장 성공 알림은 ok 초록 글자. 아래 줄(.acct-end): 왼쪽 흰 테두리 '로그아웃' 버튼, 오른쪽 #a3332b 글자 '회원 탈퇴' — 누르면 연한 빨강 테두리 칸이 열려 안내 두 줄(되돌릴 수 없음·의견은 연결만 끊김) + 비밀번호 칸 + #a3332b '탈퇴하기' 버튼.
  - **복구 코드 표시**(`components/RecoveryCodePanel.tsx`, 가입·복구 공용): 1px 선 #fbfcfd 상자 안 고정폭 700 26px(390에서 22px) 코드, spot-soft 안내('사진으로 찍어 두세요.', 복구면 '이전 코드는 이제 못 써요.'), 흰 바탕 1px 선 '복사' 버튼(.btn.outline), 먹색 '확인했어요' 버튼. 표시되면 제목으로 초점이 가요.
- 화면 고정 문구는 모두 `lib/ui-text.ts`에 모으고, `tests/tone.test.mjs`가 해요체인지 검사해요.

## Do's and Don'ts

**Do**
- 강조는 굵기·크기·옅은 면 하나로 해요.
- 새 화면은 1280×800과 390×844 둘 다에서 확인해요.
- 포커스 링(코발트 2px, 3px 띄움)·글자 선택 색을 유지해요.
- 그림은 아이콘 도식(`docs/design/comp-lesson-diagram.html`)으로만 그려요.

**Don't**
- 그라데이션 글자, 보라 그라데이션, 장식용 유리 효과를 쓰지 않아요.
- 이모지나 유니코드 기호를 아이콘 대신 쓰지 않아요.
- 한쪽 테두리 강조 상자, 같은 크기 카드 나열, 제목 위 작은 라벨(eyebrow)을 쓰지 않아요.
- 사진·생성 이미지·손으로 그린 SVG 일러스트를 쓰지 않아요.
- 게임 테마(점수·레벨업 연출)를 쓰지 않아요.
- 외부 글꼴 CDN을 쓰지 않아요.
