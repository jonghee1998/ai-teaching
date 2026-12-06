# Step 2/2: 9·10장 다시 다듬기

## 바꾼 파일
- content/lessons/9/9-1.json ~ 9-4.json
- content/lessons/10/10-1.json ~ 10-4.json
- tests/lesson-ch9.test.mjs, tests/lesson-ch10.test.mjs, tests/lesson-ch5.test.mjs (레슨 테스트만)
- 렌더 코드·glossary.json·.github/·scripts/orch/는 바꾸지 않았어요(9·10장에 새 용어가 생기지 않아 기존 용어 id만 레슨 terms에 더했어요).

## 변경 요약
- 9-1 예약 실행: 첫 소제목에서 예약 실행을 '내가 없을 때 시작하는 대화'로 풀고, 3장의 프롬프트·6-4의 에이전트와 잇고, 어디서 만나는지(AI 앱 예약 기능, 코딩 에이전트 7-1, GitHub Actions 5-8)를 표로 보여 줘요. 지시문 네 가지는 따로 소제목으로 나눴고, 주기·사용량은 '조금 더'로 옮겼어요. 2026-12-06 major + summary.
- 9-2 서브에이전트: '대화가 길어지면 처음 조건을 잊어요' 소제목을 먼저 두고 에이전트(6-4)·코딩 에이전트(7-1)·컨텍스트 창(2장)을 표로 다시 짚어요. 서브에이전트의 정의·도식·만나는 곳(하네스 6-5마다 다름)·사용량을 한 소제목에 모았어요. 2026-12-06 major + summary.
- 9-3 검수 분리: 7-2의 일하는 순서와 이어 계획·구현·검수 뜻을 목록으로 먼저 풀고, 자동 검사(CI)가 7장 테스트와 어떻게 다른지, PR 화면에서 만나는 곳(Actions 5-8)을 더했어요. 새 대화 검수를 7-4의 새 세션과 이었어요. 2026-12-06 major + summary. 9-4는 자동화를 9-1과, 사람 확인을 6-6 승인 요청·7-2 PR과 이어 minor.
- 10장: 10-1에 '결과물을 두는 곳' 표(내 컴퓨터 필수 · GitHub 비공개 저장소 권장 · 인터넷 공개(배포) 선택)를 더하고, 10-4에 커밋·비공개 저장소 push와 '배포(5-12)는 하지 않아도 졸업이에요'를 적었어요. 10-2(완료 기준 7-4)·10-3(새 대화 검토 9-3)은 앞 장 참조만 더해 minor. 레슨 id는 모두 그대로예요.
- 테스트: 9장 링크·진도 기록 검사와 10장 '배포 선택' 검사를 더했어요. 9장이 GitHub·Actions를 5장에서 배운 도구 이름으로 쓰게 되어, ch9의 실명 검사는 저장소 주소(github.com 등)만 막게, ch5의 '9장에 Actions 없음' 검사는 '9장의 Actions 언급은 5-8을 가리킨다'로 바꿨어요.

## 완료 기준 확인
- ✅ 형식 3 검사 통과·'해 보기' 없음: `tests/lesson-ch9.test.mjs`·`tests/lesson-ch10.test.mjs`에서 여덟 레슨 모두 `validateLesson`·`lessonStyleProblems`·`v3StructureProblems` 오류 0건(pass 22 / fail 0). content/lessons/9·10에서 `해 ?보기` 검색 결과 0건. `npm run test:build` pass 10 / fail 0(빌드된 HTML에 '해 보기' 없음 포함).
- ✅ npm test: tests 984, pass 974, fail 0, skipped 10(skipped는 빌드 산출물이 있어야 도는 build-meta이고, 위 `npm run test:build`로 따로 통과).
- ✅ npm run typecheck: 오류 없음.
- ✅ npm run build: 성공.
- screens: 이 환경에서 실행 불가 — PR의 CI screens 결과로 확인
- ✅ 그 밖: `npm run pii-scan` 개인정보 패턴 없음, `node scripts/orch/doc-sync.mjs` 영향 규칙 누락 없음.
- ✅ .orch/SUMMARY.md 기록(이 파일).

## 참고
- 9-1의 '코딩 에이전트 예약'은 '도구에 따라 할 수 있어요'로만 썼고, 예약 기능 이름·요금제는 지어내지 않고 공식 도움말에서 확인하라고 적었어요(기존 문장 유지).
- Docs-Impact: none - 레슨 내용·레슨 테스트만 바꾸고 구조·스택·커리큘럼 장 제목은 그대로예요.
