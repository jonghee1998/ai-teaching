// 화면 고정 문구(버튼·안내·탭 이름). 학습자가 읽는 문장이라 해요체만 씁니다.
// tests/tone.test.mjs가 이 값들을 모두 해요체로 검사합니다.

export const UI_TEXT = {
  header: {
    homeLabel: '처음 화면으로 가요',
    myAi: '내 AI',
    myAiEmpty: '아직 안 골랐어요',
    myAiOpen: '내 AI 구성을 열어요',
    change: '바꾸기',
    changeLabel: '내 AI 구성과 수준을 바꿔요',
    feedback: '의견 보내기',
  },
  /** 의견 보내기 시트(components/FeedbackSheet.tsx) */
  feedback: {
    open: '의견 보내기',
    title: '의견 보내기',
    lede: '어렵거나 틀린 곳, 고쳤으면 하는 점을 알려 주세요. 로그인하지 않아도 보낼 수 있어요.',
    kindTitle: '어떤 의견인가요?',
    bodyLabel: '내용',
    bodyHint: '어디가 어땠는지 적어 주면 고칠 때 큰 도움이 돼요.',
    remaining: '남은 글자',
    attachTitle: '함께 보내는 정보',
    attachPage: '화면',
    attachLesson: '레슨',
    attachLevel: '수준',
    attachAi: '내 AI',
    attachNoAi: '아직 안 골랐어요',
    close: '닫기',
    send: '보내기',
    sending: '보내고 있어요',
    retry: '다시 보내기',
    cancel: '취소',
    sentTitle: '고마워요!',
    sentBody: '보내 준 의견은 내용을 고칠 때 꼭 읽어 볼게요.',
    errNetwork: '인터넷 연결이 불안정해서 보내지 못했어요. 적은 내용은 그대로 있으니 다시 보내 주세요.',
    errInvalid: '보낸 내용을 확인하지 못했어요. 내용을 살펴본 뒤 다시 보내 주세요.',
    errLimited: '짧은 시간에 의견을 많이 보냈어요. 잠시 뒤 다시 보내 주세요.',
    errFailed: '지금은 의견을 보내지 못했어요. 잠시 뒤 다시 보내 주세요.',
  },
  /** 상단 '내 AI' 시트(docs/design/comp-account-sheet-d.png) */
  sheet: {
    title: '내 AI 구성',
    lede: '실습 안내가 이 구성에 맞춰 바뀌어요.',
    close: '닫기',
    remove: '빼기',
    removeLabel: '구성에서 빼요',
    add: 'AI 추가하기',
    addTitle: '더할 AI를 골라요',
    none: '안 써봄',
    noneNote: '실습할 때 무료로 가입하는 법을 알려 드려요. 다른 AI를 더하면 안 써봄은 빠져요.',
    addNoneNote: '안 써봄을 더하면 다른 AI는 빠져요.',
    empty: '아직 고른 AI가 없어요. 아래에서 더해 주세요.',
    planPending: '일부 요금제 이름과 포함 기능은 아직 확인 중이라 조금 다를 수 있어요.',
    levelTitle: '내 수준',
    levelLede: '설명의 깊이가 이 수준에 맞춰 바뀌어요.',
    sharedNote: '지금은 공유 링크에 담긴 설정으로 보고 있어요. 저장하면 내 설정이 되고 주소에서 빠져요.',
    loading: '저장된 설정을 불러오고 있어요.',
    save: '저장',
    saving: '저장하고 있어요',
    cancel: '취소',
    needAi: 'AI를 하나 이상 골라 주세요.',
    needPlan: '고른 AI마다 요금제를 골라 주세요. 모르면 잘 모르겠음을 골라요.',
    savedAccount: '계정에 저장했어요.',
    savedBrowser: '이 브라우저에 저장했어요. 로그인하면 계정으로 옮겨져요.',
    dropped: '그사이 다른 계정으로 바뀌어서 저장하지 않았어요. 새로 고친 뒤 다시 해 주세요.',
    failed: '저장하지 못했어요. 잠시 뒤 다시 해 주세요.',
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
    stuckHint: '어디가 어려웠는지 알려 주면 설명을 더 쉽게 고쳐요.',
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
    quizAnswer: '정답',
    quizHint: '보기를 고르면 바로 정답과 해설이 나와요. 한 번 고르면 바꿀 수 없어요.',
    quizRight: '맞았어요.',
    quizWrong: '아쉬워요.',
    quizPicked: '내가 고른 답',
    quizSaving: '결과를 저장하고 있어요.',
    quizSaved: '결과를 저장했어요.',
    quizSaveFailed: '결과를 저장하지 못했어요. 다시 눌러 주세요.',
    quizRetry: '다시 저장하기',
    endTitle: '이 레슨을 끝까지 봤나요?',
    endLede: '다 읽었으면 눌러 주세요. 왼쪽 목차와 처음 화면에 표시돼요.',
    done: '다 봤어요',
    doneSaving: '저장하고 있어요',
    doneSaved: '이 레슨을 다 봤어요.',
    doneFailed: '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.',
    tocDone: '(다 봤어요)',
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
  /** 내용 변경 표시(레슨 '업데이트됨'·'다시 보기 권장', 홈 '새 소식') */
  updates: {
    updated: '업데이트됨',
    updatedLabel: '지난번에 본 뒤로 이 레슨이 조금 바뀌었어요',
    reviewTitle: '다시 보기 권장',
    reviewLede: '이 레슨을 끝낸 뒤에 중요한 내용이 바뀌었어요. 바뀐 점만 읽어 봐도 돼요.',
    newsTitle: '새 소식',
    newsLede: '공부를 시작한 뒤에 새로 생긴 레슨이에요. 원할 때 골라 봐요.',
    newsOpen: '읽어 보기',
  },
  home: {
    lede: '코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳이에요.',
    start: '시작하기',
    startNote: '내 수준과 쓰는 AI를 고르면, 거기에 맞춰 설명과 실습을 보여 드려요. 1분이면 돼요.',
    continue: '이어서 하기',
    seenSuffix: '봤어요',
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
    unsure: { label: '잘 모르겠어요', who: '다섯 문제를 풀면 알맞은 수준을 추천해 드려요. 나중에 바꿀 수 있어요.' },
    /** 수준 진단('잘 모르겠어요'를 고르면 열려요 — app/start/DiagnosisPanel.tsx) */
    diagnosis: {
      title: '다섯 문제로 수준 찾기',
      hint: '아는 만큼만 골라요. 틀려도 괜찮아요. 고르면 바로 정답과 해설이 나와요.',
      progress: '문제를 다 풀면 추천 수준이 나와요.',
      recommendLead: '추천 수준은',
      recommendTail: '이에요.',
      recommendTag: '추천',
      pickHint: '추천은 참고예요. 다른 수준이 더 맞을 것 같으면 골라서 정해도 돼요.',
      confirm: '이 수준으로 정해요',
      confirmed: '수준을 정했어요. 아래에서 쓰는 AI를 고르면 시작할 수 있어요.',
      retry: '처음부터 다시 풀어요',
      needConfirm: '진단을 마치고 수준을 정하면 시작할 수 있어요.',
    },
    /** AI 선택지 표시 이름. 순서는 AI_IDS와 같아요. */
    ais: {
      chatgpt: 'ChatGPT',
      claude: 'Claude',
      gemini: 'Gemini',
      none: '안 써봄',
    },
  },
  /** 관리 화면(/admin, components/AdminView.ts). 관리자만 보지만 같은 해요체로 써요. */
  admin: {
    title: '관리',
    lede: '가입한 사람과 보내 준 의견을 여기서 살펴봐요.',
    viewerTail: '님으로 보고 있어요.',
    tabsLabel: '관리 화면 탭',
    tabs: {
      users: '가입자',
      feedback: '피드백',
    },
    users: {
      heading: '가입자',
      empty: '아직 보여 줄 가입자 정보가 없어요. 가입자 목록과 진도는 곧 여기에 보여요.',
    },
    feedback: {
      heading: '피드백',
      empty: '아직 보여 줄 의견이 없어요. 사람들이 보낸 의견은 곧 여기에 모여요.',
    },
  },
} as const;

/** 장 번호를 화면 문구로 바꿔요. 예: 1 → '1장' */
export function chapterLabel(n: number): string {
  return `${n}장`;
}

/** 확인 문제 점수 문구. 예: (2, 3) → '3문제 중 2문제를 맞혔어요.' */
export function quizScoreText(correct: number, total: number): string {
  return `${total}문제 중 ${correct}문제를 맞혔어요.`;
}

/** 홈 '이어서 하기' 옆 안내. 본 적이 있으면 이어서, 없으면 처음부터. 예: '레슨 1.2 브라우저와 인터넷부터 이어서 봐요.' */
export function continueNote(number: string, title: string, seenBefore: boolean): string {
  return seenBefore ? `레슨 ${number} ${title}부터 이어서 봐요.` : `레슨 ${number} ${title}부터 차근차근 시작해요.`;
}

/** 모듈 진도를 읽어 주는 글. 예: '1장 레슨 4개 중 2개를 봤어요' */
export function moduleCountLabel(chapter: string, seen: number, total: number): string {
  return `${chapter} 레슨 ${total}개 중 ${seen}개를 봤어요`;
}

/** 객체 안의 모든 문자열 값을 모아요(테스트용). */
export function collectStrings(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((v) => collectStrings(v, out));
  else if (node && typeof node === 'object') Object.values(node).forEach((v) => collectStrings(v, out));
  return out;
}
