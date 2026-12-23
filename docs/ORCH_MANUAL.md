# 오케스트레이터 운영 매뉴얼

이 저장소는 [ai-orchestrator](https://github.com/jonghee1998/ai-orchestrator) 엔진을 그대로 씁니다. 운영 방법(계획 Issue, `orch:go`, ON/OFF, 승인, 멈췄을 때)은 원본 매뉴얼을 따릅니다: https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md

엔진 전환(2026-12-11, 허브 엔진 2.23.2): 옛 엔진 복사본 `scripts/orch/`를 지우고 허브 엔진을 `@engine-stable` 호출 파일로 부릅니다(허브 카나리를 통과한 엔진만 옵니다). CI의 `doc-sync`·`pii-scan`·`screens-needed`는 허브 엔진 액션으로 받습니다. 화면 파일 경로는 `docs/impact-map.json` `uiPaths`(바꾼 스텝은 impeccable 필수, 엔진 2.20.0), 화면과 무관한 경로는 `screensSkipPaths`(그것만 바뀐 PR은 화면 테스트를 건너뜀, 엔진 2.18.0). 동시 실행은 엔진 기본 2라 이 저장소에 변수를 넣지 않습니다(끄려면 Variable `ORCH_PARALLEL`=1, 엔진 2.23.3 — 허브 매뉴얼 8장). 토큰 점검은 순찰이 함(엔진 2.23.2).

CI 화면 검사는 2026-12-19부터 크기마다 따로 돕니다: `screens-part` 잡이 matrix `size: [desktop, mobile]`로 두 개 동시에 뜨고, 각 잡은 `SCREENS_SIZES`(`scripts/screens/checks.mjs sizesFor`)로 그 크기만 봅니다. 필수 검사 이름 `screens`는 두 잡이 모두 통과해야 통과하는 모으는 잡이라 저장소 설정은 그대로입니다. 스크린샷 묶음은 `screens-desktop`·`screens-mobile`. 전체 검사(main으로 가는 PR) 잡 시간은 6분 37초 → 5분 14초(PR #308 측정, 크기마다 화면 검사 약 3분 30초 + 준비 1분). 레슨 전체 실습 블록 순회(크기마다 약 1분 15초)가 여전히 가장 깁니다. 테스트 `tests/screens-sizes.test.mjs`가 모르는 크기 이름·두 크기 합·CI 모양을 지킵니다.

CI `screens` 잡의 스크린샷 업로드(`actions/upload-artifact@v4`)는 `.screens/`가 숨김 폴더라 `include-hidden-files: true`가 있어야 남습니다(빠지면 "No files were found"로 사진 0장, 2026-12-18 고침, 허브 엔진 2.104.1 — 허브 설정 점검 6번이 빠지면 알려 줌).

화면 검사용 브라우저 설치(2026-12-23, 허브 엔진 2.170.0): `screens-part` 잡의 "Playwright 브라우저 설치" 단계는 엔진 공통 `$RUNNER_TEMP/orch/pw-install.sh chromium webkit`을 씁니다. 6분에 끊고, 끊긴 설치가 남긴 apt-get·dpkg를 정리한 뒤 한 번 더 깔고, 두 번째도 안 되면 잡이 실패합니다(사파리 사진 검사는 건너뛰지 않음). 단계 제한 16분, 잡 제한 25분. 엔진이 그 전 판이면 예전 명령(`npx playwright install --with-deps chromium webkit`)으로 깝니다. 전에는 시간 제한·다시 깔기가 없어 설치가 멈추면 잡 20분을 다 쓰고 실패했습니다.

화면 검사 시스템 패키지 보관(2026-12-23, 허브 엔진 2.178.0): 설치 앞에서 `actions/cache`로 `~/.orch-apt`를 열고(열쇠 `orch-apt-<ImageOS>-<ImageVersion>-<arch>-wk-<package-lock 해시>`, 같은 이미지 보관본도 꺼냄, 실패해도 계속) 설치 단계에 `PW_APT_CACHE: ~/.orch-apt`를 넘깁니다. `pw-install.sh`가 보관한 .deb를 넣고 설치가 되면 받은 .deb를 모읍니다. 계기: 퀀트 #671 화면 검사가 미러 약 100KB/s로 webkit용 140MB를 두 번 다 못 받아 실패. 엔진이 2.178.0 전이면 이 env는 무시됩니다. 지키는 테스트: 허브 `scripts/orch/pw-install.test.mjs`.

엔진 2.9.1(2026-12-04): 일반 Claude 수정 작업은 `orch-usage` 대기열 밖에서 돌아 병렬 계획끼리 취소되지 않아요(허브 #411·#416). 이 저장소만의 차이: 공개 저장소라 실데이터 금지(CLAUDE.md), CI `db` 잡(CI 안 PostgreSQL에 `db/migrations` 적용 후 `npm run test:db`, 운영 DB 접근 없음), CI에 개인정보 검사(허브 엔진 `pii-scan`), 사용량 측정·아이디어함은 ai-orchestrator에서만 합니다.

엔진 2.15.1(2026-12-11): 선행 계획을 기다리던(`orch:wait`) 계획을 취소하면 취소 상태를 남겨, 그 계획을 `after`로 기다리던 계획이 바로 시작합니다. 취소했던 계획에 `orch:go`를 다시 붙이면 처음 시작과 똑같이 선행 계획 확인과 대기 순서를 거칩니다.

엔진 2.15.0(2026-12-11): 대체 검수가 판정 없이 끝나면 한 번 자동으로 다시 요청하고(일시정지·작업 시간대 밖이면 기다림), 재개(`orch:go`) 뒤에는 이번 요청 이후의 판정만 읽어 예전 오류로 바로 다시 멈추지 않습니다. 자동 모드에서 새 계획은 저장소마다 하나씩 시작합니다(저장소 잠금 `refs/orch-lock/start`). 검수 워크플로가 엔진을 깨울 때 실행 번호(`review_run`)를 넘겨, 오래된 실패 알림은 무시합니다. 자세한 내용은 [허브 매뉴얼](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md)의 '대체 검수가 판정 없이 끝났을 때'.

## 자동 모드 (`ORCH_AUTO`)

상황판(ai-orchestrator) AI 팀 탭의 **자동 모드** 스위치로 켜고 끕니다. 켜면 계획 감사 OK → 바로 시작, 수정 필요 → PM(Claude)이 자동 반영(마지막 라운드는 반영 뒤 바로 시작), 최종 PR → 위험 등급과 상관없이 CI 통과 후 자동 반영입니다. 자세한 규칙은 [ai-orchestrator 매뉴얼 5장 '자동 모드'](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#자동-모드-orch_auto-상황판-ai-팀-탭-스위치)를 따릅니다.

## Codex 개발 대체 (`ORCH_CODEX_DEV`)

상황판 AI 팀 탭 **Codex 개발 대체** 스위치(기본 on). Claude 사용량 한도면 기다리지 않고 Codex가 같은 스텝의 구현·수정과 계획 작성(PM)을 이어서 합니다. Codex가 만든 스텝은 한도가 풀리면 Claude가 검수합니다. 같은 스텝이 2번 떨어지면 Codex가 근본 원인을 먼저 분석합니다. 자세한 내용은 [ai-orchestrator 매뉴얼 6장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#6-멈췄을-때).

## 이 저장소 설정

공통 설정(엔진 Secrets·스위치 Variables·상황판)은 [허브 매뉴얼 8장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#8-처음-한-번-설정-저장소마다) 표를 따릅니다. 아래는 이 저장소에서 쓰는 이름 전체입니다(값은 쓰지 않음). CI `doc-sync`가 코드·워크플로가 읽는 이름이 이 표에 모두 있는지 확인합니다. 구조 변경 규칙은 `docs/impact-map.json`과 [허브 매뉴얼 11장](https://github.com/jonghee1998/ai-orchestrator/blob/main/docs/ORCH_MANUAL.md#11-구조정책-변경은-하나의-작업).

| 이름 | 종류 · 설정 위치 | 쓰는 곳 | 없거나 틀리면 |
| --- | --- | --- | --- |
| `CLAUDE_CODE_OAUTH_TOKEN`·`BOT_PAT`·`CODEX_AUTH_KEY` | Secret · 이 저장소 | 엔진 | 허브 8장 |
| `ORCH_SONNET`·`ORCH_OPUS`·`ORCH_FABLE`·`ORCH_CODEX`·`ORCH_PAUSED`·`ORCH_CODEX_DEV`·`ORCH_AUTO`·`ORCH_WINDOW`·`ORCH_DAILY_PLANS` | Variable · 이 저장소(상황판 스위치가 씀) | 엔진 | 허브 4장 기본값 |
| `ORCH_PARALLEL` | Variable · 선택(넣지 않음 — 엔진 기본 2, 끄려면 1) | 엔진(동시 실행 스텝 수) | 허브 8장 |
| `PW_APT_CACHE` | 워크플로 env · `.github/workflows/ci.yml` screens 잡 "Playwright 브라우저 설치" 단계(값 `~/.orch-apt`, 바로 앞 "시스템 패키지 보관함" 단계의 `actions/cache`가 보관) | 엔진 `pw-install.sh`(허브 엔진 2.178.0, 브라우저용 시스템 패키지 .deb 보관) | 없거나 엔진이 2.178.0 전이면 매번 미러에서 받음(미러가 느리면 화면 검사가 실패할 수 있음) |

| `DATABASE_URL` | Vercel(Neon Marketplace 연결 시 자동) · 서버 비밀 — 미확인(진행 단계 5에서 연결) | 계정·세션·진도 저장, `lib/save-availability.ts`(로그인·가입·복구·내 정보 화면의 연결 여부 판정), `scripts/content-check.mjs`(`npm run content:check` 레슨별 피드백 수 — 실행하는 곳에 있을 때만 읽기) | 없으면 로그인·가입·복구·내 정보 화면이 '지금은 저장 기능을 준비 중이에요' 안내로 바뀜(레슨 열람·브라우저 저장은 그대로). 틀리면 로그인·진도 저장 실패 |
| `ADMIN_LOGIN_IDS` | Vercel · 서버(쉼표로 구분한 관리자 아이디) — 미확인. 발급 스크립트를 돌리는 운영자 컴퓨터에도 같은 값 | `/admin`·관리자 API 접근 판정(`lib/admin.ts` — 이 목록에 있고 `users.admin_issued_at`이 채워진 계정만 관리자), 공개 가입 예약(`app/api/auth/signup` — 목록의 아이디는 금칙어와 같은 문구로 거부), 운영자 발급 스크립트 `scripts/admin-account.mjs`(목록에 있는 아이디만 발급) | 아무도 관리자가 아님(관리자 화면·API 404), 가입 예약 없음 |
| `GITHUB_BASE_REF`·`SCREENS_FULL` | `GITHUB_BASE_REF`: GitHub Actions가 pull_request 이벤트에서 자동으로 줌(직접 설정 안 함). `SCREENS_FULL`: 선택, `1`이면 전체 검사(직접 설정할 때만) | `scripts/screens/scope.mjs resolveScope` ← `scripts/screens/run.mjs` 시작(`npm run screens`, CI screens 잡) — 화면 검사 범위(스텝 PR은 바뀐 화면만, main으로 가는 PR은 전체). 아래 '화면 검사 범위' 절 | 비었거나 `main`이거나 git 비교가 실패하면 전체 검사(안전 쪽) |
| `SCREENS_SIZES` | 선택, 쉼표로 크기 이름(`desktop`·`mobile`). CI screens-part 잡이 matrix 값으로 넣음 | `scripts/screens/checks.mjs sizesFor` ← 화면 검사 전체(`SIZES`) — 그 크기만 검사 | 없으면 모든 크기, 모르는 이름이면 멈춤 |
| `SCREENS_PART` | 선택, `pages` 또는 `lessons`(직접 설정할 때만, 이후 CI screens-part 잡이 matrix 값으로 넣을 예정) | `scripts/screens/scope.mjs partFor` ← `scripts/screens/run.mjs` main·`scripts/screens/admin-frame.mjs` — 화면 검사를 두 몫으로 나눠 그 몫만 검사. 아래 '화면 검사 범위' 절 | 없거나 빈 값이면 전부, 모르는 값이면 멈춤. `--quality`는 몫과 상관없음 |
| `SCREENS_WORKERS` | 선택, 1 이상 정수(직접 설정할 때만) | `scripts/screens/checks.mjs lessonWorkers` ← `scripts/screens/run.mjs` checkAllLessons — 레슨 전체 실습 블록 순회를 몇 갈래로 동시에 돌지 | 없거나 이상한 값이면 CPU 수(최대 4) |
| `VERCEL_PROJECT_PRODUCTION_URL` | Vercel 시스템 변수(자동, 직접 설정 안 함) · 빌드 | `lib/seo.ts siteOrigin` — 메타 정보 기준 주소(`metadataBase`)·canonical·sitemap·robots의 절대 주소 | 배포별 주소(`VERCEL_URL`) → `http://localhost:3000` 순서로 대신 씀(공유 미리보기·사이트맵 주소가 운영 도메인이 아니게 됨) |

배포는 Vercel 프로젝트 `ai-teaching`의 Git 연결(미확인 — 진행 단계 5에서 연결). 연결·환경변수·운영 공개 순서는 [docs/DEPLOY.md](DEPLOY.md)를 따릅니다.

아이콘(`components/Icon.tsx`)은 서버에서 `@phosphor-icons/core` SVG 파일을 읽으므로, 쓰는 굵기(regular·duotone·bold·light·fill — fill은 하단 탭의 지금 탭 표시, run #131 Step 2)의 폴더를 `next.config.ts` outputFileTracingIncludes에 넣어 배포 묶음에 포함합니다. 새 굵기를 쓰면 이 목록에도 더합니다.

## 화면 검사 범위

**한 줄 요약: 평소(스텝 PR)엔 바뀐 화면만, main으로 갈 때만 전체를 찍어요.**

CI screens 잡(`npm run build && npm run screens`)의 `scripts/screens/run.mjs`는 서버를 띄우기 전에 `scripts/screens/scope.mjs`로 범위를 정하고, 첫 줄에 `[screens] 범위: full|scoped|none — <이유 또는 경로>`를 찍습니다. `npm ci`·Playwright 설치·`npm run build`는 범위와 상관없이 항상 돕니다.

- **full(전체)**: base가 `main`인 최종 PR·채팅 PR, base를 모를 때, `SCREENS_FULL=1`, `scripts/screens/**`를 고친 PR, `docs/impact-map.json`을 고친 PR(화면 검사 건너뛰기 기준 `screensSkipPaths`가 들어 있어서), 바뀐 파일 중 하나라도 공용 파일(`lib/**`·`components/**`·`app/globals.css`·`app/layout.tsx`·API·`app/error.tsx`·`app/not-found.tsx` 등)일 때, git 비교가 실패할 때. 지금까지와 똑같이 전부 검사합니다.
- **scoped(바뀐 화면만)**: 스텝 PR(base `orch/run-<N>`)에서 바뀐 파일이 모두 한 화면에 대응할 때(`app/page.tsx` → `/`, `app/<login·signup·start·about·glossary·progress·recover·privacy·terms>/**` → 그 화면, `app/learn/**` → 검사 목록의 레슨 화면, `content/lessons/<장>/<레슨>.json` → 그 레슨). 실제로는 레슨 JSON·한 페이지 파일 변경 정도입니다.
- **none(찍을 화면 없음)**: `docs/**`(단 `docs/impact-map.json`은 예외로 full)·`tests/**`·`*.md`, 그리고 화면과 무관한 명령줄 스크립트 네 개(`scripts/admin-account.mjs`·`scripts/content-check.mjs`·`scripts/content-check-issue.mjs`·`scripts/lesson-v3-warnings.mjs`)만 바뀌었을 때. 서버를 띄우지 않고 `[screens] 찍을 화면 없음`을 찍고 통과(종료 코드 0)합니다. CI의 `screens-needed`도 `docs/impact-map.json` `screensSkipPaths`에 든 파일만 바뀌면 이 잡 단계를 건너뜁니다.
- 위 네 스크립트는 다른 화면 파일과 함께 바뀌어도 full 이유가 되지 않습니다(scoped 판정에서 무시). 전체 경로가 정확히 같을 때만 무시하므로 `scripts/content-check-extra.mjs` 같은 비슷한 이름은 공용 파일입니다.
- 규칙: 화면과 무관한 새 명령줄 스크립트를 `scripts/`에 만들면 두 곳(`scripts/screens/scope.mjs`의 `IGNORED_CLI_SCRIPTS`, `docs/impact-map.json`의 `screensSkipPaths`)에 같이 넣고, 화면 검사 코드·앱이 가져다 쓰는 스크립트는 넣지 마세요.

scoped일 때 묶음별 동작(`scope.mjs selectChecks` — 표에 없는 새 묶음은 기본으로 켬):

| 묶음 | scoped에서 |
| --- | --- |
| PAGES 순회(두 크기 1280×800·390×844, 항목별 검사 그대로)·첫 화면 요청 수 | 고른 경로에 맞는 PAGES 항목만 |
| 접근성 | 고른 경로에 맞는 PAGES·A11Y_EXTRA_PAGES 경로만 |
| 레슨 HTML 크기·레슨 전체 실습 블록 순회 | 고른 레슨만(없으면 건너뜀) |
| 게이트·로그인 이동·저장 준비 중(두 번째 서버) | `/login`을 고를 때만 |
| `/start` 흐름(수준 진단 등) | `/start`를 고를 때만(PAGES 순회 안) |
| '내 AI' 시트·홈 진도·내용 변경 표시·의견 진입점·위쪽 바·긴 이름 | `/`를 고를 때만 |
| 본문 의견 버튼·오류 화면 fixture(next build 한 번 더·세 번째 서버) | full에서만 |

스크린샷 장수 검사는 고른 묶음 기준(`expectedShotCounts` — 꺼진 묶음 0장, PAGES는 두 크기 × 고른 PAGES 수)이고, full이면 예전 고정값과 같습니다. 로컬에서 전체를 돌리려면 `SCREENS_FULL=1`을 주거나 `GITHUB_BASE_REF` 없이 실행합니다(base가 없으면 전체).

### 몫(`SCREENS_PART`)

화면 검사를 두 몫으로 나눠 돌릴 수 있습니다. `SCREENS_PART`가 없거나 빈 값이면 지금처럼 전부 돌고, `pages`·`lessons` 외의 값은 `scope.mjs partFor`가 던져 검사를 실수로 빼먹지 않게 합니다(`SCREENS_SIZES`와 같은 방식). 범위(full·scoped·none)를 정한 결과에 `applyPart`가 몫을 한 번 더 적용하므로, 두 몫을 합치면 몫 없이 돈 검사와 정확히 같습니다(`tests/screens-part.test.mjs`).

- **`pages` 몫**: 화면별 검사 — PAGES 순회·첫 화면 요청 수·접근성·레슨 HTML 크기·시트·홈 진도·내용 변경 표시·의견 진입점·위쪽 바·긴 이름·게이트·로그인 이동·도식 칸 설명, 사파리 사진(`shootSafari`). 관리 화면 검사(`admin-frame.mjs`)는 이 몫에서 건너뜁니다.
- **`lessons` 몫**: 레슨 전체 실습 블록 순회(`allLessons`), 오류 화면 fixture(`errorFixture`, next build 한 번 더), 본문 의견 버튼(`inlineFeedback`), 저장 준비 중(`saveUnavailable` — 두 번째 서버를 `inlineFeedback`과 같이 써서 한 몫), 관리 화면 검사. 이 몫은 PAGES·접근성을 보지 않고, 사파리 사진도 찍지 않습니다. 레슨 순회는 새 컨텍스트로 시작하며, 주소의 `level`·`ai` 쿼리가 브라우저 저장값보다 먼저라 앞 검사가 남긴 값에 기대지 않습니다.
- 켜진 묶음도 PAGES도 접근성 경로도 없는 몫(예: `/start`만 바뀐 스텝 PR의 `lessons` 몫)은 서버를 띄우지 않고 `[screens] 이 몫에 볼 화면 없음`을 찍고 통과합니다. `[screens] 몫: <이름>` 줄은 범위 줄 다음에 찍힙니다.
- `--quality`(`npm run screens:quality`)는 몫과 상관없이 지금처럼 돕니다. 예전 고정 장수(legacy) 비교는 몫이 없을 때만 합니다.
- **새 묶음(`BUNDLE_KEYS`)을 만들면 `scope.mjs`의 `BUNDLE_PART`에 몫을 적습니다**(테스트가 열쇠 모음이 같은지 봅니다). 표에 없으면 `pages` 몫에서 켭니다.
- CI `screens-part`를 크기×몫 네 개로 나누는 일은 `.github/` 변경이라 PM이 따로 합니다(`docs/PM_HANDOFF.md` '다음 할 일'). 그 전에는 CI 시간이 바뀌지 않습니다.

'레슨 전체 실습 블록 순회'(레슨 × 수준 × AI 쿼리, 크기마다 472곳)는 레슨을 여러 갈래로 나눠 동시에 엽니다(`scripts/screens/checks.mjs lessonWorkers`: 기본 CPU 수, 최대 4). 검사 수·기준은 같고, 갈래마다 원래 컨텍스트의 쿠키·저장값을 복사해 같은 상태에서 시작합니다. `SCREENS_WORKERS=1`이면 예전처럼 한 줄로 돕니다. 2026-12-11 전에는 이 순회가 크기마다 약 370초(CI 화면 검사 17분 중 12분)였습니다. 테스트 `tests/screens-workers.test.mjs`가 레슨을 빼거나 쿼리를 줄이면 실패합니다.

## DB 마이그레이션과 학습 기록 API

- 마이그레이션은 `db/migrations/*.sql`을 **이름순**으로 적용합니다: `001_accounts.sql`(계정·세션·진도·퀴즈 표) → `002_admin_issued.sql`(`users.admin_issued_at` timestamptz 널 허용 — 발급 스크립트만 채움) → `002_learner.sql`(학습 기록: `quiz_results.client_id`와 `UNIQUE(user_id, client_id)`, `profiles.progress_epoch`(int, 기본 0)·`profiles.started_at`, 새 표 `progress_visits`(방문 ID별 첫 판정값, 레슨당 최근 20개)·`import_receipts`(이관 묶음 영수증)) → `003_feedback_handled.sql`(`feedback.handled_at` timestamptz 널 허용 — 처리 완료 API만 채움, 인덱스 `feedback(created_at DESC, id DESC)`). 이미 적용한 파일은 고치지 않고 새 번호 파일을 더합니다. CI `db` 잡은 임시 DB에만 적용하고, 운영 Neon 적용 순서는 `docs/PM_HANDOFF.md` '계정 기능 공개 전 절차'를 따릅니다(검증 환경 적용·확인 → 운영 Neon 적용·적용 기록 → 약관·처리방침 확인과 운영자 공개 승인 → 그다음 운영 기능 공개). 운영자 컴퓨터에서의 적용 방법은 [docs/DEPLOY.md 마이그레이션 적용](DEPLOY.md#마이그레이션-적용)을 따릅니다.
- 학습 기록 API `app/api/me/**`(profile GET·PUT, progress GET·POST, progress/reset POST, quiz GET·POST, import POST)는 계정 API와 같은 `lib/auth/http.ts` 관문(같은 출처 403·JSON만 415·본문 상한 413·모든 응답 no-store)을 쓰고, 사용자는 세션 쿠키로만 정합니다. 이관만 본문 상한 64 KiB(`guardMutation(req, { maxBytes })`), 나머지는 기본 8 KiB입니다.
- 의견 보내기 API `POST /api/feedback`(로그인 없이 가능)도 같은 관문(본문 상한 16 KiB)을 씁니다. 검사 규칙과 시도 제한 키는 `lib/feedback.ts`(`fb:ip:<주소>`·로그인 시 `fb:user:<id>`·주소 없는 익명은 `fb:noaddr`, 10분 10회 — 계정용 `id:`·`ip:` 키와 분리)이고, 응답은 201 `{ ok: true }`만입니다. 레슨 ID·AI 목록을 읽으려고 `next.config.ts` outputFileTracingIncludes에 `/api/feedback`도 넣었습니다. 탈퇴 때 지우는 시도 기록은 `id:<아이디>`뿐이라 `fb:` 기록은 기록 후 24시간이 지난 뒤 다음 시도 때 정리됩니다(개인정보 문구 `lib/legal-text.ts`와 같음).
- **세션 티켓 계약**: `lib/auth/ticket.ts`가 지금 세션의 token_hash에서 `'ticket:'` 접두로 SHA-256한 값을 만듭니다(DB에 저장 안 함). profile GET이 `sessionTicket`으로 돌려주고, `/api/me`의 모든 쓰기는 본문 `ticket`이 필수입니다. 지금 쿠키 세션의 티켓과 다르면 409 `{error:'account_mismatch'}`로 아무것도 쓰지 않습니다.
- **첫 진입 게이트**: `lib/entry-gate.ts`(경로 상수·판정 순수 함수·`<head>` 인라인 스크립트 `entryGateScript()`)와 `components/EntryGate.tsx`(app/layout.tsx). 홈·레슨·용어·내 진도·내 정보·시작·소개에 이 탭의 기억(sessionStorage `ait:entry-pass` = `guest`·`member`)이 없으면 `GET /api/auth/me`로 묻고, 200 `{user:null}`일 때만 `/login?next=…`로 보냅니다. 오류·4xx·5xx·깨진 JSON·1500ms 시간 초과는 모두 그대로 보여 줍니다(fail-open). 판정 동안 `<html data-entry-gate="pending">`으로 본문을 숨기고 모든 분기에서 지웁니다. 로그인 화면(두 분기)의 '로그인 없이 둘러볼게요'(`components/GuestEntry.tsx`)가 `guest`를 쓰고, 로그아웃·탈퇴 200이면 `clearAfterSignOut`이 지웁니다. 인증·세션·API는 그대로이고 새 환경변수는 없습니다. 화면 검사는 기존 검사를 기억 주입 컨텍스트(`newPassContext`)로, 게이트는 기억 없는 컨텍스트로 확인합니다. 로그인 화면은 첫 진입 화면이라 맨 위 사이트 아이콘·첫 방문용 제목을 두고, 게스트 버튼은 '또는' 구분선 아래·안내는 sub 13px 한 줄(`GuestEntry quiet`)입니다.
- **로그인 직후 이관(2단계)**: 로그인(`app/login/LoginForm.tsx` 200)·가입(`app/signup/SignupForm.tsx` 201)·복구(`app/recover/RecoverForm.tsx` 200) 응답을 받으면 어떤 await보다 먼저 `lib/learner-actions.ts finishAuth`가 응답의 `user.loginId`로 브라우저 기록의 소유자를 고정합니다. 대기 스냅샷의 소유자가 다른 계정이면 남은 미이관 기록과 스냅샷을 지우고 이관하지 않습니다. 이관은 3초까지만 기다리고 그대로 이동하며(가입·복구는 복구 코드 화면을 그대로 보여 주고 '확인했어요' 뒤 이동), 남은 묶음은 다음 페이지 로드(`components/ImportResume.tsx`)에서 같은 계정일 때만 새 세션 티켓으로 다시 보냅니다. 로그아웃·탈퇴는 200을 받은 뒤에만 브라우저 학습 기록을 지웁니다. 응답 구조(`{user:{loginId, displayName}}`, 가입·복구는 `recoveryCode`도)는 그대로입니다.
- 진도·퀴즈·이관 쓰기는 `lib/learner-db.ts withProgressLock`(프로필 행 `FOR UPDATE` + `progress_epoch` 비교) 안에서만 씁니다. 옛 epoch면 409 `{error:'epoch_mismatch', progressEpoch}`.
- **진도 처음부터 다시(7단계)**: `POST /api/me/progress/reset` 본문 `{confirm:true, ticket}`(같은 출처·JSON·no-store, 다른 세션 ticket이면 409 account_mismatch, confirm이 true가 아니면 400). 회원 탈퇴(`DELETE /api/auth/me`)와 별개 계약입니다. `lib/learner-db.ts resetProgress`가 한 트랜잭션에서 잠금 계약과 같은 순서로 ① 빈 프로필 행 보장 ② 프로필 행 `FOR UPDATE` ③ 세션 소유자의 `progress`·`quiz_results`·`progress_visits` 삭제 ④ `progress_epoch+1`, `started_at := NULL` ⑤ 커밋하고 `{progressEpoch, startedAt:null}`을 돌려줍니다. 프로필(수준·내 AI)과 이관 영수증은 그대로입니다. 겹친 옛 쓰기는 잠금에서 기다렸다가 409가 됩니다. 새 마이그레이션은 없습니다(002의 열·표를 씀). 화면은 /me 진도 칸(`components/MeProgress.tsx`): 확인 상자 → 대기 쓰기 중지(ServerStore 세대 올림) → reset → `clearLearnerBrowserData()` → 다시 읽기. reset의 ticket은 확인하는 순간 새로 읽지 않고, 진도 칸이 진도를 읽을 때(앞뒤 profile GET이 같은 주인일 때만) 받아 둔 주인의 티켓을 씁니다 — 다른 탭에서 계정이 바뀐 뒤 확인하면 409 account_mismatch로 아무것도 지우지 않습니다. 내 AI 구성 칸은 상단 시트 저장(공유 설정 저장소 알림) 뒤 다시 읽습니다.
- **관리자 판정·가드(`lib/admin.ts`)**: 관리자는 ① `ADMIN_LOGIN_IDS`(쉼표 구분, `normalizeLoginId` 후 `LOGIN_ID_RE`에 맞는 값만, 없거나 비면 아무도 아님)에 든 아이디이고 ② 그 계정의 `users.admin_issued_at`이 채워져 있을 때만입니다(`isAdminSession`). 공개 가입으로 먼저 만든 일반 계정의 아이디를 목록에 넣어도 관리자가 되지 않습니다. /admin 페이지는 `requireAdminPage()`(아니면 `notFound()`), 관리자 API는 `requireAdminRequest(req)`(아니면 404 no-store)를 데이터 조회·DB 쓰기 전에 매 요청 부릅니다. 가드는 읽기 전용 `readAdminSession`(SELECT만, `expires_at > now()`)을 써서 DB에 쓰지 않고, 만료 세션 행도 지우지 않습니다(정리는 `/api/auth/me` 등 기존 계정 경로). 경로 목록은 `ADMIN_ROUTES` 한 곳(메서드·경로 패턴·경로 변수 설명·요청 형식·관리자 기대 결과, 이후 스텝이 추가).
- **관리 화면과 `/api/auth/me`의 admin(run #91 Step 4)**: `GET /api/auth/me`는 쿠키 없음이면 DB에 닿지 않고 200 `{ user: null }`, 무효·만료 세션이면 200 `{ user: null }` + 쿠키 삭제 `Set-Cookie`(기존 계약 그대로, 화면 검사 `isLoggedOutMe`가 기대)이고, 유효한 세션일 때만 `{ user, admin }`입니다 — `admin`은 서버가 `isAdminSession`으로 판정해 발급된 관리자만 `true`, 그 밖은 `false`(목록에 없는 아이디는 추가 조회 없음). 상단 바 '관리' 링크는 `components/AccountLink.tsx`가 이 값으로 브라우저에서 그리고(`lib/account-flow.ts adminLinkView`), `SiteHeader`는 세션을 읽지 않습니다(정적 생성 유지). 관리 화면은 `app/admin`(dynamic): `/admin`(가입자 탭)·`/admin/feedback`(피드백 탭). 페이지는 `requireAdminPage()`를 먼저 부르고(레이아웃만 믿지 않음) 페이지 전용 로더(`lib/admin-pages.ts` `loadAdminHome`·`loadAdminFeedback`, cookie 헤더)를 부르며, 로더는 `findAdminSession`(readAdminSession + isAdminSession)을 통과해야만 데이터를 읽고 아니면 `null` → `notFound()`입니다. 관리 화면 페이지를 더하면 `ADMIN_ROUTES`에 GET 페이지 항목과 `ADMIN_PAGE_LOADERS`에 로더를 함께 더합니다(`tests/admin-pages.test.mjs`가 확인). 관리 화면 확인은 세 가지로 나뉩니다. ① **화면 검사를 실행할 때**(CI `npm run screens`, 로컬은 `npm run build && npm run screens`): `screens:admin`(`scripts/screens/admin-frame.mjs`)이 가짜 데이터 렌더를 두 크기 × 일곱 화면 = 14장 찍고, 그 앞에서 진짜 관리 경로 세 개(`scripts/screens/admin-routes.mjs` — `/admin`·`/admin/feedback`·`/admin/users/[id]`)를 로그인 안 함(쿠키 없음)·형식이 틀린 가짜 세션(`sid=aaaa…`)으로 열어 404인지 봅니다. 이 검사에는 DB가 없어 유효한 일반 계정 세션은 쓰지 않습니다. 문서·테스트만 바뀐 PR은 CI가 화면 검사 단계를 건너뛸 수 있습니다(`docs/impact-map.json` `screensSkipPaths`). ② **CI의 DB 잡**(PostgreSQL 가짜 데이터): `tests/db/admin.test.mjs`의 `requireAdminRequest` 테스트가 익명·형식 틀린 쿠키·없는 세션·유효한 일반 세션은 404, 발급된 관리자는 통과인지 확인합니다 — 유효한 일반 세션 거부는 이 DB 잡만 확인합니다. ③ **Preview(검증 환경)에서 사람이**: 발급된 가짜 관리자로 실제 로그인해 관리 화면을 두 크기로 눈으로 봅니다(`docs/PM_HANDOFF.md` 다음 할 일 0-1).
- **가입자 목록·진도 상세(run #91 Step 5, 읽기만)**: `/admin`은 가입자 목록(이름·아이디·가입일·수준·마지막 본 레슨·완료 수, 가입일 최신순), `/admin/users/[id]`는 한 가입자의 레슨별 seen/done 시각·퀴즈 정답률·멈춘 레슨입니다. 조회는 `lib/admin-progress.ts`(서버 전용, SELECT만, `password_hash`·`recovery_hash`를 고르지 않음 — `tests/admin-progress.test.mjs`가 확인), 집계 규칙은 `lib/admin-progress-calc.ts`(순수 함수): 마지막 본 레슨 = `seen_at`이 가장 늦은 레슨(같으면 lesson_id 문자열 순), 완료 수 = `done_at` 있는 레슨 수, 퀴즈 정답률 = 레슨마다 가장 최근 시도(`at`이 가장 늦은 행, 같으면 client_id 큰 쪽)의 correct/total, 전체 = 레슨별 최근 시도 합, 멈춘 레슨 = 본 적 있고 안 끝낸 레슨 중 `seen_at`이 가장 이른 것. '가장 오래 머문 레슨'은 체류 시간이 기록에 없어 보류(화면에 없음). 시각은 한국 시간으로 보여요. 상세 로더는 `loadAdminUser(cookie, id)`이고 `ADMIN_PAGE_LOADERS`는 `(cookie, params)`로 경로 변수를 받습니다.
- **비밀번호 초기화(run #91 Step 6)**: `POST /api/admin/users/[id]/reset-password`는 `guardMutation`(403·415·413·400) → `requireAdminRequest`(아니면 404, DB 쓰기 없음) → `resetUserPassword`(`lib/admin-reset.ts`) 순서입니다. 대상이 없으면 404, 관리자 아이디(`isAdminLoginId`이거나 `admin_issued_at` 있음)면 403(관리자는 발급 스크립트 `--reset`으로만). 임시 비밀번호는 crypto 무작위 16자(복구 코드와 같은 글자)이고 `hashSecret`으로 트랜잭션 밖에서 해시한 뒤, 한 트랜잭션에서 users 행 `FOR UPDATE` → `password_hash` 갱신 + `destroyAllSessions` — 어느 하나 실패하면 ROLLBACK. 동시 로그인은 `createSessionIfPasswordUnchanged`가 같은 행을 잠그므로 세션을 못 만들거나 함께 지워집니다. 커밋 뒤에만 200 `{ temporaryPassword }`(no-store)를 한 번 돌려주고 DB·로그·재조회에 평문을 남기지 않습니다. 만료 없음, 복구 코드는 그대로. 화면은 상세 아래 '비밀번호 초기화' 칸(`components/AdminResetPassword.tsx` + `AdminResetView`). 관리자 API를 더하면 `ADMIN_ROUTES`에 API 항목을 더하고 `tests/db/admin-reset.test.mjs`의 `API_HANDLERS`에도 핸들러를 더합니다(`tests/admin-reset.test.mjs`가 app/api/admin 아래 route.ts = API 항목인지 확인).
- **피드백 모아보기·처리 완료(run #91 Step 7)**: `/admin/feedback`은 위에 '이해 안 돼요' 레슨 순위(최근 30일, `handled_at IS NULL`만, 많은 순·같으면 lesson_id 순, lesson_id 없는 의견 제외, 10개까지), 아래 의견 목록(최신순 = `created_at` 내림차순·같으면 `id` 내림차순, 20개씩)입니다. 거르기는 주소 쿼리 `?kind=`(confused·wrong·bug·idea·other)·`?lesson=`·`?status=`(`open` 기본·`handled`·`all`)·`?page=`이고 모르는 값은 기본값으로 읽습니다(`lib/admin-feedback-calc.ts parseFeedbackFilter`, 값은 SQL 매개변수로만). 본문은 React 글자로만 그리고(`dangerouslySetInnerHTML` 없음) 줄바꿈은 CSS `pre-wrap`으로만 살립니다. 보낸 사람은 '로그인함/안 함'만 보이고 누구인지는 보여 주지 않습니다. 처리 완료 `POST /api/admin/feedback/[id]/handled`는 `guardMutation` → `requireAdminRequest`(아니면 404, 쓰기 없음) → `UPDATE feedback SET handled_at = COALESCE(handled_at, now()) WHERE id = $1`(다시 눌러도 첫 시각, 그 행의 handled_at만) → 200 `{ id, handledAt }`, 없는 의견은 404입니다. 피드백 로더는 `loadAdminFeedback(cookie, filter)`이고 `ADMIN_PAGE_LOADERS`는 `(cookie, params, search)`로 주소 쿼리를 받습니다. 관리 화면 확인은 `npm run build && npm run screens:admin`(두 크기 × 일곱 화면 = 14장, feedback-list 포함)입니다. 2026-12-12부터 CI `npm run screens`가 `screens:admin`까지 돌리고, 그 앞에서 진짜 관리 경로 세 개(`scripts/screens/admin-routes.mjs` — `/admin`·`/admin/feedback`·`/admin/users/[id]`)를 직접 열어 로그인 안 함·형식이 틀린 가짜 세션이면 404인지(관리 화면이 새지 않는지) 확인합니다(유효한 일반 세션 거부는 위 ②의 DB 잡). 관리 page를 더하면 이 목록에도 더합니다(`tests/admin-screens-routes.test.mjs`가 빠진 것을 잡음).
- **관리자 계정 발급(운영자 컴퓨터에서만)**: `DATABASE_URL`·`ADMIN_LOGIN_IDS`를 운영자 셸에 주고 `npm run admin-account -- <아이디>`. 아이디가 `ADMIN_LOGIN_IDS`에 있어야 하고, 계정이 없으면 만들고 `admin_issued_at=now()`(무작위 비밀번호·복구 코드는 scrypt 해시만 저장, 평문은 그 터미널에 한 번만 출력 — 옮겨 적고 로그인 뒤 /me에서 비밀번호를 바꿈). 같은 아이디의 **일반 계정이 이미 있으면 아무것도 바꾸지 않고 거부**합니다 — 그 아이디를 `ADMIN_LOGIN_IDS`에서 빼고 새 아이디를 골라 목록(Vercel·운영자 셸 둘 다)을 고친 뒤 다시 실행합니다(일반 계정 승격 옵션 없음). 이미 발급된 관리자는 `--reset`일 때만 비밀번호·복구 코드를 새로 만들고 그 계정 세션을 모두 지웁니다(한 트랜잭션). 탈퇴한 관리자 아이디는 공개 가입으로 다시 만들 수 없고 이 스크립트로만 재발급합니다. 출력된 값은 저장소·이슈·로그·SUMMARY에 남기지 않습니다.
- 계정 기록 이관·초기화가 들어가는 실행은 `auto_merge: false`이고, 운영자가 `ORCH_AUTO`를 끈 상태로 최종 PR을 직접 검토합니다(자동 모드는 auto_merge:false를 무시함).

## 보안 헤더 (2026-12-12)

`next.config.ts`의 `headers()`가 모든 경로(`/:path*`)에 기본 보안 헤더 네 가지를 붙입니다: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`(같은 사이트만 틀(iframe)에 넣을 수 있음), `Permissions-Policy: camera=(), microphone=(), geolocation=()`. 허브와 같은 목록이고, 허브 매일 점검 S3가 이 네 이름을 확인하며 `tests/security-headers.test.mjs`가 값을 확인합니다. 화면을 깨뜨릴 수 있는 콘텐츠 보안 정책(CSP)은 쓰는 외부 주소를 확인한 뒤 사람이 정합니다.
