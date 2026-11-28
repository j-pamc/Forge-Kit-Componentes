/**
 * Spec tests — PanZoom (spec/primitives/pan-zoom.md; P18)
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { identityView, pan, zoomAt, toWorld, toScreen, fitBounds, wheelFactor } from '../src/index.ts';

describe('pan and purity (rules 1-2)', () => {
  it('adds the delta and keeps the scale', () => {
    const view = { x: 10, y: 20, k: 2 };
    expect(pan(view, 5, -5)).toEqual({ x: 15, y: 15, k: 2 });
    expect(view).toEqual({ x: 10, y: 20, k: 2 });
  });

  it('starts from the identity view', () => {
    expect(identityView()).toEqual({ x: 0, y: 0, k: 1 });
  });
});

describe('zoomAt (rules 3-4)', () => {
  it('keeps the point under the cursor fixed', () => {
    const next = zoomAt({ x: 0, y: 0, k: 1 }, 2, 100, 50);
    expect(next).toEqual({ x: -100, y: -50, k: 2 });
    const before = toWorld({ x: 0, y: 0, k: 1 }, 100, 50);
    const after = toWorld(next, 100, 50);
    expect(after).toEqual(before);
  });

  it('keeps the anchor when the view already has an offset', () => {
    const view = { x: 30, y: -10, k: 1.5 };
    const next = zoomAt(view, 1.2, 200, 120);
    const before = toWorld(view, 200, 120);
    const after = toWorld(next, 200, 120);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
    expect(next.k).toBeCloseTo(1.8, 9);
  });

  it('clamps the scale at both limits and still holds the anchor', () => {
    const max = zoomAt({ x: 0, y: 0, k: 4 }, 10, 100, 100, { max: 5 });
    expect(max.k).toBe(5);
    const anchorMax = toWorld(max, 100, 100);
    expect(anchorMax.x).toBeCloseTo(toWorld({ x: 0, y: 0, k: 4 }, 100, 100).x, 9);
    const min = zoomAt({ x: 0, y: 0, k: 0.2 }, 0.1, 40, 40, { min: 0.1 });
    expect(min.k).toBeCloseTo(0.1, 9);
  });

  it('defaults to the limits 0.1 and 8', () => {
    expect(zoomAt({ x: 0, y: 0, k: 4 }, 100, 0, 0).k).toBe(8);
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 0.0001, 0, 0).k).toBeCloseTo(0.1, 9);
  });

  it('ignores a factor that is not a finite positive number', () => {
    const view = { x: 1, y: 2, k: 3 };
    for (const factor of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(zoomAt(view, factor, 10, 10)).toEqual(view);
    }
  });
});

describe('toWorld and toScreen (rule 5)', () => {
  it('are inverses', () => {
    const view = { x: 40, y: -25, k: 2.5 };
    const world = toWorld(view, 123, 77);
    const screen = toScreen(view, world.x, world.y);
    expect(screen.x).toBeCloseTo(123, 9);
    expect(screen.y).toBeCloseTo(77, 9);
  });

  it('applies scale then translation', () => {
    expect(toScreen({ x: 10, y: 20, k: 2 }, 5, 5)).toEqual({ x: 20, y: 30 });
    expect(toWorld({ x: 10, y: 20, k: 2 }, 20, 30)).toEqual({ x: 5, y: 5 });
  });
});

describe('fitBounds (rule 6)', () => {
  it('scales up and centres', () => {
    expect(fitBounds({ x: 0, y: 0, width: 200, height: 100 }, { width: 400, height: 400 })).toEqual({ x: 0, y: 100, k: 2 });
  });

  it('respects the scale limit and still centres', () => {
    expect(fitBounds({ x: 0, y: 0, width: 200, height: 100 }, { width: 400, height: 400 }, { max: 1 })).toEqual({
      x: 100,
      y: 150,
      k: 1
    });
  });

  it('accounts for padding and a bounds offset', () => {
    const view = fitBounds({ x: 50, y: 50, width: 100, height: 100 }, { width: 300, height: 300 }, { padding: 50 });
    expect(view.k).toBe(2);
    expect(toScreen(view, 50, 50)).toEqual({ x: 50, y: 50 });
    expect(toScreen(view, 150, 150)).toEqual({ x: 250, y: 250 });
  });

  it('returns the identity view for empty bounds or an empty viewport', () => {
    expect(fitBounds({ x: 0, y: 0, width: 0, height: 10 }, { width: 100, height: 100 })).toEqual({ x: 0, y: 0, k: 1 });
    expect(fitBounds({ x: 0, y: 0, width: 10, height: 10 }, { width: 0, height: 100 })).toEqual({ x: 0, y: 0, k: 1 });
  });
});

describe('wheelFactor (rule 7)', () => {
  it('is 1 for no movement, zooms in on negative deltas and cancels symmetrically', () => {
    expect(wheelFactor(0)).toBe(1);
    expect(wheelFactor(-100)).toBeGreaterThan(1);
    expect(wheelFactor(100)).toBeLessThan(1);
    expect(wheelFactor(100) * wheelFactor(-100)).toBeCloseTo(1, 12);
    expect(wheelFactor(-100, 0.01)).toBeCloseTo(Math.exp(1), 9);
  });
});
