import type { ReactNode, Ref } from 'react';
import { UI_TEXT } from '../lib/ui-text';

// '내 AI' 알약 모양(훅·파일 읽기 없음). 서버 머리의 fallback과 클라이언트 MyAiControl이 같이 써요.
// caret은 서버에서 그린 아이콘을 받아요(Icon은 빌드 때 파일을 읽는 서버 컴포넌트라서).
// onClick·expanded·buttonRef는 MyAiControl이 시트를 열 때만 넘겨요.

export function AiPill({
  label,
  full,
  caret,
  onClick,
  expanded,
  controls,
  buttonRef,
}: {
  label?: string;
  full?: string;
  caret: ReactNode;
  onClick?: () => void;
  expanded?: boolean;
  controls?: string;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  const t = UI_TEXT.header;
  const shown = label ?? t.myAiEmpty;
  return (
    <button
      ref={buttonRef}
      type="button"
      className="pill"
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={controls}
      aria-label={`${t.myAiOpen}: ${full ?? shown}`}
      title={full ?? shown}
      onClick={onClick}
    >
      <i className={label ? undefined : 'empty'} />
      <span className="pill-txt">{shown}</span>
      {caret}
    </button>
  );
}
