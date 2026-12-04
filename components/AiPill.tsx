import type { ReactNode } from 'react';
import { UI_TEXT } from '../lib/ui-text';

// '내 AI' 알약 모양(훅·파일 읽기 없음). 서버 머리와 클라이언트 MyAiPill이 같이 써요.
// caret은 서버에서 그린 아이콘을 받아요(Icon은 빌드 때 파일을 읽는 서버 컴포넌트라서).

export function AiPill({ label, full, caret }: { label?: string; full?: string; caret: ReactNode }) {
  const t = UI_TEXT.header;
  const shown = label ?? t.myAiEmpty;
  return (
    <button
      type="button"
      className="pill"
      aria-haspopup="dialog"
      aria-label={`${t.myAiOpen}: ${full ?? shown}`}
      title={full ?? shown}
    >
      <i className={label ? undefined : 'empty'} />
      <span className="pill-txt">{shown}</span>
      {caret}
    </button>
  );
}
