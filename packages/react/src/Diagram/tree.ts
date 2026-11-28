/** The tree layout of the public Diagram: a forest laid out root by root along the sibling axis. */
import { layoutTree, type TreeNodeInput } from '@forgekc/behaviors';
import { GAP_X, GAP_Y, type DiagramEdge, type DiagramNode, type DiagramTreeLayout, type Point } from './layout';

export const treeLayout: DiagramTreeLayout = (nodes, edges, options) => {
  const ids = new Set(nodes.map((node) => node.id));
  const children = new Map<string, string[]>(nodes.map((node) => [node.id, []]));
  const parent = new Map<string, string>();
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to || parent.has(edge.to)) continue;
    // an edge that would close a cycle is skipped
    let ancestor: string | undefined = edge.from;
    let cycle = false;
    while (ancestor !== undefined) {
      if (ancestor === edge.to) {
        cycle = true;
        break;
      }
      ancestor = parent.get(ancestor);
    }
    if (cycle) continue;
    parent.set(edge.to, edge.from);
    children.get(edge.from)!.push(edge.to);
  }
  const build = (id: string): TreeNodeInput => ({ id, children: children.get(id)!.map(build) });
  const roots = nodes.filter((node) => !parent.has(node.id)).map((node) => node.id);

  const positions: Record<string, Point> = {};
  let offset = 0;
  const down = options.direction === 'down';
  for (const root of roots) {
    const result = layoutTree(build(root), { ...options, gapX: GAP_X, gapY: GAP_Y });
    for (const [id, position] of Object.entries(result.positions)) {
      positions[id] = down ? { x: position.x + offset, y: position.y } : { x: position.x, y: position.y + offset };
    }
    offset += (down ? result.bounds.width : result.bounds.height) + GAP_X * 2;
  }
  return positions;
};
