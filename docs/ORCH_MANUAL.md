# 오케스트레이터 운영 매뉴얼

이 저장소는 [ai-orchestrator](https://github.com/jonghee1998/ai-orchestrator) 엔진을 그대로 씁니다. 운영 방법(계획 Issue, `orch:go`, ON/OFF, 승인, 멈췄을 때)은 원본 매뉴얼을 따릅니다: https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md

엔진 2.9.1(2026-12-04): 일반 Claude 수정 작업은 `orch-usage` 대기열 밖에서 돌아 병렬 계획끼리 취소되지 않아요(허브 #411·#416). 이 저장소만의 차이: 공개 저장소라 실데이터 금지(CLAUDE.md), CI `db` 잡(CI 안 PostgreSQL에 `db/migrations` 적용 후 `npm run test:db`, 운영 DB 접근 없음), CI에 개인정보 검사(`scripts/orch/pii-scan.mjs`), 사용량 측정·아이디어함은 ai-orchestrator에서만 합니다.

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
| `ADMIN_LOGIN_IDS` | Vercel · 서버(쉼표로 구분한 관리자 아이디) — 미확인. 발급 스크립트를 돌리는 운영자 컴퓨터에도 같은 값 | `/admin`·관리자 API 접근 판정(`lib/admin.ts` — 이 목록에 있고 `users.admin_issued_at`이 채워진 계정만 관리자), 공개 가입 예약(`app/api/auth/signup` — 목록의 아이디는 금칙어와 같은 문구로 거부), 운영자 발급 스크립트 `scripts/admin-account.mjs`(목록에 있는 아이디만 발급) | 아무도 관리자가 아님(관리자 화면·API 404), 가입 예약 없음 |

배포는 Vercel 프로젝트 `ai-teaching`의 Git 연결(미확인 — 진행 단계 5에서 연결).

## DB 마이그레이션과 학습 기록 API

- 마이그레이션은 `db/migrations/*.sql`을 **이름순**으로 적용합니다: `001_accounts.sql`(계정·세션·진도·퀴즈 표) → `002_admin_issued.sql`(`users.admin_issued_at` timestamptz 널 허용 — 발급 스크립트만 채움) → `002_learner.sql`(학습 기록: `quiz_results.client_id`와 `UNIQUE(user_id, client_id)`, `profiles.progress_epoch`(int, 기본 0)·`profiles.started_at`, 새 표 `progress_visits`(방문 ID별 첫 판정값, 레슨당 최근 20개)·`import_receipts`(이관 묶음 영수증)). 이미 적용한 파일은 고치지 않고 새 번호 파일을 더합니다. CI `db` 잡은 임시 DB에만 적용하고, 운영 Neon 적용 순서는 `docs/PM_HANDOFF.md` '계정 기능 공개 전 절차'를 따릅니다(검증 환경 적용·확인 → 운영 Neon 적용 → 적용 기록 → 그 다음 PR 반영).
- 학습 기록 API `app/api/me/**`(profile GET·PUT, progress GET·POST, progress/reset POST, quiz GET·POST, import POST)는 계정 API와 같은 `lib/auth/http.ts` 관문(같은 출처 403·JSON만 415·본문 상한 413·모든 응답 no-store)을 쓰고, 사용자는 세션 쿠키로만 정합니다. 이관만 본문 상한 64 KiB(`guardMutation(req, { maxBytes })`), 나머지는 기본 8 KiB입니다.
- 의견 보내기 API `POST /api/feedback`(로그인 없이 가능)도 같은 관문(본문 상한 16 KiB)을 씁니다. 검사 규칙과 시도 제한 키는 `lib/feedback.ts`(`fb:ip:<주소>`·로그인 시 `fb:user:<id>`·주소 없는 익명은 `fb:noaddr`, 10분 10회 — 계정용 `id:`·`ip:` 키와 분리)이고, 응답은 201 `{ ok: true }`만입니다. 레슨 ID·AI 목록을 읽으려고 `next.config.ts` outputFileTracingIncludes에 `/api/feedback`도 넣었습니다. 탈퇴 때 지우는 시도 기록은 `id:<아이디>`뿐이라 `fb:` 기록은 기록 후 24시간이 지난 뒤 다음 시도 때 정리됩니다(개인정보 문구 `lib/legal-text.ts`와 같음).
- **세션 티켓 계약**: `lib/auth/ticket.ts`가 지금 세션의 token_hash에서 `'ticket:'` 접두로 SHA-256한 값을 만듭니다(DB에 저장 안 함). profile GET이 `sessionTicket`으로 돌려주고, `/api/me`의 모든 쓰기는 본문 `ticket`이 필수입니다. 지금 쿠키 세션의 티켓과 다르면 409 `{error:'account_mismatch'}`로 아무것도 쓰지 않습니다.
- **로그인 직후 이관(2단계)**: 로그인(`app/login/LoginForm.tsx` 200)·가입(`app/signup/SignupForm.tsx` 201)·복구(`app/recover/RecoverForm.tsx` 200) 응답을 받으면 어떤 await보다 먼저 `lib/learner-actions.ts finishAuth`가 응답의 `user.loginId`로 브라우저 기록의 소유자를 고정합니다. 대기 스냅샷의 소유자가 다른 계정이면 남은 미이관 기록과 스냅샷을 지우고 이관하지 않습니다. 이관은 3초까지만 기다리고 그대로 이동하며(가입·복구는 복구 코드 화면을 그대로 보여 주고 '확인했어요' 뒤 이동), 남은 묶음은 다음 페이지 로드(`components/ImportResume.tsx`)에서 같은 계정일 때만 새 세션 티켓으로 다시 보냅니다. 로그아웃·탈퇴는 200을 받은 뒤에만 브라우저 학습 기록을 지웁니다. 응답 구조(`{user:{loginId, displayName}}`, 가입·복구는 `recoveryCode`도)는 그대로입니다.
- 진도·퀴즈·이관 쓰기는 `lib/learner-db.ts withProgressLock`(프로필 행 `FOR UPDATE` + `progress_epoch` 비교) 안에서만 씁니다. 옛 epoch면 409 `{error:'epoch_mismatch', progressEpoch}`.
- **진도 처음부터 다시(7단계)**: `POST /api/me/progress/reset` 본문 `{confirm:true, ticket}`(같은 출처·JSON·no-store, 다른 세션 ticket이면 409 account_mismatch, confirm이 true가 아니면 400). 회원 탈퇴(`DELETE /api/auth/me`)와 별개 계약입니다. `lib/learner-db.ts resetProgress`가 한 트랜잭션에서 잠금 계약과 같은 순서로 ① 빈 프로필 행 보장 ② 프로필 행 `FOR UPDATE` ③ 세션 소유자의 `progress`·`quiz_results`·`progress_visits` 삭제 ④ `progress_epoch+1`, `started_at := NULL` ⑤ 커밋하고 `{progressEpoch, startedAt:null}`을 돌려줍니다. 프로필(수준·내 AI)과 이관 영수증은 그대로입니다. 겹친 옛 쓰기는 잠금에서 기다렸다가 409가 됩니다. 새 마이그레이션은 없습니다(002의 열·표를 씀). 화면은 /me 진도 칸(`components/MeProgress.tsx`): 확인 상자 → 대기 쓰기 중지(ServerStore 세대 올림) → reset → `clearLearnerBrowserData()` → 다시 읽기. reset의 ticket은 확인하는 순간 새로 읽지 않고, 진도 칸이 진도를 읽을 때(앞뒤 profile GET이 같은 주인일 때만) 받아 둔 주인의 티켓을 씁니다 — 다른 탭에서 계정이 바뀐 뒤 확인하면 409 account_mismatch로 아무것도 지우지 않습니다. 내 AI 구성 칸은 상단 시트 저장(공유 설정 저장소 알림) 뒤 다시 읽습니다.
- **관리자 판정·가드(`lib/admin.ts`)**: 관리자는 ① `ADMIN_LOGIN_IDS`(쉼표 구분, `normalizeLoginId` 후 `LOGIN_ID_RE`에 맞는 값만, 없거나 비면 아무도 아님)에 든 아이디이고 ② 그 계정의 `users.admin_issued_at`이 채워져 있을 때만입니다(`isAdminSession`). 공개 가입으로 먼저 만든 일반 계정의 아이디를 목록에 넣어도 관리자가 되지 않습니다. /admin 페이지는 `requireAdminPage()`(아니면 `notFound()`), 관리자 API는 `requireAdminRequest(req)`(아니면 404 no-store)를 데이터 조회·DB 쓰기 전에 매 요청 부릅니다. 가드는 읽기 전용 `readAdminSession`(SELECT만, `expires_at > now()`)을 써서 DB에 쓰지 않고, 만료 세션 행도 지우지 않습니다(정리는 `/api/auth/me` 등 기존 계정 경로). 경로 목록은 `ADMIN_ROUTES` 한 곳(메서드·경로 패턴·경로 변수 설명·요청 형식·관리자 기대 결과, 이후 스텝이 추가).
- **관리 화면과 `/api/auth/me`의 admin(run #91 Step 4)**: `GET /api/auth/me`는 쿠키 없음이면 DB에 닿지 않고 200 `{ user: null }`, 무효·만료 세션이면 200 `{ user: null }` + 쿠키 삭제 `Set-Cookie`(기존 계약 그대로, 화면 검사 `isLoggedOutMe`가 기대)이고, 유효한 세션일 때만 `{ user, admin }`입니다 — `admin`은 서버가 `isAdminSession`으로 판정해 발급된 관리자만 `true`, 그 밖은 `false`(목록에 없는 아이디는 추가 조회 없음). 상단 바 '관리' 링크는 `components/AccountLink.tsx`가 이 값으로 브라우저에서 그리고(`lib/account-flow.ts adminLinkView`), `SiteHeader`는 세션을 읽지 않습니다(정적 생성 유지). 관리 화면은 `app/admin`(dynamic): `/admin`(가입자 탭)·`/admin/feedback`(피드백 탭). 페이지는 `requireAdminPage()`를 먼저 부르고(레이아웃만 믿지 않음) 페이지 전용 로더(`lib/admin-pages.ts` `loadAdminHome`·`loadAdminFeedback`, cookie 헤더)를 부르며, 로더는 `findAdminSession`(readAdminSession + isAdminSession)을 통과해야만 데이터를 읽고 아니면 `null` → `notFound()`입니다. 관리 화면 페이지를 더하면 `ADMIN_ROUTES`에 GET 페이지 항목과 `ADMIN_PAGE_LOADERS`에 로더를 함께 더합니다(`tests/admin-pages.test.mjs`가 확인). 관리 화면은 CI 화면 검사(DB 없음)로 못 찍으므로 `npm run build && npm run screens:admin`(가짜 데이터 렌더, 두 크기 × 네 화면 = 8장)으로 확인합니다.
- **가입자 목록·진도 상세(run #91 Step 5, 읽기만)**: `/admin`은 가입자 목록(이름·아이디·가입일·수준·마지막 본 레슨·완료 수, 가입일 최신순), `/admin/users/[id]`는 한 가입자의 레슨별 seen/done 시각·퀴즈 정답률·멈춘 레슨입니다. 조회는 `lib/admin-progress.ts`(서버 전용, SELECT만, `password_hash`·`recovery_hash`를 고르지 않음 — `tests/admin-progress.test.mjs`가 확인), 집계 규칙은 `lib/admin-progress-calc.ts`(순수 함수): 마지막 본 레슨 = `seen_at`이 가장 늦은 레슨(같으면 lesson_id 문자열 순), 완료 수 = `done_at` 있는 레슨 수, 퀴즈 정답률 = 레슨마다 가장 최근 시도(`at`이 가장 늦은 행, 같으면 client_id 큰 쪽)의 correct/total, 전체 = 레슨별 최근 시도 합, 멈춘 레슨 = 본 적 있고 안 끝낸 레슨 중 `seen_at`이 가장 이른 것. '가장 오래 머문 레슨'은 체류 시간이 기록에 없어 보류(화면에 없음). 시각은 한국 시간으로 보여요. 상세 로더는 `loadAdminUser(cookie, id)`이고 `ADMIN_PAGE_LOADERS`는 `(cookie, params)`로 경로 변수를 받습니다.
- **관리자 계정 발급(운영자 컴퓨터에서만)**: `DATABASE_URL`·`ADMIN_LOGIN_IDS`를 운영자 셸에 주고 `npm run admin-account -- <아이디>`. 아이디가 `ADMIN_LOGIN_IDS`에 있어야 하고, 계정이 없으면 만들고 `admin_issued_at=now()`(무작위 비밀번호·복구 코드는 scrypt 해시만 저장, 평문은 그 터미널에 한 번만 출력 — 옮겨 적고 로그인 뒤 /me에서 비밀번호를 바꿈). 같은 아이디의 **일반 계정이 이미 있으면 아무것도 바꾸지 않고 거부**합니다 — 그 아이디를 `ADMIN_LOGIN_IDS`에서 빼고 새 아이디를 골라 목록(Vercel·운영자 셸 둘 다)을 고친 뒤 다시 실행합니다(일반 계정 승격 옵션 없음). 이미 발급된 관리자는 `--reset`일 때만 비밀번호·복구 코드를 새로 만들고 그 계정 세션을 모두 지웁니다(한 트랜잭션). 탈퇴한 관리자 아이디는 공개 가입으로 다시 만들 수 없고 이 스크립트로만 재발급합니다. 출력된 값은 저장소·이슈·로그·SUMMARY에 남기지 않습니다.
- 계정 기록 이관·초기화가 들어가는 실행은 `auto_merge: false`이고, 운영자가 `ORCH_AUTO`를 끈 상태로 최종 PR을 직접 검토합니다(자동 모드는 auto_merge:false를 무시함).
