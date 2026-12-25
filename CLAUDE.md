# CLAUDE.md

할 일은 카드(Issue) 한 장씩 오고, 카드에 적힌 것만 바꿉니다. 일하는 기준은 엔진(허브 `engine/scope.mjs`)이 카드와 함께 줍니다.

- `.github/`와 `.claude/`는 고치지 않습니다. 커밋·푸시·PR은 엔진이 합니다.
- 메모(.md)는 카드가 메모를 고치라고 할 때만 고칩니다.

## 이 저장소 추가 규칙 (공개 저장소 · AI 입문 교육 사이트)

- 스택: Next.js 15 + TypeScript, Vercel 배포, DB는 Neon Postgres(`DATABASE_URL`, 서버 코드에서만). 레슨 내용은 저장소 파일. 계정은 아이디·비밀번호 직접 인증(`crypto.scrypt` 해시, DB 세션 + httpOnly 쿠키) — 인증·세션·DB 스키마 코드는 카드에 적힌 경우에만 바꾸고, 비밀번호·복구 코드는 해시만 저장하며 로그·응답·PR 설명(`.orch/done.json`)에 평문으로 남기지 않습니다. DB 테스트는 CI의 PostgreSQL(가짜 데이터)로만 하고 운영 DB에 접근하지 않습니다.
- 목적·커리큘럼·원칙은 [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md)를 따릅니다.
- **레슨·퀴즈는 [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md)를 반드시 따릅니다** — 학습자용 문장은 모두 해요체('합니다'체 금지), 구체적 장면으로 시작, 흔한 오해 하나, 정의 암기 퀴즈 금지(상황 판단·오해 잡기·적용), 그럴듯한 오답, 해설에 오답 이유까지.
- **독자는 완전 초보**입니다. 레슨 문장은 짧게, 전문용어는 처음 나올 때 일상 비유로 풀고 용어사전에 넣습니다. 게임 테마는 쓰지 않습니다.
- 지원 AI는 ChatGPT·Claude·Gemini·안 써봄 네 가지입니다. 사용자는 여러 AI와 AI별 요금제를 고르고 설정에서 바꿀 수 있습니다. AI·요금제별로 다른 내용(버튼 위치·기능 이름·요금제에 포함되는지)은 AI별 블록과 요금제 표시(`content/providers.json`)로 나누고, 내 요금제로 안 되는 실습에는 무료 대안을 둡니다.  확실하지 않은 최신 UI 정보는 지어내지 말고 `TODO(확인 필요)`로 남깁니다.
- 유료 AI API를 호출하는 코드를 넣지 않습니다.
- **실데이터 금지**: 실명·연락처·키 등을 코드·테스트·문서·로그·PR 설명(`.orch/done.json`)에 쓰지 않습니다. 이 저장소와 Actions 로그는 공개입니다.
- 운영 방식과 환경 변수는 [docs/ORCH_MANUAL.md](docs/ORCH_MANUAL.md)에 있습니다.

## 디자인 스킬 Impeccable (허브와 같은 내용)

1. 화면(UI) 일은 `.claude/skills/impeccable` 스킬을 따릅니다. 이 사이트는 **Learn(읽기·학습) 화면**입니다: 읽기 쉬움·차분한 톤이 장식보다 먼저입니다. **데스크톱 웹과 모바일을 둘 다 설계**합니다(`docs/PROJECT_PLAN.md` '화면' 절). 화면 일은 두 크기(1280×800, 390×844) 모두에서 확인합니다.
2. 기존 화면을 고치는 일은 refinement입니다. 카드에 '새 디자인'이 없으면 기존 색·컴포넌트·문구를 유지합니다.
3. `PRODUCT.md`가 있고, 디자인 방향은 `docs/design/README.md`(확정 시안 `docs/design/comp-lesson.html`)입니다. `DESIGN.md`는 Impeccable 규칙대로 첫 화면을 만든 뒤 그 결과에서 씁니다. 그림은 사진·이미지 생성·손으로 그린 SVG 일러스트를 쓰지 않고, Phosphor duotone 아이콘 기반 도식으로 만듭니다(`docs/design/README.md` IMAGES 절).
4. 엔진 실행 환경에서는 스킬의 실행 파일(`scripts/impeccable`)을 돌리지 않고 "Launcher unavailable" 절차를 따릅니다. 문서와 코드가 다르면 코드가 기준입니다.
