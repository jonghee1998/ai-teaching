// 화면 고정 문구(버튼·안내·탭 이름). 학습자가 읽는 문장이라 해요체만 씁니다.
// tests/tone.test.mjs가 이 값들을 모두 해요체로 검사합니다.

export const UI_TEXT = {
  header: {
    homeLabel: '처음 화면으로 가요',
    myAi: '내 AI',
    myAiEmpty: '아직 안 골랐어요',
    myAiOpen: '내 AI 구성을 열어요',
    change: '바꾸기',
    feedback: '의견 보내기',
  },
  tabs: {
    label: '화면 이동',
    learn: '배우기',
    glossary: '용어',
    progress: '내 진도',
    soon: '곧 열려요',
  },
  diagram: {
    /** 도식 캡션 앞 이름. 예: '도식 1.3' */
    label: '도식',
  },
  lesson: {
    /** 레슨 번호 앞 이름. 예: '레슨 1.3' */
    label: '레슨',
    tocNext: '다음 장',
    tocOpen: '이 장의 레슨 목록',
    summary: '3줄 요약',
    body: '차근차근 알아봐요',
    note: '알아두기',
    stuck: '이해 안 돼요',
    stuckSoon: '쉬운 설명 다시 보기는 곧 열려요.',
    practice: '내 AI에서 해 보기',
    practiceTags: {
      free: '무료로 가능',
      paid: '유료 요금제가 필요해요',
      load: { light: '사용량 가벼움', medium: '사용량 보통', heavy: '사용량 많음' },
    },
    material: '예시 자료',
    materialNote: '모두 지어낸 내용이에요. 그대로 복사해 써요.',
    check: '확인할 것',
    selfCheck: '스스로 점검해요',
    via: '무료로 가입해서 해 봐요',
    unverifiedNote:
      '화면 이름·위치, 요금제에서 쓸 수 있는 기능, 이용 한도는 서비스 업데이트로 조금 다를 수 있어요. 화면이 다르면 비슷한 메뉴를 찾아보고, 기능이 안 보이거나 한도 안내가 뜨면 이 단계는 건너뛰어도 돼요.',
    planPending: '(요금제 이름 확인 중이에요)',
    freeAltTitle: '내 요금제로는 그대로 하기 어려워요',
    freeAltLead: '대신 이렇게 해 봐요.',
    noAiTitle: '아직 내 AI를 안 골랐어요',
    noAiBody: '쓰는 AI와 요금제를 고르면, 그 AI에 맞춘 순서와 복사할 프롬프트를 여기에 보여 드려요.',
    noAiLink: '내 AI 고르기',
    copy: '복사',
    copied: '복사했어요',
    copyFail: '길게 눌러 선택해 복사해요',
    promptLabel: '복사해서 붙여 넣을 프롬프트',
    quiz: '확인 문제',
    quizCount: '3문제',
    quizReveal: '정답과 해설 보기',
    quizAnswer: '정답',
    quizLater: '맞혔는지 채점하는 기능은 곧 열려요. 먼저 골라 보고 정답을 펼쳐 봐요.',
    prev: '이전',
    next: '다음',
    lastLesson: '지금 있는 레슨은 여기까지예요. 처음 화면으로 가요',
    termsTitle: '이 레슨의 용어',
  },
  account: {
    login: '로그인',
    loading: '잠시만요',
    nameLabel: '이름',
    nameHint: '사이트에서 부를 이름이에요.',
    idLabel: '아이디',
    idPlaceholder: '영문·숫자 4~20자',
    pwLabel: '비밀번호',
    pwPlaceholder: '8자 이상',
    pwConfirmLabel: '비밀번호 확인',
    newPwLabel: '새 비밀번호',
    codeLabel: '복구 코드',
    codePlaceholder: 'ABCD-EFGH-JKLM-NPQR',
    signupTitle: '시작하기',
    signupLede: '하던 곳부터 이어서 볼 수 있게 계정을 만들어요. 이메일은 필요 없어요.',
    terms: '이용약관',
    and: '과 ',
    privacy: '개인정보 처리방침',
    agreeAfter: '에 동의해요.',
    newTab: '(새 창에서 열려요)',
    signupHintBefore: '가입하면 ',
    signupHintStrong: '복구 코드',
    signupHintAfter: '를 한 번 보여 드려요. 비밀번호를 잊었을 때 이 코드로 다시 만들 수 있으니 사진으로 찍어 두세요.',
    signupSubmit: '계정 만들기',
    haveAccount: '이미 계정이 있어요',
    loginTitle: '다시 오셨네요',
    loginLede: '아이디와 비밀번호를 넣으면 하던 레슨으로 바로 가요.',
    loginSubmit: '로그인',
    forgot: '비밀번호를 잊었어요',
    signupLink: '회원가입',
    recoverTitle: '비밀번호 다시 만들기',
    recoverLede: '가입할 때 받은 복구 코드로 새 비밀번호를 정해요.',
    recoverSubmit: '새 비밀번호 정하기',
    recoverNoCode: '복구 코드가 없으면 계정을 되찾을 수 없어요. 새로 가입해 주세요.',
    formError: '입력한 내용을 다시 확인해 주세요.',
    codeTitleSignup: '복구 코드를 받았어요',
    codeTitleRecover: '새 복구 코드를 받았어요',
    codeLedeSignup: '비밀번호를 잊었을 때 이 코드로 다시 만들 수 있어요. 이 화면을 벗어나면 다시 볼 수 없어요.',
    codeLedeRecover: '새 비밀번호로 로그인했어요. 다음에 또 잊으면 이 새 코드를 써요.',
    codeOldInvalid: '이전 코드는 이제 못 써요.',
    codePhoto: '사진으로 찍어 두세요.',
    codeCopy: '복사',
    codeCopied: '복사했어요',
    codeCopyFail: '복사가 안 됐어요. 코드를 길게 눌러 선택해 복사해요.',
    codeConfirm: '확인했어요',
    codeRegion: '복구 코드',
  },
  frame: {
    toc: '목차',
    rail: '용어와 실습',
    skip: '본문으로 바로 가요',
  },
  home: {
    lede: '코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳이에요.',
    start: '시작하기',
    startNote: '내 수준과 쓰는 AI를 고르면, 거기에 맞춰 설명과 실습을 보여 드려요. 1분이면 돼요.',
    modulesTitle: '배울 순서',
    modulesLede: '1장부터 차례로 읽으면 돼요. 앞 장을 알면 다음 장이 쉬워져요.',
    openLesson: '첫 레슨 읽기',
    soon: '준비 중이에요',
    railTitle: '이렇게 공부해요',
    railBody: [
      '레슨 하나는 10분 안팎이에요.',
      '실습은 내가 쓰는 AI 창을 옆에 띄우고 따라 해요.',
      '모르는 말은 오른쪽 용어 칸에서 바로 찾아봐요.',
    ],
  },
  survey: {
    title: '시작하기 전에 세 가지만 골라요',
    lede: '고른 내용에 맞춰 설명의 깊이와 실습 안내가 달라져요. 나중에 언제든 바꿀 수 있어요.',
    levelTitle: '내 수준',
    levelHint: '가장 가까운 것 하나를 골라요.',
    aiTitle: '쓰는 AI',
    aiHint: '쓰는 AI를 모두 골라요. 안 써봄을 고르면 다른 AI는 빠져요.',
    planTitle: '요금제',
    planHint: '고른 AI마다 요금제를 골라요. 모르면 잘 모르겠음을 골라요.',
    planPendingNote: '일부 요금제 이름과 포함 기능은 아직 확인 중이라 조금 다를 수 있어요.',
    planEmpty: '쓰는 AI를 먼저 고르면 여기에 나와요.',
    planNone: '안 써봄을 골랐으니 요금제는 고를 필요가 없어요. 실습할 때 무료로 가입하는 법을 알려 드려요.',
    done: '이대로 시작해요',
    needMore: '세 가지를 모두 고르면 시작할 수 있어요.',
    saveLater: '고른 내용은 저장돼요. 로그인했으면 계정에, 아니면 이 브라우저에 남아요.',
    saving: '저장하고 있어요',
    /** 수준 선택지: 이름과 '이런 사람' 예시. 순서는 LEVELS와 같아요. */
    levels: {
      beginner0: { label: '왕초보', who: '파일·폴더도 헷갈리고, AI는 거의 안 써 봤어요.' },
      beginner: { label: '초보', who: 'ChatGPT로 질문이나 숙제 정도는 해 봤어요.' },
      intermediate: { label: '보통', who: 'AI를 일이나 공부에 자주 쓰고, 질문 요령도 알아요.' },
      advanced: { label: '숙련자', who: '코딩 에이전트나 자동화를 써 봤거나, 개발해 본 적이 있어요.' },
    },
    unsure: { label: '잘 모르겠어요', who: '헷갈리면 일단 왕초보로 시작해요. 나중에 바꿀 수 있어요.' },
    /** AI 선택지 표시 이름. 순서는 AI_IDS와 같아요. */
    ais: {
      chatgpt: 'ChatGPT',
      claude: 'Claude',
      gemini: 'Gemini',
      none: '안 써봄',
    },
  },
} as const;

/** 장 번호를 화면 문구로 바꿔요. 예: 1 → '1장' */
export function chapterLabel(n: number): string {
  return `${n}장`;
}

/** 객체 안의 모든 문자열 값을 모아요(테스트용). */
export function collectStrings(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((v) => collectStrings(v, out));
  else if (node && typeof node === 'object') Object.values(node).forEach((v) => collectStrings(v, out));
  return out;
}
