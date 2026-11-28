/**
 * Spec tests — Scale (spec/primitives/scale.md; P17)
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { niceTicks, linearScale, lttb } from '../src/index.ts';

describe('niceTicks (rules 1-3)', () => {
  it('uses 1, 2 or 5 times a power of ten', () => {
    expect(niceTicks(0, 100, 5)).toEqual({ ticks: [0, 20, 40, 60, 80, 100], step: 20, min: 0, max: 100 });
    expect(niceTicks(0, 7, 5)).toEqual({ ticks: [0, 2, 4, 6, 8], step: 2, min: 0, max: 8 });
    expect(niceTicks(0, 1, 5)).toEqual({ ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], step: 0.2, min: 0, max: 1 });
  });

  it('rounds the bounds outwards', () => {
    const result = niceTicks(3, 97, 5);
    expect(result.step).toBe(20);
    expect(result.min).toBe(0);
    expect(result.max).toBe(100);
    expect(result.ticks).toEqual([0, 20, 40, 60, 80, 100]);
  });

  it('handles negative ranges and an explicit count', () => {
    expect(niceTicks(-1, 1, 4)).toEqual({ ticks: [-1, -0.5, 0, 0.5, 1], step: 0.5, min: -1, max: 1 });
  });

  it('never shows floating-point noise', () => {
    const { ticks } = niceTicks(0, 0.3, 3);
    expect(ticks).toEqual([0, 0.1, 0.2, 0.3]);
  });

  it('widens a degenerate range so at least two ticks come back', () => {
    const same = niceTicks(5, 5);
    expect(same.ticks.length).toBeGreaterThanOrEqual(2);
    expect(same.min).toBeLessThanOrEqual(5);
    expect(same.max).toBeGreaterThanOrEqual(5);
    const zero = niceTicks(0, 0);
    expect(zero.ticks.length).toBeGreaterThanOrEqual(2);
  });

  it('swaps a reversed range and rejects non-finite input', () => {
    expect(niceTicks(100, 0, 5).ticks).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(Number.NaN, 10).ticks).toEqual([]);
    expect(niceTicks(0, Number.POSITIVE_INFINITY).ticks).toEqual([]);
  });
});

describe('linearScale (rules 4-5)', () => {
  it('maps and inverts', () => {
    const scale = linearScale([0, 10], [0, 200]);
    expect(scale.map(5)).toBe(100);
    expect(scale.invert(100)).toBe(5);
    expect(scale.map(-1)).toBe(-20);
  });

  it('allows a reversed range (SVG y axis)', () => {
    const scale = linearScale([0, 100], [300, 0]);
    expect(scale.map(0)).toBe(300);
    expect(scale.map(100)).toBe(0);
    expect(scale.invert(150)).toBe(50);
  });

  it('clamps when asked', () => {
    const scale = linearScale([0, 10], [0, 100], { clamp: true });
    expect(scale.map(-5)).toBe(0);
    expect(scale.map(99)).toBe(100);
    expect(scale.invert(-50)).toBe(0);
    expect(scale.invert(500)).toBe(10);
  });

  it('maps a zero-width domain to the start of the range', () => {
    const scale = linearScale([4, 4], [10, 90]);
    expect(scale.map(4)).toBe(10);
    expect(scale.map(7)).toBe(10);
  });
});

const sine = Array.from({ length: 100 }, (_, i) => ({ x: i, y: Math.sin(i / 8) }));

describe('lttb (rules 6-9)', () => {
  it('returns a copy when the threshold covers the series or the series is tiny', () => {
    const out = lttb(sine, 100);
    expect(out).toEqual(sine);
    expect(out).not.toBe(sine);
    expect(lttb(sine, 500)).toEqual(sine);
    const two = [{ x: 0, y: 1 }, { x: 1, y: 2 }];
    expect(lttb(two, 1)).toEqual(two);
  });

  it('returns the first and last point for a threshold below 3', () => {
    expect(lttb(sine, 2)).toEqual([sine[0], sine[99]]);
    expect(lttb(sine, 0)).toEqual([sine[0], sine[99]]);
  });

  it('returns exactly threshold points, in order, taken from the input, with both ends', () => {
    const out = lttb(sine, 10);
    expect(out).toHaveLength(10);
    expect(out[0]).toBe(sine[0]);
    expect(out[9]).toBe(sine[99]);
    for (let i = 1; i < out.length; i += 1) expect(out[i]!.x).toBeGreaterThan(out[i - 1]!.x);
    for (const point of out) expect(sine).toContain(point);
  });

  it('keeps a single spike in flat data', () => {
    const flat = Array.from({ length: 50 }, (_, i) => ({ x: i, y: i === 25 ? 100 : 0 }));
    const out = lttb(flat, 5);
    expect(out.some((point: { x: number; y: number }) => point.y === 100)).toBe(true);
  });

  it('is deterministic and does not mutate its input', () => {
    const copy = sine.map((p) => ({ ...p }));
    const first = lttb(sine, 12);
    const second = lttb(sine, 12);
    expect(second).toEqual(first);
    expect(sine).toEqual(copy);
  });
});
