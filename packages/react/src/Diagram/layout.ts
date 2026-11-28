/** Pure layout and routing of Diagram: positions from GraphLayout, edge polylines from routeOrthogonal. */
import { layoutLayered, routeOrthogonal } from '@forgekc/behaviors';

export type DiagramTone = 'default' | 'info' | 'success' | 'warning' | 'danger';
export type DiagramLayout = 'layered' | 'tree' | 'manual';
export type DiagramDirection = 'down' | 'right';
export type DiagramShape = 'rect' | 'pill' | 'diamond' | 'parallelogram' | 'ellipse' | 'subprocess';
export type DiagramOutline = 'thin' | 'thick' | 'double';
export type DiagramEdgeState = 'pending' | 'active' | 'done' | 'failed';
/** Mark drawn inside a gateway: an x, a plus or a circle. */
export type DiagramMarker = 'exclusive' | 'parallel' | 'inclusive';

export interface DiagramNode {
  /** Stable id used by edges, onSelect and onToggle. */
  id: string;
  /** Visible name of the node. */
  label: string;
  /** Supporting text under the name. */
  description?: string;
  /** Short status text shown in the node and read with its name. */
  badge?: string;
  /** Visual tone; the meaning must also be in the label or the badge. */
  tone?: DiagramTone;
  /** Outline of the node (default a rounded box). */
  shape?: DiagramShape;
  /** Weight of the outline: thin, thick or double (default thin). */
  outline?: DiagramOutline;
  /** Text alignment: `center` puts the label in the middle of the shape (default `start` for boxes, centred for the other shapes). */
  align?: 'start' | 'center';
  /** One character drawn in the node, such as a gateway mark. */
  glyph?: string;
  /** Core icon (`@forgekc/core`) drawn at the top-left of the node. */
  icon?: string;
  /** Gateway mark drawn in the middle of the node. */
  marker?: DiagramMarker;
  /** Draws a clock for a timer event. */
  timer?: boolean;
  /** Spoken name of what the node is; read after the label and never drawn. */
  kindLabel?: string;
  /** Marks the node as having a problem; the text must also be in the badge. */
  issue?: 'error' | 'warning';
  /** Left edge in the manual layout. */
  x?: number;
  /** Top edge in the manual layout. */
  y?: number;
  /** Shows an expand or collapse toggle on the node. */
  expandable?: boolean;
  /** Whether the node is expanded, for the toggle name. */
  expanded?: boolean;
  /** Runtime state shown by the component, such as a pipeline stage status. */
  status?: string;
  /** Supporting line under the description, such as a duration. */
  duration?: string;
  /** Column of a parallel branch, used by Pipeline to report lanes. */
  lane?: number;
  /** Fraction complete (0 to 1) of a running stage. */
  progress?: number;
  /** Pipeline start/end and elapsed values, reported as data attributes. */
  started?: string | number | Date;
  ended?: string | number | Date;
  elapsedMs?: number;
  /** Group a collapsed node stands for. */
  group?: string;
  /** Image URL shown on an org card. */
  avatar?: string;
  /** Initials drawn when there is no avatar image. */
  initials?: string;
  /** Marks the root card for emphasis. */
  root?: boolean;
  /** Categorical branch number (1 to 8) for the chart tint. */
  branch?: number;
  /** Chart token colour of the branch, inherited by its descendants. */
  color?: string;
  /** Accessible text when the drawn badge is shorter, such as +2. */
  badgeLabel?: string;
}

export interface DiagramEdge {
  /** Id of the source node. */
  from: string;
  /** Id of the target node. */
  to: string;
  /** Text drawn near the middle of the line. */
  label?: string;
  /** State of the line: done is solid, active thick, failed dashed, pending dotted. */
  state?: DiagramEdgeState;
  /** Stroke colour of the line: a token (`--x`), `var(--x)` or any CSS colour. */
  color?: string;
  /** Draws a smooth cubic curve from the source side edge to the target side edge. */
  curve?: boolean;
  /** Rounds the corners of an orthogonal route by this many svg units. */
  cornerRadius?: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PlacedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The tree layout, kept out of the core so the flow editor does not carry it (only the public Diagram needs it). */
export type DiagramTreeLayout = (
  nodes: DiagramNode[],
  edges: DiagramEdge[],
  options: { nodeWidth: number; nodeHeight: number; direction: DiagramDirection }
) => Record<string, Point>;

export interface DiagramGeometry {
  positions: Record<string, Point>;
  bounds: PlacedBox;
  edges: Array<{
    from: string;
    to: string;
    label?: string;
    state?: DiagramEdgeState;
    color?: string;
    curve?: boolean;
    cornerRadius?: number;
    points: Point[];
    reversed: boolean;
  }>;
}

export const GAP_X = 24;
export const GAP_Y = 56;

/** Two-decimal rounding shared by the engine, the node decorations and the edge paths. */
export const round = (value: number) => Math.round(value * 100) / 100;
/** Coordinates of a routing point at the drawing precision. */
export const pointText = (point: Point) => `${round(point.x)} ${round(point.y)}`;
/** Clearance around node boxes when an edge has to take a side lane. */
const ROUTE_GAP = 24;

const mainAxisBefore = (to: PlacedBox, from: PlacedBox, direction: DiagramDirection) =>
  direction === 'down' ? to.y + to.height <= from.y : to.x + to.width <= from.x;

export function computeGeometry(
  nodes: DiagramNode[],
  edges: DiagramEdge[],
  options: { layout: DiagramLayout; direction: DiagramDirection; nodeWidth: number; nodeHeight: number; tree?: DiagramTreeLayout }
): DiagramGeometry {
  const { layout, direction, nodeWidth, nodeHeight, tree } = options;
  const ids = new Set(nodes.map((node) => node.id));
  const valid = edges.filter((edge) => ids.has(edge.from) && ids.has(edge.to));
  let positions: Record<string, Point>;
  if (layout === 'manual') {
    positions = Object.fromEntries(nodes.map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }]));
  } else if (layout === 'tree' && tree) {
    positions = tree(nodes, valid, { nodeWidth, nodeHeight, direction });
  } else {
    positions = layoutLayered(
      nodes.map((node) => ({ id: node.id })),
      valid.map((edge) => ({ from: edge.from, to: edge.to })),
      { nodeWidth, nodeHeight, gapX: GAP_X, gapY: GAP_Y, direction }
    ).positions;
  }

  const box = (id: string): PlacedBox => ({ ...(positions[id] ?? { x: 0, y: 0 }), width: nodeWidth, height: nodeHeight });
  // Edges that have to leave the straight line are given successive lanes so
  // two of them do not share the same line.
  const lanes = new Map<DiagramDirection, number>();
  const routed = valid.map((edge) => {
    const from = box(edge.from);
    const to = box(edge.to);
    const reversed = mainAxisBefore(to, from, direction);
    const start = reversed ? to : from;
    const end = reversed ? from : to;
    const obstacles = nodes
      .filter((node) => node.id !== edge.from && node.id !== edge.to)
      .map((node) => box(node.id));
    const straight = routeOrthogonal(start, end, direction);
    const lane = lanes.get(direction) ?? 0;
    let points = routeOrthogonal(start, end, direction, obstacles, ROUTE_GAP, lane);
    const rerouted =
      points.length !== straight.length ||
      points.some((point, index) => point.x !== straight[index]!.x || point.y !== straight[index]!.y);
    // A gateway that has to go around a node leaves from its right corner, like BPMN.
    if (rerouted && !reversed && direction === 'down' && nodes.some((node) => node.id === edge.from && node.marker)) {
      const finish = points.at(-1)!;
      const y = from.y + from.height / 2;
      const x = from.x + from.width + ROUTE_GAP / 2 + lane * (ROUTE_GAP / 2);
      points = [
        { x: from.x + from.width, y },
        { x, y },
        { x, y: finish.y - ROUTE_GAP / 2 },
        { x: finish.x, y: finish.y - ROUTE_GAP / 2 },
        finish
      ];
    }
    if (rerouted) lanes.set(direction, lane + 1);
    return {
      from: edge.from,
      to: edge.to,
      label: edge.label,
      state: edge.state,
      color: edge.color,
      curve: edge.curve,
      cornerRadius: edge.cornerRadius,
      points,
      reversed
    };
  });

  const boxes = nodes.map((node) => box(node.id));
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.width));
  const maxY = Math.max(...boxes.map((b) => b.y + b.height));
  const bounds =
    boxes.length === 0
      ? { x: 0, y: 0, width: 0, height: 0 }
      : { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  return { positions, bounds, edges: routed };
}

/** The nearest box in a physical direction, or null: the main-axis distance plus twice the cross-axis offset. */
export function nearestInDirection(
  from: PlacedBox,
  candidates: Array<{ id: string; box: PlacedBox }>,
  key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'
): string | null {
  const cx = from.x + from.width / 2;
  const cy = from.y + from.height / 2;
  let best: { id: string; score: number } | null = null;
  for (const candidate of candidates) {
    const dx = candidate.box.x + candidate.box.width / 2 - cx;
    const dy = candidate.box.y + candidate.box.height / 2 - cy;
    const along = key === 'ArrowRight' ? dx : key === 'ArrowLeft' ? -dx : key === 'ArrowDown' ? dy : -dy;
    if (along <= 0) continue;
    const across = key === 'ArrowLeft' || key === 'ArrowRight' ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 2;
    if (!best || score < best.score) best = { id: candidate.id, score };
  }
  return best?.id ?? null;
}

/** Splits text into at most `lines` lines of about `max` characters, with an ellipsis when cut. */
export function wrapText(text: string, max: number, lines = 2): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= max || !current) current = next;
    else {
      out.push(current);
      current = word;
    }
  }
  if (current) out.push(current);
  if (out.length > lines) {
    const kept = out.slice(0, lines);
    kept[lines - 1] = `${kept[lines - 1]!.slice(0, Math.max(1, max - 1))}…`;
    return kept;
  }
  return out.map((line) => (line.length > max ? `${line.slice(0, Math.max(1, max - 1))}…` : line));
}
