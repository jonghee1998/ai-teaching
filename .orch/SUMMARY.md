# Step 2/6: 비밀번호·복구 코드 해시와 세션 함수

## 변경 요약
- `lib/auth/password.ts`: 정책 상수 `SCRYPT_POLICY`(N=16384·r=8·p=5·keylen 64·maxmem 64MiB) 하나로 `hashSecret`·`verifySecret`·`verifyDummy`가 모두 동작. 비동기 `crypto.scrypt`, `scrypt$N$r$p$salt$hash`(salt 16바이트, base64url), `timingSafeEqual`, 128자 초과는 scrypt 전에 거부, 저장값의 N·r·p가 정책과 다르거나 형식이 틀리면 scrypt 없이 false. 더미 해시는 처음 쓸 때 같은 정책으로 한 번 만들어 재사용.
- `lib/auth/session.ts`: 32바이트 토큰(base64url 43자)·SHA-256 해시 저장, `createSession`(만료 세션 삭제, `FOR UPDATE SKIP LOCKED`로 동시 정리 교착 방지), `readSessionToken`(순수, 형식 틀리면 null), `readSession`(만료면 null+행 삭제), `destroySession`·`destroyAllSessions`·`destroyOtherSessions`(client 선택), Set-Cookie 생성·삭제(HttpOnly·SameSite=Lax·Path=/·30일·운영 Secure). `lib/auth/recovery.ts`(16자, 0/O/1/I 제외, 정규화)·`lib/auth/validate.ts`(아이디·비밀번호·이름, 금칙어, 해요체 오류 문구).
- `lib/auth/rate-limit.ts`: `clientAddress`(x-forwarded-for 첫 값 trim, 없거나 비면 null), `attemptKeys`(주소 없으면 아이디 키만), `checkAndRecord`(한 트랜잭션: 키 정렬 → `pg_advisory_xact_lock(hashtextextended(key,0))` → 24시간 지난 행 삭제 → 10분 개수 판정 → 거부(429, retryAfterSec) 또는 모든 키 기록), `clearIdAttempts(loginId, client?)`. 신뢰 경계는 주석·architecture.json·PM_HANDOFF에 기록.
- `lib/db.ts`: `DbClient` 타입만 다시 내보냄('pg'를 다른 파일에서 import하지 않게). 문서: `docs/architecture.json`에 '04 계정 보안' 섹션, `docs/PM_HANDOFF.md`에 결정 + `TODO(확인 필요)`(Vercel의 x-forwarded-for 덮어쓰기 동작).
- 테스트: `tests/auth.test.mjs`(순수·해시, npm test 22개), `tests/db/auth.test.mjs`(세션·시도 제한 13개, 고유 아이디·고유 주소, 자기 행만 정리).

## 완료 기준 확인
- ✅ npm test: `npm test` → pass 294 / fail 0 (해시 검증·틀린 비밀번호 거부·129자 거부·쿠키 없으면 DB 없이 null(DATABASE_URL 없는 프로세스에서 확인)·Set-Cookie·복구 코드·입력 검사·clientAddress).
- ⚠️ CI db 잡: 이 환경엔 PostgreSQL이 없어, 로컬에서 PGlite(WASM Postgres) 소켓 서버에 마이그레이션을 적용해 `tests/db/auth.test.mjs`를 돌림 → 13/13 통과(세션 만료·만료 세션 정리·429 판정·24시간 정리·병렬 15개 중 10개 허용 포함). 단, PGlite는 연결을 한 줄로 처리하므로 진짜 동시성은 CI의 실제 PostgreSQL 결과로 확인해야 해요.
- ✅ 해시가 `scrypt$16384$8$5$`로 시작, 더미 검증도 같은 정책 해시(재사용·scrypt 1회), 정책과 다른 N·r·p·형식 오류 해시는 scrypt 호출 0회로 false — `tests/auth.test.mjs`(scrypt 호출 수를 세어 확인).
- ✅ x-forwarded-for가 없으면 `clientAddress`가 null, 키는 `['id:…']`만 — 순수 테스트 + `tests/db/auth.test.mjs` 'x-forwarded-for가 없으면…'(아이디 키만으로 11번째 거부).
- ✅(CI에서 최종 확인) 병렬 15개 `Promise.all`: 같은 아이디 키 → 허용 10·429 5·기록 10행, 같은 주소 키(아이디 모두 다름) → 허용 10·주소 키 10행.
- ✅(CI에서 최종 확인) 24시간 지난 login_attempts는 다음 `checkAndRecord` 때, 만료 세션은 다음 `createSession` 때 지워짐(23시간 행·유효 세션은 남음).
- ✅ `npm run typecheck` 오류 없음, `npm run build` 성공(홈·/start·/learn 정적 생성 유지).
- ✅ 해시 1회 측정(정책 그대로): 로컬 단독 실행 186.5ms, `npm test` 병렬 실행 중 381.8ms. CI 값은 test 잡 출력의 `[auth] scrypt … 해시 1회:` 줄에 남아요(이 환경에서는 CI 로그를 볼 수 없어 직접 적지 못함). 1초를 넘으면 중단 조건이므로 CI 출력 확인 필요.
- ✅ docs/architecture.json '04 계정 보안'(해시 정책·세션·시도 제한 원자 처리·주소 신뢰 경계) 추가 — `node scripts/orch/doc-sync.mjs HEAD`: "영향 규칙 7개: 바뀐 파일 11개, 누락 없음", 환경변수 문제 없음. `npm run pii-scan -- HEAD`: 개인정보 패턴 없음.
- ✅ .orch/SUMMARY.md 기록(이 파일).

## 참고
- 새 환경변수 없음(`NODE_ENV`는 doc-sync 예외 목록에 있음).
- 아이디는 앞뒤 공백 제거·소문자로 맞춘 뒤 검사해요(가입·로그인 같은 규칙). 'admin'·'root'·'system'으로 시작하는 아이디도 막아요.
- 거부된 시도는 어느 키에도 기록하지 않아요(지시대로 '기록 없이 거부').
