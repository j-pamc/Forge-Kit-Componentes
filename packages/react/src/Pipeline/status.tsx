/** Status icon drawn before the label of a pipeline stage (Pipeline only, not the diagram core). */
import { Icon } from '../Icon';
import type { DiagramNode } from '../Diagram/layout';

export const statusIcon = (node: DiagramNode, labelY: number) => {
  if (!node.status || !node.icon) return undefined;
  return (
    <g
      className="fkc-diagram__icon fkc-diagram__icon--leading"
      data-fkc-icon={node.icon}
      data-fkc-status={node.status}
      transform={`translate(8 ${Math.max(4, labelY - 14)})`}
    >
      {node.icon === 'ring' ? <circle className="fkc-diagram__status-ring" cx={8} cy={8} r={6} /> : <Icon name={node.icon} size="sm" />}
    </g>
  );
};
