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
  frame: {
    toc: '목차',
    rail: '용어와 실습',
    skip: '본문으로 바로 가요',
  },
  home: {
    lede: '코딩을 몰라도 AI를 자유자재로 쓰는 법을 배우는 곳이에요.',
    status: '지금은 화면을 만드는 중이에요. 레슨은 곧 여기서 읽을 수 있어요.',
    modulesTitle: '배울 순서',
    railTitle: '이렇게 공부해요',
    railBody: [
      '레슨 하나는 10분 안팎이에요.',
      '실습은 내가 쓰는 AI 창을 옆에 띄우고 따라 해요.',
      '모르는 말은 오른쪽 용어 칸에서 바로 찾아봐요.',
    ],
  },
  survey: {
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
