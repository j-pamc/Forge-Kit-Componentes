/**
 * Scale — P17 primitive (spec/primitives/scale.md)
 * Nice tick selection, a linear domain/range mapping and
 * Largest-Triangle-Three-Buckets downsampling — pure functions, no DOM.
 */

export interface TickResult {
  ticks: number[];
  step: number;
  min: number;
  max: number;
}

export interface LinearScale {
  map(value: number): number;
  invert(position: number): number;
}

export interface Point {
  x: number;
  y: number;
}

const DEFAULT_COUNT = 5;
const TOLERANCE = 1e-9;
const MAX_TICKS = 10000;
const STEP_CANDIDATES = [1, 2, 5, 10] as const;

/** Round a value to a fixed number of decimal places. */
function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/** Number of decimal places needed to display a nice step exactly. */
function decimalsOf(step: number): number {
  return Math.max(0, -Math.floor(Math.log10(step)));
}

/** Smallest of 1, 2, 5, 10 times a power of ten that is at least `raw`. */
function niceStep(raw: number): number {
  const exponent = Math.floor(Math.log10(raw));
  const magnitude = Math.pow(10, exponent);
  const fraction = raw / magnitude;
  let chosen = 10;
  for (const candidate of STEP_CANDIDATES) {
    if (fraction <= candidate * (1 + TOLERANCE)) {
      chosen = candidate;
      break;
    }
  }
  return chosen * magnitude;
}

/** Widen a zero-width interval so that at least two ticks can be produced. */
function widen(min: number): [number, number] {
  const delta = min === 0 ? 1 : Math.abs(min) / 2;
  return [min - delta, min + delta];
}

/**
 * Choose readable tick values for a numeric range.
 * The step is the smallest of 1, 2, 5 or 10 times a power of ten that is at
 * least `(max - min) / count`; the bounds are rounded outwards to multiples of
 * that step and every multiple in between is returned.
 */
export function niceTicks(min: number, max: number, count: number = DEFAULT_COUNT): TickResult {
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { ticks: [], step: 0, min, max };
  }

  let low = min;
  let high = max;
  if (low > high) {
    [low, high] = [high, low];
  }
  if (low === high) {
    [low, high] = widen(low);
  }

  const requested = Number.isFinite(count) && count > 0 ? Math.floor(count) : DEFAULT_COUNT;
  const step = niceStep((high - low) / Math.max(1, requested));
  const decimals = decimalsOf(step);

  const start = roundTo(Math.floor(low / step) * step, decimals);
  const end = roundTo(Math.ceil(high / step) * step, decimals);

  const ticks: number[] = [];
  for (let i = 0; i < MAX_TICKS; i += 1) {
    const value = roundTo(start + i * step, decimals);
    if (value > end + step * TOLERANCE) {
      break;
    }
    ticks.push(value);
  }
  if (ticks.length === 0) {
    ticks.push(start);
  }

  return { ticks, step, min: start, max: end };
}

/**
 * Map a numeric domain linearly onto a numeric range, in either direction.
 * A zero-width domain maps every value to the start of the range; with
 * `clamp: true` neither direction leaves its bounds.
 */
export function linearScale(
  domain: [number, number],
  range: [number, number],
  options: { clamp?: boolean } = {}
): LinearScale {
  const [domainStart, domainEnd] = domain;
  const [rangeStart, rangeEnd] = range;
  const clamp = options.clamp === true;

  const lowDomain = Math.min(domainStart, domainEnd);
  const highDomain = Math.max(domainStart, domainEnd);
  const lowRange = Math.min(rangeStart, rangeEnd);
  const highRange = Math.max(rangeStart, rangeEnd);

  return {
    map(value: number): number {
      if (domainStart === domainEnd) {
        return rangeStart;
      }
      const mapped =
        rangeStart + ((value - domainStart) / (domainEnd - domainStart)) * (rangeEnd - rangeStart);
      return clamp ? Math.min(highRange, Math.max(lowRange, mapped)) : mapped;
    },
    invert(position: number): number {
      if (domainStart === domainEnd) {
        return domainStart;
      }
      const inverted =
        domainStart + ((position - rangeStart) / (rangeEnd - rangeStart)) * (domainEnd - domainStart);
      return clamp ? Math.min(highDomain, Math.max(lowDomain, inverted)) : inverted;
    }
  };
}

/** Twice the triangle area formed by three points (sign is irrelevant). */
function triangleArea(a: Point, b: Point, c: Point): number {
  return Math.abs((a.x - c.x) * (b.y - a.y) - (a.x - b.x) * (c.y - a.y));
}

/**
 * Reduce a series to `threshold` points with the Largest-Triangle-Three-Buckets
 * method. The first and last points are always kept and every returned point
 * is taken from the input, so spikes survive. The input is never mutated.
 */
export function lttb(points: Point[], threshold: number): Point[] {
  const length = points.length;
  if (length < 3 || threshold >= length) {
    return points.slice();
  }
  if (!Number.isFinite(threshold) || threshold < 3) {
    return [points[0]!, points[length - 1]!];
  }

  const sampled: Point[] = [points[0]!];
  const bucketSize = (length - 2) / (threshold - 2);
  let anchor = 0;

  for (let bucket = 0; bucket < threshold - 2; bucket += 1) {
    const start = Math.floor(bucket * bucketSize) + 1;
    const end = Math.min(length - 1, Math.floor((bucket + 1) * bucketSize) + 1);
    const rangeEnd = Math.max(start + 1, end);

    const nextStart = Math.floor((bucket + 1) * bucketSize) + 1;
    const nextEnd = Math.min(length, Math.floor((bucket + 2) * bucketSize) + 1);
    const safeNextEnd = Math.max(nextStart + 1, nextEnd);

    let averageX = 0;
    let averageY = 0;
    const nextCount = safeNextEnd - nextStart;
    for (let i = nextStart; i < safeNextEnd; i += 1) {
      averageX += points[i]!.x;
      averageY += points[i]!.y;
    }
    averageX /= nextCount;
    averageY /= nextCount;

    const average: Point = { x: averageX, y: averageY };
    let maxArea = -1;
    let chosen = start;
    for (let i = start; i < rangeEnd && i < length; i += 1) {
      const area = triangleArea(points[anchor]!, points[i]!, average);
      if (area > maxArea) {
        maxArea = area;
        chosen = i;
      }
    }

    sampled.push(points[chosen]!);
    anchor = chosen;
  }

  sampled.push(points[length - 1]!);
  return sampled;
}
