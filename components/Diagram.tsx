import type { CSSProperties } from 'react';
import type { Diagram as DiagramData, DiagramNode } from '../lib/curriculum';
import {
  compareLayout,
  diagramLabel,
  diagramMode,
  flowNodes,
  listNodes,
  trackTemplate,
} from '../lib/diagram-layout';
import { Icon } from './Icon';

// 레슨 도식(아이콘 설명 장표). 서버 컴포넌트, JS 없음.
// 시안: docs/design/comp-lesson-diagram.html — 데스크톱은 가로 표, 1023px 이하는 세로(CSS 미디어쿼리).
// 아이콘은 @phosphor-icons/core duotone만(Icon이 빌드 때 인라인). 아이콘은 장식이라 aria-hidden, 뜻은 글자 라벨로.
// compare·flow만 전용 배치가 있고, layers·cycle은 캡션 + 노드 목록으로 단순 나열해요.

type Props = {
  diagram: DiagramData;
  /** 레슨 id(예: '1-3'). 캡션 앞에 '도식 1.3'으로 붙어요. */
  lessonId?: string;
};

type Vars = CSSProperties & Record<`--${string}`, string>;

function Tile({ icon, soft }: { icon: string; soft?: boolean }) {
  return (
    <span className={soft ? 'dg-ic soft' : 'dg-ic'}>
      <Icon name={icon} weight="duotone" />
    </span>
  );
}

function Cell({ node, soft }: { node: DiagramNode; soft?: boolean }) {
  return (
    <div className="dg-cell">
      <Tile icon={node.icon} soft={soft} />
      <span className="dg-txt">
        <b>{node.label}</b>
        {node.note ? <small>{node.note}</small> : null}
      </span>
    </div>
  );
}

function Arrow() {
  return (
    <div className="dg-arr" aria-hidden="true">
      <Icon name="arrow-right" weight="light" />
    </div>
  );
}

function Caption({ diagram, lessonId }: Props) {
  return (
    <figcaption className="cap">
      <b>{diagramLabel(lessonId)}</b>
      {diagram.caption}
    </figcaption>
  );
}

function Compare({ diagram }: { diagram: DiagramData }) {
  const { rowLabels, columns } = compareLayout(diagram);
  const rows = rowLabels.length;
  // 행이 둘 이상이면 첫 행은 비유 쪽(미색 타일), 나머지는 실제 개념(옅은 코발트).
  const softRow = rows > 1 ? 0 : -1;
  const hasLabels = rowLabels.some(Boolean);
  const vars: Vars = {
    '--dg-cols': `repeat(${Math.max(columns.length, 1)}, minmax(0, 1fr))`,
    '--dg-rows': trackTemplate(rows, '1fr', '32px'),
    '--dg-mcols': trackTemplate(rows, 'minmax(0, 1fr)', '24px'),
  };
  return (
    <div className={hasLabels ? 'dg dg-compare' : 'dg dg-compare no-rows'} style={vars}>
      {hasLabels ? (
        <>
          <div className="dg-rows" aria-hidden="true">
            {rowLabels.map((label, r) => (
              <span key={r} style={{ gridRow: r * 2 + 1 }}>
                {label}
              </span>
            ))}
          </div>
          <div className="dg-mhead" aria-hidden="true">
            {rowLabels.map((label, r) => (
              <span key={r} style={{ gridColumn: r * 2 + 1 }}>
                {label}
              </span>
            ))}
          </div>
        </>
      ) : null}
      <div className="dg-grid">
        {columns.map((col, c) => (
          <div key={c} className={col.emphasis ? 'dg-col em' : 'dg-col'}>
            {col.cells.map((node, r) => (
              <div key={r} className="dg-slot" style={{ '--dg-at': String(r * 2 + 1) } as Vars}>
                {hasLabels ? <span className="dg-sr">{rowLabels[r]}: </span> : null}
                {node ? <Cell node={node} soft={r === softRow} /> : null}
              </div>
            ))}
            {col.cells.slice(1).map((_, i) => (
              <div key={`eq${i}`} className="dg-eq" aria-hidden="true" style={{ '--dg-at': String(i * 2 + 2) } as Vars}>
                =
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Flow({ diagram }: { diagram: DiagramData }) {
  const nodes = flowNodes(diagram);
  const vars: Vars = { '--dg-cols': `repeat(${Math.max(nodes.length, 1)}, minmax(0, 1fr))` };
  return (
    <div className="dg dg-flow" style={vars}>
      <ol className="dg-grid">
        {nodes.map((node, i) => (
          <li key={i} className="dg-step">
            {i > 0 ? <Arrow /> : null}
            <div className={node.emphasis ? 'dg-col em' : 'dg-col'}>
              <Cell node={node} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function List({ diagram }: { diagram: DiagramData }) {
  return (
    <div className="dg dg-list">
      <ul>
        {listNodes(diagram).map((node, i) => (
          <li key={i} className={node.emphasis ? 'em' : undefined}>
            <Cell node={node} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Diagram({ diagram, lessonId }: Props) {
  const mode = diagramMode(diagram.kind);
  return (
    <figure className="dg-fig">
      {mode === 'compare' ? <Compare diagram={diagram} /> : mode === 'flow' ? <Flow diagram={diagram} /> : <List diagram={diagram} />}
      <Caption diagram={diagram} lessonId={lessonId} />
    </figure>
  );
}
