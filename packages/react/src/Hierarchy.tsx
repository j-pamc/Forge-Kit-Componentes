'use client';

import { forwardRef, useMemo, useState } from 'react';
import { layoutTree, type TreeNodeInput } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Diagram, type DiagramEdge, type DiagramNode, type DiagramProps } from './Diagram';
import { GAP_X, GAP_Y } from './Diagram/layout';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export interface HierarchyNode {
  /** Stable id used by onSelect and by the collapse state. */
  id: string;
  /** Visible node name. */
  label: string;
  /** Supporting text shown under the name. */
  description?: string;
  /** Image or initials shown on an org card. */
  avatar?: string;
  /** Job title or role, shown when the description is absent. */
  role?: string;
  /** Visual tone of the node. */
  tone?: DiagramNode['tone'];
  /** Child nodes displayed as a nested branch. */
  children?: HierarchyNode[];
}

type HierarchyPartsProps = PartsProps<'root'>;

export interface HierarchyProps
  extends Omit<
    DiagramProps,
    | 'nodes'
    | 'edges'
    | 'label'
    | 'layout'
    | 'direction'
    | 'arrows'
    | 'onNodeToggle'
    | 'alternative'
    | 'onNodeMove'
    | 'defaultValue'
    | 'onChange'
  >,
    HierarchyPartsProps {
  /** Root node of the hierarchy. */
  value?: HierarchyNode;
  /** Root node used when the component is uncontrolled. */
  defaultValue?: HierarchyNode;
  /** Edit mode only: receives the new root after each change. The viewer does not call it yet. */
  onChange?: (root: HierarchyNode) => void;
  /** Org draws cards with a tree layout; mind draws a central idea with branches on both sides. */
  layout?: 'org' | 'mind';
  /** Org only: vertical puts children below, horizontal beside the parent. */
  orientation?: 'vertical' | 'horizontal';
  /** Adds a toggle to each branch so it can be collapsed and expanded. */
  collapsible?: boolean;
  /** Ids of the branches collapsed at the start. */
  defaultCollapsed?: string[];
  /** Accessible name of the hierarchy. */
  label?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** The tree layout recomputes positions, so onNodeMove is never forwarded to the engine. */
type HierarchyInternalProps = HierarchyProps & { onNodeMove?: unknown };

/** English defaults come from the registry (@forgekc/core, T3.5). */
const ORG_TEXTS = messagesFor('orgChart');
const MIND_TEXTS = messagesFor('mindMap');
const DIAGRAM_TEXTS = messagesFor('diagram');

const EMPTY = new Set<string>();

const textOf = (node: HierarchyNode) => node.description ?? node.role;

/** The hierarchy as the nested list assistive technology reads (spec rule 1). */
function NestedList({ node, collapsed }: { node: HierarchyNode; collapsed: Set<string> }) {
  const open = !collapsed.has(node.id);
  const support = textOf(node);
  return (
    <li>
      {node.label}
      {support ? `, ${support}` : null}
      {open && node.children && node.children.length > 0 ? (
        <ul>
          {node.children.map((child) => (
            <NestedList key={child.id} node={child} collapsed={collapsed} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

const countDescendants = (node: HierarchyNode): number =>
  (node.children ?? []).reduce((total, child) => total + 1 + countDescendants(child), 0);

const hiddenBadge = (node: HierarchyNode, template: string) =>
  template.replace('{count}', String(countDescendants(node)));

const isImageUrl = (value?: string) => !!value && /^(data:|https?:|blob:|\/|\.{1,2}\/)/i.test(value);

/** Initials from an explicit avatar text or from the name on the card. */
const initialsOf = (node: HierarchyNode) => {
  const source = node.avatar && !isImageUrl(node.avatar) ? node.avatar : node.label;
  const words = source.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? `${words[0]![0]}${words[words.length - 1]![0]}` : (words[0] ?? '?').slice(0, 2)).toUpperCase();
};

const branchColor = (branch: number) => `var(--fkc-chart-${(branch % 8) + 1})`;

/** Nodes and edges of the org chart (spec: spec/components/OrgChart.md). */
function buildOrgGraph(
  root: HierarchyNode,
  collapsed: Set<string>,
  collapsible: boolean,
  hiddenTemplate: string
): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
  const nodeList: DiagramNode[] = [];
  const edgeList: DiagramEdge[] = [];
  const walk = (node: HierarchyNode) => {
    const hasChildren = !!node.children && node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    nodeList.push({
      id: node.id,
      label: node.label,
      description: textOf(node),
      tone: node.tone,
      avatar: isImageUrl(node.avatar) ? node.avatar : undefined,
      initials: initialsOf(node),
      root: node.id === root.id,
      badge: isCollapsed && hasChildren ? hiddenBadge(node, hiddenTemplate) : undefined,
      expandable: collapsible && hasChildren,
      expanded: !isCollapsed
    });
    if (!hasChildren || isCollapsed) return;
    for (const child of node.children!) {
      edgeList.push({ from: node.id, to: child.id, cornerRadius: 6 });
      walk(child);
    }
  };
  walk(root);
  return { nodes: nodeList, edges: edgeList };
}

/** Nodes and edges of the mind map (spec: spec/components/MindMap.md). */
function buildMindGraph(
  root: HierarchyNode,
  collapsed: Set<string>,
  collapsible: boolean,
  hiddenTemplate: string,
  nodeWidth: number,
  nodeHeight: number
): { nodes: DiagramNode[]; edges: DiagramEdge[] } {
  const nodeList: DiagramNode[] = [];
  const edgeList: DiagramEdge[] = [];
  const visibleChildren = (node: HierarchyNode): HierarchyNode[] =>
    collapsed.has(node.id) && node.id !== root.id ? [] : (node.children ?? []);

  // Positions: the first half of the root's branches grows right, the rest left, mirrored.
  const branches = visibleChildren(root);
  const rightCount = Math.ceil(branches.length / 2);
  const toInput = (node: HierarchyNode): TreeNodeInput => ({ id: node.id, children: visibleChildren(node).map(toInput) });
  const options = { nodeWidth, nodeHeight, gapX: GAP_X, gapY: GAP_Y, direction: 'right' as const };
  const right = layoutTree({ id: root.id, children: branches.slice(0, rightCount).map(toInput) }, options).positions;
  const left = layoutTree({ id: root.id, children: branches.slice(rightCount).map(toInput) }, options).positions;
  const rootRight = right[root.id] ?? { x: 0, y: 0 };
  const rootLeft = left[root.id] ?? { x: 0, y: 0 };
  // Every first-level branch owns one chart colour, inherited by its descendants.
  const branchOf = new Map(branches.map((child, index) => [child.id, index]));

  const place = (node: HierarchyNode, side: 'root' | 'right' | 'left', inheritedBranch?: number) => {
    const hasChildren = !!node.children && node.children.length > 0;
    const isCollapsed = collapsed.has(node.id) && node.id !== root.id;
    const branch = inheritedBranch ?? branchOf.get(node.id);
    const source = side === 'left' ? left : right;
    const origin = side === 'left' ? rootLeft : rootRight;
    const at = source[node.id] ?? { x: 0, y: 0 };
    nodeList.push({
      id: node.id,
      label: node.label,
      description: textOf(node),
      tone: node.tone,
      shape: side === 'root' ? 'pill' : undefined,
      root: side === 'root',
      branch: branch === undefined ? undefined : branch + 1,
      color: branch === undefined ? undefined : branchColor(branch),
      badge: isCollapsed && hasChildren ? `+${countDescendants(node)}` : undefined,
      badgeLabel: isCollapsed && hasChildren ? hiddenBadge(node, hiddenTemplate) : undefined,
      x: side === 'root' ? 0 : side === 'left' ? -(at.x - origin.x) : at.x - origin.x,
      y: at.y - origin.y,
      expandable: collapsible && hasChildren && node.id !== root.id,
      expanded: !isCollapsed
    });
    for (const child of visibleChildren(node)) {
      const childBranch = branchOf.get(child.id) ?? branch;
      edgeList.push({
        from: node.id,
        to: child.id,
        curve: true,
        color: childBranch === undefined ? undefined : branchColor(childBranch)
      });
      place(child, side === 'root' ? (branchOf.get(child.id)! < rightCount ? 'right' : 'left') : side, childBranch);
    }
  };
  place(root, 'root');
  return { nodes: nodeList, edges: edgeList };
}

/** One component for anything that is a tree drawn as a diagram (spec: spec/components/Hierarchy.md). */
export const Hierarchy = forwardRef<HTMLElement, HierarchyProps>(function Hierarchy(
  inputProps,
  ref
) {
  const props = useDefaults('Hierarchy', inputProps);
  const part = useParts<'root'>('hierarchy', props);
  const {
    value,
    defaultValue,
    layout = 'org',
    orientation = 'vertical',
    collapsible = layout === 'mind',
    defaultCollapsed,
    selected,
    defaultSelected,
    onSelect,
    onChange: _onChange,
    label,
    nodeWidth,
    nodeHeight,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    onNodeMove: _onNodeMove,
    color: _color,
    background: _background,
    ...rest
  } = props as HierarchyInternalProps;
  const { texts: ctxTexts } = useForgeKC();
  const [initialRoot] = useState(defaultValue);
  const root = value ?? initialRoot;
  const [collapsedState, setCollapsed] = useState<Set<string>>(() => new Set(defaultCollapsed ?? []));
  // Without collapsible every branch is shown, whatever was collapsed earlier.
  const collapsed = useMemo(() => (collapsible ? collapsedState : EMPTY), [collapsible, collapsedState]);
  const hiddenTemplate = ctxTexts?.['diagram.hiddenCount'] ?? DIAGRAM_TEXTS.hiddenCount;
  // Org cards are 200 x 64 by default; mind nodes keep the Diagram default size.
  const width = nodeWidth ?? (layout === 'org' ? 200 : 160);
  const height = nodeHeight ?? (layout === 'org' ? 64 : 56);

  const { nodes, edges } = useMemo(() => {
    if (!root) return { nodes: [] as DiagramNode[], edges: [] as DiagramEdge[] };
    return layout === 'mind'
      ? buildMindGraph(root, collapsed, collapsible, hiddenTemplate, width, height)
      : buildOrgGraph(root, collapsed, collapsible, hiddenTemplate);
  }, [root, layout, collapsed, collapsible, hiddenTemplate, width, height]);

  const toggle = (id: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Org keeps the existing orgChart translations; the mind layout uses the Diagram texts.
  const mergedTexts =
    layout === 'org'
      ? {
          expand: ctxTexts?.['orgChart.expand'] ?? ORG_TEXTS.expand,
          collapse: ctxTexts?.['orgChart.collapse'] ?? ORG_TEXTS.collapse,
          ...texts
        }
      : texts;

  const defaultLabel = layout === 'org' ? ORG_TEXTS.label : MIND_TEXTS.label;
  const contextLabel = layout === 'org' ? ctxTexts?.['orgChart.label'] : ctxTexts?.['mindMap.label'];
  const rootPart = part('root', {
    className: layout === 'org' ? 'fkc-org-chart' : 'fkc-mind-map',
    style: colorStyle('hierarchy', props.color, props.background)
  });

  return (
    <Diagram
      {...rest}
      ref={ref}
      className={rootPart.className}
      style={rootPart.style}
      label={label ?? contextLabel ?? defaultLabel}
      nodes={nodes}
      edges={edges}
      arrows={false}
      layout={layout === 'org' ? 'tree' : 'manual'}
      direction={layout === 'org' && orientation === 'horizontal' ? 'right' : layout === 'mind' ? 'right' : 'down'}
      nodeWidth={width}
      nodeHeight={height}
      selected={selected}
      defaultSelected={defaultSelected}
      onSelect={onSelect}
      onNodeToggle={toggle}
      texts={mergedTexts}
      data-fkc-layout={layout}
      data-fkc-orientation={layout === 'org' ? orientation : undefined}
      alternative={layout === 'org' && root ? <ul><NestedList node={root} collapsed={collapsed} /></ul> : undefined}
    />
  );
});

Hierarchy.displayName = 'Hierarchy';
