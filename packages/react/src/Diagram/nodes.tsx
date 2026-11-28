/** Node decorations of the public Diagram (avatars, toggles and data), kept out of the core the flow editor carries. */
import type { CSSProperties } from 'react';
import { Icon } from '../Icon';
import { round, type DiagramNode } from './layout';

/** The data attributes only the hierarchy and the pipeline set on a node. */
export const nodeAttrs = (node: DiagramNode): Record<string, unknown> => ({
  'data-fkc-root': node.root ? '' : undefined,
  'data-fkc-branch': node.branch,
  'data-fkc-status': node.status,
  style: node.color ? ({ '--fkc-branch-color': node.color } as CSSProperties) : undefined
});

/** The avatar of an org card, with the left inset its label needs. */
export const avatar = (node: DiagramNode, nodeHeight: number) => {
  if (!node.avatar && !node.initials) return null;
  const size = Math.min(40, nodeHeight - 16);
  const x = 10;
  const y = (nodeHeight - size) / 2;
  const content = (
    <g className="fkc-diagram__avatar" data-fkc-avatar={node.avatar ? 'image' : 'initials'}>
      {node.avatar ? (
        <image
          className="fkc-diagram__avatar-image"
          href={node.avatar}
          x={x}
          y={y}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <>
          <circle className="fkc-diagram__avatar-bg" cx={x + size / 2} cy={y + size / 2} r={size / 2} />
          <text className="fkc-diagram__initials" x={x + size / 2} y={y + size / 2 + 4} textAnchor="middle">
            {node.initials}
          </text>
        </>
      )}
    </g>
  );
  return { content, inset: x + size + 10 };
};

/** The expand or collapse toggle under an expandable node. */
export const toggle = (
  node: DiagramNode,
  at: { x: number; y: number; width: number; height: number },
  label: string,
  onToggle?: (id: string) => void
) => (
  <g
    className="fkc-diagram__toggle"
    transform={`translate(${round(at.x + at.width / 2)} ${round(at.y + at.height)})`}
    role="button"
    tabIndex={0}
    aria-label={label}
    aria-expanded={node.expanded ?? false}
    onClick={(event) => {
      event.stopPropagation();
      onToggle?.(node.id);
    }}
    onKeyDown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        onToggle?.(node.id);
      }
    }}
  >
    <circle className="fkc-diagram__toggle-ring" r={9} />
    <Icon name={node.expanded ? 'minus' : 'plus'} size="sm" className="fkc-diagram__toggle-glyph" />
  </g>
);
