---
name: AI 전문가 교육자료
description: 완전 초보가 내 AI로 실습하며 읽는 차분한 학습 페이지
colors:
  ink: "#17202c"
  text: "#2a313c"
  sub: "#667085"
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
spacing:
  frame-pad: "32px"
  col-toc: "260px"
  col-rail: "300px"
  frame-max: "1320px"
  sheet-pad-desktop: "56px 64px 64px"
  sheet-pad-mobile: "26px 20px"
  mast-h-desktop: "64px"
  mast-h-mobile: "56px"
  tabs-h: "62px"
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
    textColor: "{colors.faint}"
    height: "62px"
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
- **sub #667085** 보조 글자(장 이름, 패널 설명, 메타 정보).
- **faint #98a1b0** 라벨·비활성 탭·지난 목차·AI 미선택 점. 본문 글자에는 쓰지 않아요(대비 부족).
- **spot #2f5fd0** 코발트. 링크형 버튼('바꾸기'), 목차 번호 강조, 요약 제목, 포커스 링.
- **spot-soft #eaf0fc** 3줄 요약 면, 도식의 실제 개념 쪽 타일.
- **select #d5e1fb** 글자 선택 배경.
- **ground #f3f4f6** 데스크톱 바탕(모바일은 종이 흰색이 바탕).
- **sheet #fff** 본문 종이.
- **rule #e6e8ec** 얇은 선(알약 테두리, 모바일 머리 아래 선, 하단 탭 위 선).
- **note #fbf6e8 / note-ink #7a5c12** '알아두기' 메모 면과 제목. 본문 글자는 #4a3d1e.
- **ok #126b54 / ok-soft #e6f5f0** 실습 태그 '무료로 가능'.
- **ai-dot #10a37f** 내 AI 알약의 점(선택한 AI가 있을 때).

## Typography

- 글꼴은 npm 패키지 `wanted-sans`(Wanted Sans Variable)와 `pretendard`(Pretendard Variable)를 `next/font/local`로 자체 호스팅해요. 외부 글꼴 CDN은 쓰지 않아요. CSS 변수 `--font-wanted`·`--font-pretendard`를 `--hf`(제목)·`--bf`(본문)가 받아요.
- **제목(Wanted Sans)**: 레슨 제목 44px/1.2 800 -0.035em(390에서는 31px), 절 제목 24px/1.35 750(390에서는 21px), 사이트 이름 19px 800(390에서는 17px), 라벨 12px 700.
- **본문(Pretendard)**: 17px/1.85, 핵심 한 문장(lede) 19px/1.75(390에서는 17.5px), 측면 목차·패널 14.5px, 머리 보조 13.5px.
- 한국어 줄바꿈은 `word-break: keep-all`, 큰 제목은 `text-wrap: balance`. lede 폭은 36em까지.
- 숫자(목차 번호)는 `tabular-nums`.

## Layout

**데스크톱(1024px 이상, 기준 1280×800)**
- 최대 폭 1320px, 좌우 여백 32px.
- 상단 머리 64px, sticky. 반투명 바탕(rgba(243,244,246,.92)) + 흐림 8px — 스크롤할 때 본문이 비치지 않게 하는 기능용이에요.
- 머리 격자: 사이트 이름(260 칸) · 장 이름(가운데) · 오른쪽 묶음('내 AI' 라벨, 알약 ▾, '바꾸기', 구분선, '의견 보내기').
- 본문 격자: 목차 260px · 본문 `minmax(0,1fr)` · 패널 300px. 목차·패널은 `top: 88px` sticky, 안쪽 여백 28px.
- 종이 안쪽 여백 56 / 64 / 64px. 1280 화면에서 본문 종이 폭은 약 656px로, 본문 한 줄이 한국어 기준 읽기 좋은 길이에 들어와요.

**모바일(1023px 이하, 기준 390×844)**
- 한 열. 목차·패널은 숨기고(목차는 시트로 — 레슨 화면 스텝), 바탕은 흰색.
- 머리 56px, 흰 반투명 + 아래 얇은 선, 좌우 18px. 사이트 이름과 '내 AI' 알약만 보여요(알약이 '바꾸기' 역할).
- 종이 여백 26 / 20px, 아래는 하단 탭 높이 + 38px.
- 하단 탭 62px 고정(배우기·용어·내 진도, 3등분), 아이폰 홈 막대 영역(safe-area)만큼 더 늘어나요.
- '의견 보내기'는 본문 맨 끝 얇은 선 아래 링크로 옮겨요.

**간격 리듬**: 무리 안은 좁게, 덩어리 사이는 넓게. 요약 아래 44px, 절 사이 46px, 절 제목 아래 14px.

## Elevation & Depth

평평한 면 위에 종이 한 장만 떠 있어요. 그림자는 종이에만 쓰고, 오프셋+블러로 아주 약하게: `0 1px 2px rgba(23,32,44,.05), 0 8px 28px rgba(23,32,44,.06)`. 모바일에서는 종이 그림자와 둥근 모서리를 없애고 화면 전체가 종이가 돼요. 다른 상자(요약·메모)는 그림자 없이 옅은 면 색으로만 구분해요.

## Shapes

- 종이 10px, 상자(요약·메모·프롬프트·퀴즈 선택지) 8px, 작은 버튼 6px, 알약·태그 999px.
- 테두리는 1px rule 색 하나. 두꺼운 선이나 한쪽 테두리 강조는 쓰지 않아요.
- 아이콘은 Phosphor(`@phosphor-icons/core`) 한 벌만. 화면 조작 아이콘은 regular, 설명 도식은 duotone(타일 54px, 모서리 14px). `components/Icon.tsx`가 빌드 때 SVG를 읽어 인라인으로 그려요.

## Components

- **SiteHeader** (`components/SiteHeader.tsx`): 사이트 이름(`lib/site.ts` SITE_NAME, 처음 화면 링크), `chapter` 속성으로 받는 장 이름(없으면 비움), '내 AI' 알약(점 + AI 이름 + caret-down 아이콘, 미선택이면 회색 점과 '아직 안 골랐어요'), '바꾸기' 글자 버튼, '의견 보내기' 링크. 알약·바꾸기·의견은 이번 단계에서 자리만 있어요(시트·저장은 4단계). 알약 hover는 테두리가 코발트로.
- **PageFrame** (`components/PageFrame.tsx`): 머리 + 3단 틀 + 하단 탭을 묶어요. `toc`·`rail` 칸이 비어도 열 폭을 지켜 종이 위치가 흔들리지 않아요. '본문으로 바로 가요' 건너뛰기 링크를 맨 앞에 둬요.
- **BottomTabs** (`components/BottomTabs.tsx`): 모바일 전용. 현재 탭은 `aria-current`로 먹색, 나머지는 faint. 아직 없는 화면은 링크가 아닌 표시만.
- **3줄 요약(.sum)**: spot-soft 면, 코발트 제목 14px, 번호 표시도 코발트.
- **알아두기(.note)**: 미색 면, 황토 제목.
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
