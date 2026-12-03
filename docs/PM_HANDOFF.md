# PM 인수인계

_마지막 갱신: 2026-12-04 (1단계 설정 대부분 완료, Claude 토큰 대기)_

## 현재 상태
- 새 프로젝트 절차(허브 `docs/NEW_PROJECT.md`) 1단계 진행 중. 엔진 2.9.0·CI(test·pii·screens)·문서 묶음·로드맵·아키텍처를 첫 커밋으로 넣었다.
- 앱은 임시 첫 화면(`app/page.tsx`)만 있다.
- 1단계 사람 몫 완료(2026-12-04 새벽): `BOT_PAT`(ai-teaching 전용 새 토큰)·`CODEX_AUTH_KEY`·codex-login, 외부 PR 승인, main 보호 규칙(test·pii), 상황판 `ORCH_REPOS` 등록·Orch-dashboard 토큰 권한, Codex 코드리뷰. `orch:*` 라벨은 PM이 만듦. 허브 등록부 PR #405 반영.
- **남은 것: `CLAUDE_CODE_OAUTH_TOKEN`(사용자가 아침에 PC에서 등록)**. 그 뒤 연결 판정(작은 테스트 계획 완주 + 스위치 제어).

## 결정한 것
- 2026-12-04: 공개 저장소. 나중에 일반 공개할 수 있게 설계.
- 게임(롤) 테마 없이 일상 비유로 설명.
- 첫 화면에서 쓰는 AI 선택: ChatGPT·Claude·Gemini·안 써봄 4개. 개념은 공통, 실습 안내는 AI별.
- 커리큘럼 10개 모듈(서버·LLM·프롬프트·개발 지도·MCP·하네스·Codex 원리·만들기·자동화·졸업) — `docs/PROJECT_PLAN.md`.
- 2026-12-04: 화면은 데스크톱 웹·모바일 둘 다 설계(한쪽 축소판 아님), 화면 테스트도 두 크기.
- 2026-12-04: 첫 설문 = 쓰는 AI(복수 선택) + AI별 요금제, 설정에서 수정 가능. 실습마다 최소 요금제·사용량 부담 표시와 무료 대안. 6모듈에 플러그인·스킬 설치 포함.
- DB 없이 시작(레슨은 파일, 진도는 브라우저). 유료 AI API 없음, 채점은 복붙 프롬프트.

## 장애·원인
- 2026-12-04: main 첫 push의 ci(test·pii) 실패 → 원인: 루트 커밋이라 비교 기준(HEAD~1·before)이 없음. 조치 없음(이후 PR부터 정상).

## 다음 할 일
1. 사용자가 `CLAUDE_CODE_OAUTH_TOKEN` 등록(2026-12-04 아침 예정) → `docs/plans/01-connection-test.md`를 계획 Issue로 게시해 연결 판정 2번(실행) → 스위치 제어(3번) 확인 → 허브 `docs/projects.json` `connection` 기록.
2. 2단계: 상황판 프로젝트 카드에 인프라·진행 단계가 보이는지 사용자 확인.
3. 3단계: 구조 탭에서 사용자 "확인" 받기(확인 전 작업 계획 게시 금지).
4. 4단계: `docs/plans/02-lesson-format.md` → `03-design.md` 순서로 게시. 초안 목록은 `docs/plans/README.md`.
