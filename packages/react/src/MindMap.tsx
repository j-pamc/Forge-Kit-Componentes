'use client';

import { forwardRef } from 'react';
import { Hierarchy } from './Hierarchy';
import type { DiagramProps } from './Diagram';

export interface MindNode {
  /** Stable id used by onSelect and by the collapse state. */
  id: string;
  /** Visible name of the idea. */
  label: string;
  /** Supporting text under the name. */
  description?: string;
  /** Branches growing from this idea. */
  children?: MindNode[];
}

export interface MindMapProps
  extends Omit<DiagramProps, 'nodes' | 'edges' | 'label' | 'layout' | 'direction' | 'arrows' | 'selected' | 'onNodeToggle' | 'alternative'> {
  /** The central idea. */
  root: MindNode;
  /** Accessible name of the map. */
  label?: string;
  /** Called with the node id when a node is activated. */
  onSelect?: (id: string) => void;
  /** Lets every branch except the root be collapsed (default true). */
  collapsible?: boolean;
  /** Ids of the branches collapsed at the start. */
  defaultCollapsed?: string[];
}

/**
 * @deprecated Use `Hierarchy` with `layout="mind"` instead.
 * `<MindMap root={r} />` becomes `<Hierarchy value={r} layout="mind" />`.
 */
export const MindMap = forwardRef<HTMLElement, MindMapProps>(function MindMap(
  {
    root,
    label,
    onSelect,
    collapsible = true,
    defaultCollapsed,
    nodeWidth = 160,
    nodeHeight = 56,
    texts,
    className,
    onNodeMove: _onNodeMove,
    defaultValue: _defaultValue,
    onChange: _onChange,
    ...rest
  },
  ref
) {
  return (
    <Hierarchy
      {...rest}
      ref={ref}
      className={className}
      value={root}
      layout="mind"
      label={label}
      onSelect={onSelect}
      collapsible={collapsible}
      defaultCollapsed={defaultCollapsed}
      nodeWidth={nodeWidth}
      nodeHeight={nodeHeight}
      texts={texts}
    />
  );
});

MindMap.displayName = 'MindMap';
