/**
 * Spec tests — GraphLayout (spec/primitives/graph-layout.md; P19)
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { layoutTree, layoutLayered, routeOrthogonal } from '../src/index.ts';

const options = { nodeWidth: 100, nodeHeight: 40, gapX: 20, gapY: 30 };

interface TestBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Whether any axis-aligned segment of the path overlaps the box. */
function pathHitsBox(path: Array<{ x: number; y: number }>, box: TestBox): boolean {
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1]!;
    const b = path[i]!;
    if (a.y === b.y) {
      if (
        a.y >= box.y &&
        a.y <= box.y + box.height &&
        Math.max(Math.min(a.x, b.x), box.x) <= Math.min(Math.max(a.x, b.x), box.x + box.width)
      ) {
        return true;
      }
    } else if (
      a.x >= box.x &&
      a.x <= box.x + box.width &&
      Math.max(Math.min(a.y, b.y), box.y) <= Math.min(Math.max(a.y, b.y), box.y + box.height)
    ) {
      return true;
    }
  }
  return false;
}

function isOrthogonal(path: Array<{ x: number; y: number }>): boolean {
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1]!;
    const b = path[i]!;
    if (a.x !== b.x && a.y !== b.y) return false;
  }
  return true;
}

describe('layoutTree (rules 1-3)', () => {
  it('puts a single node at the origin', () => {
    const result = layoutTree({ id: 'a' }, options);
    expect(result.positions).toEqual({ a: { x: 0, y: 0 } });
    expect(result.bounds).toEqual({ width: 100, height: 40 });
  });

  it('centres a parent over two leaves (down)', () => {
    const result = layoutTree({ id: 'r', children: [{ id: 'a' }, { id: 'b' }] }, options);
    expect(result.positions).toEqual({
      r: { x: 60, y: 0 },
      a: { x: 0, y: 70 },
      b: { x: 120, y: 70 }
    });
    expect(result.bounds).toEqual({ width: 220, height: 110 });
  });

  it('swaps the axes for direction right', () => {
    const result = layoutTree({ id: 'r', children: [{ id: 'a' }, { id: 'b' }] }, { ...options, direction: 'right' });
    expect(result.positions).toEqual({
      r: { x: 0, y: 30 },
      a: { x: 130, y: 0 },
      b: { x: 130, y: 60 }
    });
    expect(result.bounds).toEqual({ width: 230, height: 100 });
  });

  it('gives each subtree the width of its leaves', () => {
    const tree = {
      id: 'r',
      children: [{ id: 'a', children: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }] }, { id: 'b' }]
    };
    const { positions, bounds } = layoutTree(tree, options);
    expect(positions.a1).toEqual({ x: 0, y: 140 });
    expect(positions.a2).toEqual({ x: 120, y: 140 });
    expect(positions.a3).toEqual({ x: 240, y: 140 });
    expect(positions.a).toEqual({ x: 120, y: 70 });
    expect(positions.b).toEqual({ x: 360, y: 70 });
    expect(positions.r).toEqual({ x: 240, y: 0 });
    expect(bounds).toEqual({ width: 460, height: 180 });
  });

  it('never overlaps two nodes of the same level', () => {
    const tree = {
      id: 'r',
      children: [
        { id: 'a', children: [{ id: 'a1' }, { id: 'a2' }] },
        { id: 'b', children: [{ id: 'b1', children: [{ id: 'b11' }, { id: 'b12' }] }] },
        { id: 'c' }
      ]
    };
    const { positions } = layoutTree(tree, options);
    const byLevel = new Map<number, number[]>();
    for (const { x, y } of Object.values(positions) as { x: number; y: number }[]) {
      byLevel.set(y, [...(byLevel.get(y) ?? []), x]);
    }
    for (const xs of byLevel.values()) {
      const sorted = [...xs].sort((p, q) => p - q);
      for (let i = 1; i < sorted.length; i += 1) expect(sorted[i]! - sorted[i - 1]!).toBeGreaterThanOrEqual(120);
    }
    for (const { x, y } of Object.values(positions) as { x: number; y: number }[]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('layoutLayered (rules 4-8)', () => {
  const nodes = (...ids: string[]) => ids.map((id) => ({ id }));

  it('lays out a diamond in three layers, centred', () => {
    const result = layoutLayered(
      nodes('a', 'b', 'c', 'd'),
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'c' },
        { from: 'b', to: 'd' },
        { from: 'c', to: 'd' }
      ],
      options
    );
    expect(result.layers).toEqual({ a: 0, b: 1, c: 1, d: 2 });
    expect(result.positions).toEqual({
      a: { x: 60, y: 0 },
      b: { x: 0, y: 70 },
      c: { x: 120, y: 70 },
      d: { x: 60, y: 140 }
    });
    expect(result.bounds).toEqual({ width: 220, height: 180 });
  });

  it('uses the longest path for layering', () => {
    const result = layoutLayered(
      nodes('a', 'b', 'c'),
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
        { from: 'a', to: 'c' }
      ],
      options
    );
    expect(result.layers).toEqual({ a: 0, b: 1, c: 2 });
  });

  it('survives a cycle: nothing throws and every node is placed', () => {
    const result = layoutLayered(
      nodes('a', 'b'),
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'a' }
      ],
      options
    );
    expect(result.layers).toEqual({ a: 0, b: 1 });
    expect(Object.keys(result.positions).sort()).toEqual(['a', 'b']);
  });

  it('puts isolated nodes in layer 0, in input order', () => {
    const result = layoutLayered(nodes('x', 'y', 'z'), [], options);
    expect(result.layers).toEqual({ x: 0, y: 0, z: 0 });
    expect(result.positions.x!.x).toBeLessThan(result.positions.y!.x);
    expect(result.positions.y!.x).toBeLessThan(result.positions.z!.x);
  });

  it('ignores unknown endpoints, self loops and duplicate edges', () => {
    const result = layoutLayered(
      nodes('a', 'b'),
      [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'b' },
        { from: 'b', to: 'b' },
        { from: 'a', to: 'ghost' },
        { from: 'ghost', to: 'b' }
      ],
      options
    );
    expect(result.layers).toEqual({ a: 0, b: 1 });
  });

  it('orders a layer by the position of its predecessors and breaks ties by input order', () => {
    const result = layoutLayered(
      nodes('a', 'b', 'c', 'd'),
      [
        { from: 'a', to: 'd' },
        { from: 'b', to: 'c' }
      ],
      options
    );
    expect(result.layers).toEqual({ a: 0, b: 0, c: 1, d: 1 });
    // d hangs under a (left), c under b (right): barycentre ordering swaps them against input order
    expect(result.positions.d!.x).toBeLessThan(result.positions.c!.x);
  });

  it('follows the direction option', () => {
    const result = layoutLayered(nodes('a', 'b'), [{ from: 'a', to: 'b' }], { ...options, direction: 'right' });
    expect(result.positions.a!.x).toBe(0);
    expect(result.positions.b!.x).toBe(130);
  });

  it('is deterministic and does not mutate its input', () => {
    const input = nodes('a', 'b', 'c');
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'a', to: 'c' }
    ];
    const snapshot = JSON.stringify([input, edges]);
    const first = layoutLayered(input, edges, options);
    const second = layoutLayered(input, edges, options);
    expect(second).toEqual(first);
    expect(JSON.stringify([input, edges])).toBe(snapshot);
  });
});

describe('routeOrthogonal (rule 9)', () => {
  it('goes bottom-centre, across the half-way line, then into the top-centre', () => {
    const path = routeOrthogonal({ x: 60, y: 0, width: 100, height: 40 }, { x: 0, y: 70, width: 100, height: 40 });
    expect(path).toEqual([
      { x: 110, y: 40 },
      { x: 110, y: 55 },
      { x: 50, y: 55 },
      { x: 50, y: 70 }
    ]);
  });

  it('uses two points when the centres are aligned', () => {
    const path = routeOrthogonal({ x: 0, y: 0, width: 100, height: 40 }, { x: 0, y: 70, width: 100, height: 40 });
    expect(path).toEqual([
      { x: 50, y: 40 },
      { x: 50, y: 70 }
    ]);
  });

  it('runs right-middle to left-middle for direction right', () => {
    const path = routeOrthogonal(
      { x: 0, y: 30, width: 100, height: 40 },
      { x: 130, y: 0, width: 100, height: 40 },
      'right'
    );
    expect(path).toEqual([
      { x: 100, y: 50 },
      { x: 115, y: 50 },
      { x: 115, y: 20 },
      { x: 130, y: 20 }
    ]);
  });

  it('keeps the straight route when no obstacle is in the way', () => {
    const from = { x: 60, y: 0, width: 100, height: 40 };
    const to = { x: 0, y: 192, width: 100, height: 40 };
    const aside = { x: 400, y: 96, width: 100, height: 40 };
    expect(routeOrthogonal(from, to, 'down', [aside])).toEqual(routeOrthogonal(from, to));
  });

  it('routes a layer 1 to layer 3 edge around the box in layer 2', () => {
    const from = { x: 0, y: 0, width: 100, height: 40 };
    const to = { x: 0, y: 192, width: 100, height: 40 };
    const middle = { x: 0, y: 96, width: 100, height: 40 };
    const path = routeOrthogonal(from, to, 'down', [middle]);

    expect(isOrthogonal(path)).toBe(true);
    expect(pathHitsBox(path, middle)).toBe(false);
    // The lane runs to the right of the middle box, which is the tie side.
    expect(path.some((point) => point.x > middle.x + middle.width)).toBe(true);
  });

  it('routes around a box for direction right as well', () => {
    const from = { x: 0, y: 0, width: 100, height: 40 };
    const to = { x: 312, y: 0, width: 100, height: 40 };
    const middle = { x: 156, y: 0, width: 100, height: 40 };
    const path = routeOrthogonal(from, to, 'right', [middle]);

    expect(isOrthogonal(path)).toBe(true);
    expect(pathHitsBox(path, middle)).toBe(false);
    expect(path.some((point) => point.y > middle.y + middle.height)).toBe(true);
  });

  it('spaces lanes by half the gap for long edges that share a side', () => {
    const from = { x: 0, y: 0, width: 100, height: 40 };
    const to = { x: 0, y: 192, width: 100, height: 40 };
    const middle = { x: 0, y: 96, width: 100, height: 40 };
    const first = routeOrthogonal(from, to, 'down', [middle], 24, 0);
    const second = routeOrthogonal(from, to, 'down', [middle], 24, 1);
    expect(second[2]!.x - first[2]!.x).toBe(12);
  });
});
