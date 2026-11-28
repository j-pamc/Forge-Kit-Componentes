/** Shared tree model, exported for components that render the library Tree (FX1). */
import type { ReactNode } from 'react';

export interface TreeNode {
  /** Stable id used by expanded, selected and checked. */
  id: string;
  /** Visible node name. */
  label: string;
  /** Child nodes; a node with children is an expandable branch. */
  children?: TreeNode[];
  /** Skips the node in navigation and prevents selection. */
  disabled?: boolean;
  /** Cell content keyed by column id, used by the treegrid mode. */
  cells?: Record<string, ReactNode>;
}

export type TreeParentMap = Map<string, string | null>;

/** Parent id of every node in the hierarchy (null for roots).
 * This is the model `Tree` already builds internally; it is shared so consumers
 * that feed the tree with flat data do not keep a second parent map. */
export function parentMapFromNodes(nodes: TreeNode[]): TreeParentMap {
  const map: TreeParentMap = new Map();
  const walk = (items: TreeNode[], parentId: string | null) => {
    for (const node of items) {
      map.set(node.id, parentId);
      if (node.children?.length) walk(node.children, node.id);
    }
  };
  walk(nodes, null);
  return map;
}
