# 오케스트레이터 운영 매뉴얼

이 저장소는 [ai-orchestrator](https://github.com/jonghee1998/ai-orchestrator) 엔진을 그대로 씁니다. 운영 방법(계획 Issue, `orch:go`, ON/OFF, 승인, 멈췄을 때)은 원본 매뉴얼을 따릅니다: https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md

이 저장소만의 차이: 공개 저장소라 실데이터 금지(CLAUDE.md), CI `db` 잡(CI 안 PostgreSQL에 `db/migrations` 적용 후 `npm run test:db`, 운영 DB 접근 없음), CI에 개인정보 검사(`scripts/orch/pii-scan.mjs`), 사용량 측정·아이디어함은 ai-orchestrator에서만 합니다.

## 자동 모드 (`ORCH_AUTO`)

상황판(ai-orchestrator) AI 팀 탭의 **자동 모드** 스위치로 켜고 끕니다. 켜면 계획 감사 OK → 바로 시작, 수정 필요 → PM(Claude)이 자동 반영(마지막 라운드는 반영 뒤 바로 시작), 최종 PR → 위험 등급과 상관없이 CI 통과 후 자동 반영입니다. 자세한 규칙은 [ai-orchestrator 매뉴얼 5장 '자동 모드'](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#자동-모드-orch_auto-상황판-ai-팀-탭-스위치)를 따릅니다.

## Codex 개발 대체 (`ORCH_CODEX_DEV`)

상황판 AI 팀 탭 **Codex 개발 대체** 스위치(기본 on). Claude 사용량 한도면 기다리지 않고 Codex가 같은 스텝의 구현·수정과 계획 작성(PM)을 이어서 합니다. Codex가 만든 스텝은 한도가 풀리면 Claude가 검수합니다. 같은 스텝이 2번 떨어지면 Codex가 근본 원인을 먼저 분석합니다. 자세한 내용은 [ai-orchestrator 매뉴얼 6장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#6-멈췄을-때).

## 이 저장소 설정

공통 설정(엔진 Secrets·스위치 Variables·상황판)은 [허브 매뉴얼 8장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#8-처음-한-번-설정-저장소마다) 표를 따릅니다. 아래는 이 저장소에서 쓰는 이름 전체입니다(값은 쓰지 않음). CI `doc-sync`가 코드·워크플로가 읽는 이름이 이 표에 모두 있는지 확인합니다. 구조 변경 규칙은 `docs/impact-map.json`과 [허브 매뉴얼 11장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#11-구조정책-변경은-하나의-작업).

| 이름 | 종류 · 설정 위치 | 쓰는 곳 | 없거나 틀리면 |
| --- | --- | --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN`·`BOT_PAT`·`CODEX_AUTH_KEY` | Secret · 이 저장소 | 엔진 | 허브 8장 |
| `NTFY_TOPIC` | Secret · 선택(쓰지 않음) | 엔진 알림 | 알림 생략 |
| `ORCH_SONNET`·`ORCH_OPUS`·`ORCH_FABLE`·`ORCH_CODEX`·`ORCH_PAUSED`·`ORCH_CODEX_DEV`·`ORCH_AUTO`·`ORCH_WINDOW`·`ORCH_DAILY_PLANS` | Variable · 이 저장소(상황판 스위치가 씀) | 엔진 | 허브 4장 기본값 |

| `DATABASE_URL` | Vercel(Neon Marketplace 연결 시 자동) · 서버 비밀 — 미확인(진행 단계 5에서 연결) | 계정·세션·진도 저장 | 로그인·진도 저장 실패 |
| `ADMIN_LOGIN_IDS` | Vercel · 서버(쉼표로 구분한 관리자 아이디) — 미확인 | `/admin` 접근 판정 | 관리자 화면 막힘 |

배포는 Vercel 프로젝트 `ai-teaching`의 Git 연결(미확인 — 진행 단계 5에서 연결).

## DB 마이그레이션과 학습 기록 API

- 마이그레이션은 `db/migrations/*.sql`을 **이름순**으로 적용합니다: `001_accounts.sql`(계정·세션·진도·퀴즈 표) → `002_learner.sql`(학습 기록: `quiz_results.client_id`와 `UNIQUE(user_id, client_id)`, `profiles.progress_epoch`(int, 기본 0)·`profiles.started_at`, 새 표 `progress_visits`(방문 ID별 첫 판정값, 레슨당 최근 20개)·`import_receipts`(이관 묶음 영수증)). 이미 적용한 파일은 고치지 않고 새 번호 파일을 더합니다. CI `db` 잡은 임시 DB에만 적용하고, 운영 Neon 적용 순서는 `docs/PM_HANDOFF.md` '계정 기능 공개 전 절차'를 따릅니다(검증 환경 적용·확인 → 운영 Neon 적용 → 적용 기록 → 그 다음 PR 반영).
- 학습 기록 API `app/api/me/**`(profile GET·PUT, progress GET·POST, quiz GET·POST, import POST)는 계정 API와 같은 `lib/auth/http.ts` 관문(같은 출처 403·JSON만 415·본문 상한 413·모든 응답 no-store)을 쓰고, 사용자는 세션 쿠키로만 정합니다. 이관만 본문 상한 64 KiB(`guardMutation(req, { maxBytes })`), 나머지는 기본 8 KiB입니다.
- **세션 티켓 계약**: `lib/auth/ticket.ts`가 지금 세션의 token_hash에서 `'ticket:'` 접두로 SHA-256한 값을 만듭니다(DB에 저장 안 함). profile GET이 `sessionTicket`으로 돌려주고, `/api/me`의 모든 쓰기는 본문 `ticket`이 필수입니다. 지금 쿠키 세션의 티켓과 다르면 409 `{error:'account_mismatch'}`로 아무것도 쓰지 않습니다.
- 진도·퀴즈·이관 쓰기는 `lib/learner-db.ts withProgressLock`(프로필 행 `FOR UPDATE` + `progress_epoch` 비교) 안에서만 씁니다. 옛 epoch면 409 `{error:'epoch_mismatch', progressEpoch}`.
- **로그인·가입·복구 직후 이관(04b Step 2)**: `app/login/LoginForm.tsx`(200)·`app/signup/SignupForm.tsx`(201)·`app/recover/RecoverForm.tsx`(200)는 응답을 받은 자리에서 어떤 await보다 먼저 `startAuthImport(res.body)`(`lib/learner-sync.ts`)를 불러 응답 `user.loginId`로 브라우저 기록의 소유자를 고정합니다. 다른 계정의 대기 스냅샷이 있으면 이어받지 않고 지웁니다. 이관은 profile GET의 loginId가 소유자와 같을 때만 그 `sessionTicket`으로 보내고, 로그인은 `IMPORT_WAIT_MS`(3초)까지만 기다린 뒤 그대로 이동합니다(가입·복구는 복구 코드 화면 그대로, '확인했어요' 뒤 이동). 남은 묶음은 다음 페이지 로드에서 레이아웃의 `components/ImportRetry.tsx`가 재시도합니다. 로그아웃·탈퇴가 200이면 이동 전에 브라우저 학습 기록을 지웁니다(`signOutAndClear`). 인증 API의 응답 구조는 바꾸지 않았습니다.
- 계정 기록 이관·초기화가 들어가는 실행은 `auto_merge: false`이고, 운영자가 `ORCH_AUTO`를 끈 상태로 최종 PR을 직접 검토합니다(자동 모드는 auto_merge:false를 무시함).
