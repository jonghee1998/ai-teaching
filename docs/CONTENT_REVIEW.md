# 월 1회 내용 점검

AI 서비스의 버튼 위치·기능 이름·요금제는 자주 바뀌어요. 그래서 한 달에 한 번 레슨 내용을 점검해요. 아래 '점검 결과'는 `npm run content:check`(`scripts/content-check.mjs`)가 표시 사이에 덮어써요 — 표시 밖 글(이 절차)은 그대로 둬요.

## 점검 절차 (매달 한 번)

1. **도구 실행** — `npm run content:check`를 돌려요.
   - 전 레슨(`content/lessons/**/*.json`)의 `TODO(확인 필요)` 자리(레슨·필드 경로·앞뒤 글), 레슨별 마지막 `updates` 날짜와 오래됨 여부, 레슨별 피드백 수를 표로 써요.
   - 피드백 수는 실행하는 곳에 `DATABASE_URL`이 있을 때만 DB에서 읽어요(읽기만 함). 없거나 연결이 안 되면 '건너뜀'으로 적고 나머지는 그대로 만들어요. 운영 DB 연결 문자열은 운영자 컴퓨터에서만 쓰고 저장소·로그·이슈에 남기지 않아요. 피드백 **본문**은 결과에 쓰지 않고 개수만 써요(이 파일은 공개 저장소에 있어요).
   - 옵션: `--stale-days <일>`(기본 90), `--today YYYY-MM-DD`, `--no-db`, `--out <파일>`.
2. **확인 필요 항목 웹 확인** — 목록의 각 자리를 그 AI의 공식 도움말·요금제 페이지에서 확인해요. 확인한 것만 고치고, 출처(공식 문서 이름·확인 날짜)를 PR 설명에 적어요. 확인이 안 되면 `TODO(확인 필요)`를 그대로 둬요(지어내지 않음). 피드백이 몰린 레슨도 같이 봐요.
3. **레슨 수정 계획** — 고칠 레슨·필드를 묶어 `docs/plans/`에 계획을 쓰고 오케스트레이터로 실행해요. 레슨 형식·말투는 [LESSON_FORMAT.md](LESSON_FORMAT.md)·[CONTENT_GUIDE.md](CONTENT_GUIDE.md)를 따라요.
4. **updates 등급 기록** — 고친 레슨마다 `updates`에 `{ date, level, note }`를 더해요. 등급은 사소(`minor`, 표시만)·추가(`added`, 홈 '새 소식')·중요(`major`, 끝낸 레슨에 '다시 보기 권장' — `summary` 필수). 규칙은 [LESSON_FORMAT.md](LESSON_FORMAT.md) 'updates 표시 규칙'. 바뀐 게 없으면 기록하지 않아요.
5. 다시 `npm run content:check`를 돌려 결과를 이 파일에 남기고 함께 커밋해요.

## 정기 실행 메모 (PM 몫)

- 지금은 사람이 매달 직접 실행해요. **정기 실행 워크플로(예: 매달 1일 `npm run content:check` → 결과로 이슈·PR 만들기)는 PM이 `.github/workflows/`에 추가**해요. 구현 AI는 `.github/`를 고치지 않아요.
- 워크플로에서 피드백 수까지 보려면 읽기 전용 DB 계정의 연결 문자열을 Secret으로 넣어야 해요. 넣지 않으면 피드백 수만 '건너뜀'이 돼요. 워크플로를 더하면 `docs/ORCH_MANUAL.md` '이 저장소 설정' 표와 `docs/PM_HANDOFF.md`도 같이 고쳐요.

## 점검 결과

<!-- content-check:start -->
_생성: 2026-12-04 · `npm run content:check` · 이 표시 사이는 도구가 덮어써요(손으로 고치지 않음)_

### 요약

| 항목 | 값 |
| --- | --- |
| 레슨 수 | 49 |
| TODO(확인 필요) 자리 | 471 (레슨 13개) |
| 오래된 updates(없음 또는 90일 넘음) | 45 |
| 피드백 수 | 건너뜀(DATABASE_URL 없음) |

### 레슨별 현황

| 레슨 | 제목 | 확인 필요 | 마지막 updates | 지난 일수 | 오래됨 | 피드백 |
| --- | --- | ---: | --- | ---: | --- | --- |
| 1-1 | 파일과 폴더 | 22 | 2026-12-04 | 0 |  | — |
| 1-2 | 브라우저와 인터넷 | 29 | 없음 | — | 예 | — |
| 1-3 | 서버 vs 내 컴퓨터 | 24 | 없음 | — | 예 | — |
| 1-4 | 클라우드 (선택) | 24 | 없음 | — | 예 | — |
| 2-1 | AI·LLM은 무엇인가요 — 다음 말 맞히기 | 32 | 없음 | — | 예 | — |
| 2-2 | 토큰과 컨텍스트 창 | 40 | 없음 | — | 예 | — |
| 2-3 | 환각 — 그럴듯하게 지어낸 답 알아보기 | 28 | 없음 | — | 예 | — |
| 2-4 | 모델 종류와 고르는 법 (선택) | 40 | 없음 | — | 예 | — |
| 3-1 | 좋은 질문의 네 가지 재료 — 역할·맥락·예시·형식 | 28 | 없음 | — | 예 | — |
| 3-2 | 고쳐 묻기 — 한 번에 끝내려 하지 않기 | 36 | 없음 | — | 예 | — |
| 3-3 | 긴 자료 맡기기 — 붙여 넣기와 파일 첨부 | 44 | 2026-12-04 | 0 |  | — |
| 3-4 | 기억시키기 — 메모리와 프로젝트 | 64 | 2026-12-04 | 0 |  | — |
| 3-5 | 사용량 아끼기 — 무료 한도 안에서 똑똑하게 | 60 | 2026-12-04 | 0 |  | — |
| 4-1 | 글 다듬기·요약 — 이메일·보고서·자기소개서 | 0 | 없음 | — | 예 | — |
| 4-2 | 표·엑셀 다루기 — 붙여 넣은 표 정리하고 수식 설명받기 | 0 | 없음 | — | 예 | — |
| 4-3 | 자료 찾기와 출처 확인 — 검색, 출처 묻기, 교차 확인 | 0 | 없음 | — | 예 | — |
| 4-4 | 이미지 이해와 만들기 — 그림을 말로, 말을 그림으로 | 0 | 없음 | — | 예 | — |
| 4-5 | 말로 쓰기 — 받아쓰기로 입력하고 AI로 다듬기 | 0 | 없음 | — | 예 | — |
| 4-6 | 나만의 AI 일상 루틴 — 반복하는 일을 정해진 프롬프트로 | 0 | 없음 | — | 예 | — |
| 5-1 | 코드는 무엇인가 — 컴퓨터가 따라 하는 레시피 | 0 | 없음 | — | 예 | — |
| 5-2 | 터미널 — 글자로 컴퓨터에게 일 시키기 | 0 | 없음 | — | 예 | — |
| 5-3 | Git·GitHub — 저장 지점, 되돌리기, 여럿이 같이 쓰기 | 0 | 없음 | — | 예 | — |
| 5-4 | API — 프로그램끼리 주고받는 주문서, 키는 비밀번호 | 0 | 없음 | — | 예 | — |
| 5-5 | 데이터베이스 — 엑셀 표와 무엇이 다를까 | 0 | 없음 | — | 예 | — |
| 5-6 | 배포 — 내 컴퓨터에서 인터넷으로 | 0 | 없음 | — | 예 | — |
| 6-1 | AI가 도구를 쓴다는 것 — 검색·계산·파일 | 0 | 없음 | — | 예 | — |
| 6-2 | MCP와 커넥터 — 만능 콘센트로 내 앱을 잇기 | 0 | 없음 | — | 예 | — |
| 6-3 | 플러그인·스킬 설치 — AI에게 설명서와 꾸러미를 건네기 전에 | 0 | 없음 | — | 예 | — |
| 6-4 | 에이전트 — 혼자 여러 단계를 하는 AI, 스스로 확인하기 | 0 | 없음 | — | 예 | — |
| 6-5 | 하네스 — 모델에 손발과 규칙을 붙이는 틀 | 0 | 없음 | — | 예 | — |
| 6-6 | 샌드박스와 권한 — 안전한 놀이터, 승인 요청의 의미 | 0 | 없음 | — | 예 | — |
| 7-1 | 코딩 에이전트란 — 말해 주는 AI와 직접 하는 AI | 0 | 없음 | — | 예 | — |
| 7-2 | 일하는 순서 — 읽기·계획·수정·테스트·PR | 0 | 없음 | — | 예 | — |
| 7-3 | 클라우드 vs 내 컴퓨터 — 에이전트는 어디서 일할까 | 0 | 없음 | — | 예 | — |
| 7-4 | 에이전트에게 일 맡기는 법 — 작게, 끝난 모습까지, 규칙은 파일로 | 0 | 없음 | — | 예 | — |
| 7-5 | 결과 검토하기 — 돌려 보고, 바뀐 곳을 보고, 되돌리기 | 0 | 없음 | — | 예 | — |
| 7-6 | 흔한 사고와 예방 — 비밀 키, 과한 권한, 확인 없는 반영 | 0 | 없음 | — | 예 | — |
| 8-1 | 만들 것 정하기 — 작고, 내가 진짜 쓸 것으로 | 0 | 없음 | — | 예 | — |
| 8-2 | AI로 첫 웹페이지 만들기 — 받은 글을 저장해서 브라우저로 열기 | 0 | 없음 | — | 예 | — |
| 8-3 | 인터넷에 올리기 — 파일을 올리고, 주소를 받고, 다른 기기로 확인하기 | 0 | 없음 | — | 예 | — |
| 8-4 | 고치고 다시 올리기 — 버전을 남기고, 아니면 되돌리기 | 0 | 없음 | — | 예 | — |
| 9-1 | 예약 실행 — 정해진 시간에 AI가 혼자 일하게 하기 | 0 | 없음 | — | 예 | — |
| 9-2 | 구독 하나로 분업하기 — 서브에이전트 | 0 | 없음 | — | 예 | — |
| 9-3 | 여러 AI 섞기 — 계획·구현·검수를 나눠 맡기기 | 0 | 없음 | — | 예 | — |
| 9-4 | 언제 자동화하지 말아야 하나 — 비용·사고·사람 확인 | 0 | 없음 | — | 예 | — |
| 10-1 | 내 문제 고르기 — 자주 되풀이되는 귀찮은 일부터 | 0 | 없음 | — | 예 | — |
| 10-2 | 계획 세우기 — 끝난 모습과 단계를 먼저 적기 | 0 | 없음 | — | 예 | — |
| 10-3 | 만들고 검토하기 — 한 단계씩 만들고, 기준과 맞대어 보기 | 0 | 없음 | — | 예 | — |
| 10-4 | 돌아보기와 다음 걸음 — 배운 것을 적고, 다음 문제로 | 0 | 없음 | — | 예 | — |

### TODO(확인 필요) 목록

<details><summary>1-1 파일과 폴더 — 22개 (<code>content/lessons/1/1-1.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `updates[1].note` | … 항목이에요. 배운 내용 중 틀리게 된 곳은 없어요. TODO(확인 필요) |
| `updates[1].summary[1]` | …시예요. 실제 중요 변경이 생기면 이 자리를 바꿔요. TODO(확인 필요) |

</details>

<details><summary>1-2 브라우저와 인터넷 — 29개 (<code>content/lessons/1/1-2.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | …화 목록에서 방금 대화를 찾아요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | …화 목록에서 방금 대화를 찾아요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | …화 목록에서 방금 대화를 찾아요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | …화 목록에서 방금 대화를 찾아요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[0]` | …크릿 창을 열어요. (메뉴 위치는 브라우저마다 다름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …트를 열고 대화 목록을 확인해요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[0]` | …크릿 창을 열어요. (메뉴 위치는 브라우저마다 다름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …트를 열고 대화 목록을 확인해요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[0]` | …크릿 창을 열어요. (메뉴 위치는 브라우저마다 다름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …트를 열고 대화 목록을 확인해요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[3]` | …크릿 창을 열어요. (메뉴 위치는 브라우저마다 다름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[7]` | …트를 열고 대화 목록을 확인해요. (대화 목록 위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |

</details>

<details><summary>1-3 서버 vs 내 컴퓨터 — 24개 (<code>content/lessons/1/1-3.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[5]` | 어떤 안내가 뜨는지 봐요. (안내 문구: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[5]` | 어떤 안내가 뜨는지 봐요. (안내 문구: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[5]` | 어떤 안내가 뜨는지 봐요. (안내 문구: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[6]` | 어떤 안내가 뜨는지 봐요. (안내 문구: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |

</details>

<details><summary>1-4 클라우드 (선택) — 24개 (<code>content/lessons/1/1-4.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[3]` | …을 '시험용'으로 바꿔요. (제목 바꾸기 메뉴 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[3]` | …을 '시험용'으로 바꿔요. (제목 바꾸기 메뉴 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[3]` | …을 '시험용'으로 바꿔요. (제목 바꾸기 메뉴 위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[4]` | …을 '시험용'으로 바꿔요. (제목 바꾸기 메뉴 위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |

</details>

<details><summary>2-1 AI·LLM은 무엇인가요 — 다음 말 맞히기 — 32개 (<code>content/lessons/2/2-1.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | …프롬프트를 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | …프롬프트를 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | …프롬프트를 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | …프롬프트를 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …안으로'를 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …안으로'를 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …안으로'를 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …안으로'를 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[3]` | …트를 한 번 더 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[3]` | …트를 한 번 더 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[3]` | …트를 한 번 더 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[4]` | …트를 한 번 더 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |

</details>

<details><summary>2-2 토큰과 컨텍스트 창 — 40개 (<code>content/lessons/2/2-2.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[4]` | …뭐였죠?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[5]` | …요. (기능 이름·설정 위치·무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[4]` | …뭐였죠?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[5]` | …요. (기능 이름·설정 위치·무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[4]` | …뭐였죠?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[5]` | …요. (기능 이름·설정 위치·무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[5]` | …뭐였죠?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[6]` | …요. (기능 이름·설정 위치·무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | …뭐예요?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | …뭐예요?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | …뭐예요?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | …뭐예요?'라고만 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | … 옮겨요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | … 옮겨요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | … 옮겨요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | … 옮겨요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[5]` | … 어때요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[5]` | … 어때요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[5]` | … 어때요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[6]` | … 어때요?'라고 물어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |

</details>

<details><summary>2-3 환각 — 그럴듯하게 지어낸 답 알아보기 — 28개 (<code>content/lessons/2/2-3.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …료와 함께 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …료와 함께 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …료와 함께 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …료와 함께 다시 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[5]` | …시 자료를 함께 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[5]` | …시 자료를 함께 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[5]` | …시 자료를 함께 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[6]` | …시 자료를 함께 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |

</details>

<details><summary>2-4 모델 종류와 고르는 법 (선택) — 40개 (<code>content/lessons/2/2-4.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[4]` | …의 위치·이름, 무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[4]` | …의 위치·이름, 무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[4]` | …의 위치·이름, 무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[5]` | …의 위치·이름, 무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[3]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[3]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[3]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[4]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[5]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[5]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[5]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[6]` | …모델 바꾸는 곳·무료 요금제에서 고를 수 있는 모델: TODO(확인 필요)) |

</details>

<details><summary>3-1 좋은 질문의 네 가지 재료 — 역할·맥락·예시·형식 — 28개 (<code>content/lessons/3/3-1.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[3]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[3]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[3]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[4]` | …내요. 답을 붙여 둬요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |

</details>

<details><summary>3-2 고쳐 묻기 — 한 번에 끝내려 하지 않기 — 36개 (<code>content/lessons/3/3-2.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[6]` | …의 요약을 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[6]` | …의 요약을 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[6]` | …의 요약을 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[7]` | …의 요약을 붙여 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[6]` | …내 봐도 좋아요. (기능 이름·위치·무료 포함 여부: TODO(확인 필요)) 못 찾으면 건너뛰어요. |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[6]` | …내 봐도 좋아요. (기능 이름·위치·무료 포함 여부: TODO(확인 필요)) 못 찾으면 건너뛰어요. |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[6]` | …내 봐도 좋아요. (기능 이름·위치·무료 포함 여부: TODO(확인 필요)) 못 찾으면 건너뛰어요. |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[7]` | …내 봐도 좋아요. (기능 이름·위치·무료 포함 여부: TODO(확인 필요)) 못 찾으면 건너뛰어요. |

</details>

<details><summary>3-3 긴 자료 맡기기 — 붙여 넣기와 파일 첨부 — 44개 (<code>content/lessons/3/3-3.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[6]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[6]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[6]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …없거나 막히면 '무료 대안'대로 붙여 넣기로 해요. (TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[7]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[5]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[7]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[5]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[7]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[5]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[7]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[6]` | …아요. 막히면 '무료 대안'대로 붙여 넣기로 해요. (TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[8]` | … 파일을 다시 첨부해요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |

</details>

<details><summary>3-4 기억시키기 — 메모리와 프로젝트 — 64개 (<code>content/lessons/3/3-4.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[6]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[6]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[9]` | …면 메모리 관리 화면에서 지워요. (관리 화면 위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[6]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[9]` | …면 기억된 내용도 확인해 지워요. (관리 화면 위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[6]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[9]` | …저장된 정보에서 가짜 정보를 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | …실하지 않아요. 못 찾으면 '무료 대안'대로 해요. (TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[7]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[10]` | … 적은 가짜 정보를 지우고 저장해요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | …예시 자료'를 붙여 넣고 저장해요. (칸 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[8]` | …이 끝나면 연습용 프로젝트를 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | …예시 자료'를 붙여 넣고 저장해요. (칸 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[8]` | …이 끝나면 연습용 프로젝트를 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | …예시 자료'를 붙여 넣고 저장해요. (칸 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[8]` | …끝나면 연습용으로 만든 것을 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[4]` | …실하지 않아요. 못 찾으면 '무료 대안'대로 해요. (TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | …예시 자료'를 붙여 넣고 저장해요. (칸 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[9]` | …이 끝나면 연습용 프로젝트를 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[5]` | …당하는 기능이에요. (위치, 무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[9]` | …된 목록을 ④의 답과 줄마다 대조해요. (화면 위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[11]` | …자동으로 기억된 항목을 모두 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[5]` | … 기능이에요. (이름·위치, 무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[9]` | …어, ④의 답과 줄마다 대조해요. (화면 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[11]` | …실습 중 기억된 내용을 모두 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[3]` | …금제 포함 여부, 가장 낮은 유료 단계에서도 되는지: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[5]` | …지 찾아봐요. (이름·위치, 무료 요금제 포함 여부: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[9]` | …을 열어, ④의 답과 줄마다 대조해요. (화면 위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[11]` | … 정보에서 가짜 정보를 모두 지워요. (지우는 방법: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[4]` | …실하지 않아요. 못 찾으면 '무료 대안'대로 해요. (TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[6]` | …실하지 않아요. 못 찾으면 '무료 대안'대로 해요. (TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[10]` | …된 목록을 ④의 답과 줄마다 대조해요. (화면 위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[12]` | …자동으로 기억된 항목을 모두 지워요. (지우는 방법: TODO(확인 필요)) |

</details>

<details><summary>3-5 사용량 아끼기 — 무료 한도 안에서 똑똑하게 — 60개 (<code>content/lessons/3/3-5.json</code>)</summary>

| 필드 | 앞뒤 글 |
| --- | --- |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.chatgpt.steps[5]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.claude.steps[5]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[3]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.gemini.steps[5]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner0.practice.byAi.none.steps[6]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.chatgpt.steps[6]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.claude.steps[6]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.gemini.steps[6]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.beginner.practice.byAi.none.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[6]` | …해요. (고르는 곳·무료 요금제에서 고를 수 있는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.chatgpt.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[6]` | …해요. (고르는 곳·무료 요금제에서 고를 수 있는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.claude.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[6]` | …해요. (고르는 곳·무료 요금제에서 고를 수 있는지: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.gemini.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[7]` | …실습은 처음 정해진 그대로 해도 돼요. (고르는 곳: TODO(확인 필요)) |
| `byLevel.intermediate.practice.byAi.none.steps[8]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[6]` | …대화 B] 글을 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.chatgpt.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[6]` | …대화 B] 글을 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.claude.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[1]` | 새 대화를 열어요. (버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[4]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[6]` | …대화 B] 글을 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.gemini.steps[7]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[1]` | …로 가입할 수 있어요. (가입 화면 순서·버튼 이름: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[2]` | …나와도 결제하지 않고 무료로 계속해요. (안내 화면: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[5]` | 새 대화를 열어요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[7]` | …대화 B] 글을 보내요. (새 대화 버튼 이름·위치: TODO(확인 필요)) |
| `byLevel.advanced.practice.byAi.none.steps[8]` | …한도를 세는 방식·안내 문구·다시 쓸 수 있는 시간: TODO(확인 필요)) |

</details>
<!-- content-check:end -->
