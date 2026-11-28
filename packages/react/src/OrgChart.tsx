'use client';

import { forwardRef } from 'react';
import { Hierarchy } from './Hierarchy';
import type { DiagramProps } from './Diagram';

export interface OrgNode {
  /** Stable id used by onSelect and by the collapse state. */
  id: string;
  /** Visible node name. */
  label: string;
  /** Supporting text shown under the name. */
  description?: string;
  /** Child nodes displayed as a nested branch. */
  children?: OrgNode[];
}

export interface OrgChartProps
  extends Omit<
    DiagramProps,
    'nodes' | 'edges' | 'label' | 'layout' | 'direction' | 'arrows' | 'selected' | 'onNodeToggle' | 'alternative' | 'onNodeMove'
  > {
  /** Root node of the hierarchy. */
  root: OrgNode;
  /** Layout direction: vertical puts children below, horizontal beside the parent. */
  orientation?: 'vertical' | 'horizontal';
  /** Accessible name of the chart. */
  label?: string;
  /** Called with the node id when a card is activated. */
  onSelect?: (id: string) => void;
  /** Adds a toggle to each branch so it can be collapsed and expanded. */
  collapsible?: boolean;
}

/**
 * @deprecated Use `Hierarchy` with `value` instead.
 * `<OrgChart root={r} />` becomes `<Hierarchy value={r} />`.
 */
export const OrgChart = forwardRef<HTMLElement, OrgChartProps>(function OrgChart(
  {
    root,
    orientation = 'vertical',
    label,
    onSelect,
    collapsible = false,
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
      value={root}
      orientation={orientation}
      label={label}
      onSelect={onSelect}
      collapsible={collapsible}
    />
  );
});

OrgChart.displayName = 'OrgChart';
