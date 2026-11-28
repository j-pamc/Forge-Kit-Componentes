/**
 * GraphLayout — P19 primitive (spec/primitives/graph-layout.md)
 * Positions for boxes and the orthogonal lines between them, computed from
 * the structure alone: a tidy tree and a layered directed graph. Pure
 * functions, no DOM.
 */

export interface LayoutOptions {
  nodeWidth: number;
  nodeHeight: number;
  /** Space between siblings (nodes of one level). */
  gapX: number;
  /** Space between levels. */
  gapY: number;
  direction?: 'down' | 'right';
}

export interface LayoutResult {
  /** Top-left corner of each node. */
  positions: Record<string, { x: number; y: number }>;
  bounds: { width: number; height: number };
}

export interface TreeNodeInput {
  id: string;
  children?: TreeNodeInput[];
}

export interface LayeredResult extends LayoutResult {
  layers: Record<string, number>;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Normalise positions to start at the origin and measure the extent. */
function finalise(
  positions: Record<string, { x: number; y: number }>,
  options: LayoutOptions
): LayoutResult {
  const entries = Object.values(positions);
  if (entries.length === 0) {
    return { positions, bounds: { width: 0, height: 0 } };
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const entry of entries) {
    minX = Math.min(minX, entry.x);
    minY = Math.min(minY, entry.y);
    maxX = Math.max(maxX, entry.x);
    maxY = Math.max(maxY, entry.y);
  }

  if (minX !== 0 || minY !== 0) {
    for (const entry of entries) {
      entry.x -= minX;
      entry.y -= minY;
    }
  }

  return {
    positions,
    bounds: {
      width: maxX - minX + options.nodeWidth,
      height: maxY - minY + options.nodeHeight
    }
  };
}

/**
 * Tidy tree: leaves in input order, a parent centred over the span of its
 * first and last child, each subtree as wide as its leaves.
 */
export function layoutTree(root: TreeNodeInput, options: LayoutOptions): LayoutResult {
  const down = options.direction !== 'right';
  const siblingStep = down ? options.nodeWidth + options.gapX : options.nodeHeight + options.gapX;
  const levelStep = down ? options.nodeHeight + options.gapY : options.nodeWidth + options.gapY;
  const positions: Record<string, { x: number; y: number }> = {};
  let nextLeaf = 0;

  const place = (node: TreeNodeInput, level: number): number => {
    const children = node.children ?? [];
    let sibling: number;
    if (children.length === 0) {
      sibling = nextLeaf * siblingStep;
      nextLeaf += 1;
    } else {
      let first = 0;
      let last = 0;
      for (let i = 0; i < children.length; i += 1) {
        const placed = place(children[i]!, level + 1);
        if (i === 0) first = placed;
        last = placed;
      }
      sibling = (first + last) / 2;
    }

    const across = level * levelStep;
    positions[node.id] = down ? { x: sibling, y: across } : { x: across, y: sibling };
    return sibling;
  };

  place(root, 0);
  return finalise(positions, options);
}

interface KeptEdge {
  from: string;
  to: string;
}

/**
 * Layered directed graph: longest-path layering, edges that would close a
 * cycle dropped, barycentre ordering inside a layer.
 */
export function layoutLayered(
  nodes: { id: string }[],
  edges: { from: string; to: string }[],
  options: LayoutOptions
): LayeredResult {
  const ids = new Set(nodes.map((node) => node.id));
  const inputIndex = new Map<string, number>();
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i]!;
    if (!inputIndex.has(node.id)) inputIndex.set(node.id, i);
  }

  const adjacency = new Map<string, string[]>();
  const seen = new Set<string>();
  for (const edge of edges) {
    if (edge.from === edge.to) continue;
    if (!ids.has(edge.from) || !ids.has(edge.to)) continue;
    const key = `${edge.from}\u0000${edge.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const list = adjacency.get(edge.from);
    if (list) list.push(edge.to);
    else adjacency.set(edge.from, [edge.to]);
  }

  // Depth-first walk in input order; grey targets are back edges and are the
  // ones that would close a cycle.
  const colour = new Map<string, 0 | 1 | 2>();
  const kept: KeptEdge[] = [];
  const keptAdjacency = new Map<string, string[]>();
  const visit = (id: string): void => {
    colour.set(id, 1);
    for (const next of adjacency.get(id) ?? []) {
      const state = colour.get(next) ?? 0;
      if (state === 1) continue;
      kept.push({ from: id, to: next });
      const list = keptAdjacency.get(id);
      if (list) list.push(next);
      else keptAdjacency.set(id, [next]);
      if (state === 0) visit(next);
    }
    colour.set(id, 2);
  };
  for (const node of nodes) {
    if ((colour.get(node.id) ?? 0) === 0) visit(node.id);
  }

  const layer = new Map<string, number>();
  const indegree = new Map<string, number>();
  const predecessors = new Map<string, string[]>();
  for (const node of nodes) {
    layer.set(node.id, 0);
    indegree.set(node.id, 0);
  }
  for (const edge of kept) {
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
    const list = predecessors.get(edge.to);
    if (list) list.push(edge.from);
    else predecessors.set(edge.to, [edge.from]);
  }

  const queue: string[] = [];
  for (const node of nodes) {
    if ((indegree.get(node.id) ?? 0) === 0) queue.push(node.id);
  }
  for (let head = 0; head < queue.length; head += 1) {
    const id = queue[head]!;
    const from = layer.get(id) ?? 0;
    for (const next of keptAdjacency.get(id) ?? []) {
      layer.set(next, Math.max(layer.get(next) ?? 0, from + 1));
      const remaining = (indegree.get(next) ?? 0) - 1;
      indegree.set(next, remaining);
      if (remaining === 0) queue.push(next);
    }
  }

  let maxLayer = 0;
  for (const node of nodes) maxLayer = Math.max(maxLayer, layer.get(node.id) ?? 0);
  const groups: string[][] = [];
  for (let i = 0; i <= maxLayer; i += 1) groups.push([]);
  for (const node of nodes) groups[layer.get(node.id) ?? 0]!.push(node.id);

  const down = options.direction !== 'right';
  const siblingSize = down ? options.nodeWidth : options.nodeHeight;
  const siblingGap = options.gapX;
  const levelSize = down ? options.nodeHeight : options.nodeWidth;
  const levelGap = options.gapY;

  let widest = 0;
  for (const group of groups) {
    const extent = group.length * siblingSize + Math.max(0, group.length - 1) * siblingGap;
    widest = Math.max(widest, extent);
  }

  const positions: Record<string, { x: number; y: number }> = {};
  for (let level = 0; level < groups.length; level += 1) {
    const group = groups[level]!;
    const ordered = group.map((id, index) => ({ id, index }));
    if (level > 0) {
      const scored = ordered.map((entry) => {
        const all = predecessors.get(entry.id) ?? [];
        const previous = all.filter((id) => (layer.get(id) ?? 0) === level - 1);
        const source = previous.length > 0 ? previous : all;
        let barycentre = Number.POSITIVE_INFINITY;
        if (source.length > 0) {
          let sum = 0;
          for (const id of source) sum += positions[id] ? coordinate(positions[id]!, down) : 0;
          barycentre = sum / source.length;
        }
        return { ...entry, barycentre };
      });
      scored.sort((a, b) =>
        a.barycentre === b.barycentre
          ? (inputIndex.get(a.id) ?? 0) - (inputIndex.get(b.id) ?? 0)
          : a.barycentre - b.barycentre
      );
      groups[level] = scored.map((entry) => entry.id);
    }

    const layerIds = groups[level]!;
    const extent =
      layerIds.length * siblingSize + Math.max(0, layerIds.length - 1) * siblingGap;
    const start = (widest - extent) / 2;
    const across = level * (levelSize + levelGap);
    for (let i = 0; i < layerIds.length; i += 1) {
      const sibling = start + i * (siblingSize + siblingGap);
      positions[layerIds[i]!] = down ? { x: sibling, y: across } : { x: across, y: sibling };
    }
  }

  const result = finalise(positions, options);
  const layers: Record<string, number> = {};
  for (const node of nodes) layers[node.id] = layer.get(node.id) ?? 0;
  return { ...result, layers };
}

/** The sibling-axis coordinate of a placed node. */
function coordinate(
  position: { x: number; y: number },
  down: boolean
): number {
  return down ? position.x : position.y;
}

interface RoutePoint {
  x: number;
  y: number;
}

function sameBox(a: Box, b: Box): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

function expandBox(box: Box, amount: number): Box {
  return {
    x: box.x - amount,
    y: box.y - amount,
    width: box.width + amount * 2,
    height: box.height + amount * 2
  };
}

/** Whether an axis-aligned segment overlaps a box (touching counts). */
function segmentHitsBox(a: RoutePoint, b: RoutePoint, box: Box): boolean {
  if (a.y === b.y) {
    return (
      a.y >= box.y &&
      a.y <= box.y + box.height &&
      Math.max(Math.min(a.x, b.x), box.x) <= Math.min(Math.max(a.x, b.x), box.x + box.width)
    );
  }
  if (a.x === b.x) {
    return (
      a.x >= box.x &&
      a.x <= box.x + box.width &&
      Math.max(Math.min(a.y, b.y), box.y) <= Math.min(Math.max(a.y, b.y), box.y + box.height)
    );
  }
  return false;
}

function pathHitsBox(path: RoutePoint[], box: Box): boolean {
  for (let i = 1; i < path.length; i += 1) {
    if (segmentHitsBox(path[i - 1]!, path[i]!, box)) return true;
  }
  return false;
}

/** Drop repeated points so every remaining segment has a length. */
function tidy(points: RoutePoint[]): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (const point of points) {
    const last = out[out.length - 1];
    if (!last || last.x !== point.x || last.y !== point.y) out.push(point);
  }
  return out;
}

/** The straight route used when nothing is in the way. */
function routeStraight(
  from: Box,
  to: Box,
  direction: 'down' | 'right'
): RoutePoint[] {
  if (direction === 'right') {
    const start = { x: from.x + from.width, y: from.y + from.height / 2 };
    const end = { x: to.x, y: to.y + to.height / 2 };
    if (start.y === end.y) return [start, end];
    const middle = (start.x + end.x) / 2;
    return [start, { x: middle, y: start.y }, { x: middle, y: end.y }, end];
  }

  const start = { x: from.x + from.width / 2, y: from.y + from.height };
  const end = { x: to.x + to.width / 2, y: to.y };
  if (start.x === end.x) return [start, end];
  const middle = (start.y + end.y) / 2;
  return [start, { x: start.x, y: middle }, { x: end.x, y: middle }, end];
}

/**
 * Join two boxes with right angles only: down from the bottom-centre to the
 * top-centre across the half-way line, right from the right-middle to the
 * left-middle across the vertical half-way line.
 *
 * When `obstacles` is given, a straight route that crosses a box (expanded by
 * `gap / 2`) is replaced by a side lane just outside the boxes between the two
 * ends. `lane` moves the lane out by another `gap / 2` per step so edges that
 * share a side do not overlap.
 */
export function routeOrthogonal(
  from: Box,
  to: Box,
  direction: 'down' | 'right' = 'down',
  obstacles: Box[] = [],
  gap = 24,
  lane = 0
): RoutePoint[] {
  const straight = routeStraight(from, to, direction);
  if (obstacles.length === 0) return straight;

  const down = direction !== 'right';
  const fromEnd = down ? from.y + from.height : from.x + from.width;
  const toStart = down ? to.y : to.x;
  // Only an edge that advances across layers needs a lane.
  if (toStart < fromEnd) return straight;

  const others = obstacles.filter((box) => !sameBox(box, from) && !sameBox(box, to));
  if (others.length === 0) return straight;

  if (!others.some((box) => pathHitsBox(straight, expandBox(box, gap / 2)))) return straight;

  // Boxes between the two ends set the span the lane has to clear.
  const between = others.filter((box) =>
    down
      ? box.y + box.height > fromEnd && box.y < toStart
      : box.x + box.width > fromEnd && box.x < toStart
  );
  const span = between.length > 0 ? between : others;

  let minCross = Number.POSITIVE_INFINITY;
  let maxCross = Number.NEGATIVE_INFINITY;
  for (const box of span) {
    if (down) {
      minCross = Math.min(minCross, box.x);
      maxCross = Math.max(maxCross, box.x + box.width);
    } else {
      minCross = Math.min(minCross, box.y);
      maxCross = Math.max(maxCross, box.y + box.height);
    }
  }

  const start = straight[0]!;
  const end = straight[straight.length - 1]!;
  const centre = ((down ? start.x : start.y) + (down ? end.x : end.y)) / 2;
  // The nearer side wins; right/below on a tie.
  const sign = centre - minCross < maxCross - centre ? -1 : 1;
  const laneEdge = sign < 0 ? minCross - gap / 2 : maxCross + gap / 2;
  const laneAt = laneEdge + sign * lane * (gap / 2);

  if (down) {
    let near = start.y + gap / 2;
    let far = end.y - gap / 2;
    if (far < near) {
      near = (start.y + end.y) / 2;
      far = near;
    }
    return tidy([
      start,
      { x: start.x, y: near },
      { x: laneAt, y: near },
      { x: laneAt, y: far },
      { x: end.x, y: far },
      end
    ]);
  }

  let near = start.x + gap / 2;
  let far = end.x - gap / 2;
  if (far < near) {
    near = (start.x + end.x) / 2;
    far = near;
  }
  return tidy([
    start,
    { x: near, y: start.y },
    { x: near, y: laneAt },
    { x: far, y: laneAt },
    { x: far, y: end.y },
    end
  ]);
}
