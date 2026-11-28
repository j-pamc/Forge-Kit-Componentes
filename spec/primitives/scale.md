# Spec: Scale (P17)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (pure functions, no DOM)
- Spec source: "nice numbers" tick selection (1, 2, 5 times a power of ten) and the Largest-Triangle-Three-Buckets downsampling method (S. Steinarsson, 2013); written from the published description, no third-party code
- Status: approved for implementation (2026-11-16)
- Consumers: Chart (axes, series downsampling), Gantt (time axis), Scheduler

## 1. Purpose

The numeric half of every axis: choose readable tick values, map a domain to a pixel range and back, and reduce a long series to a few hundred points that keep its visual shape.

## 2. API

```ts
interface TickResult { ticks: number[]; step: number; min: number; max: number }
niceTicks(min: number, max: number, count?: number): TickResult   // count defaults to 5

interface LinearScale { map(value: number): number; invert(position: number): number }
linearScale(domain: [number, number], range: [number, number], options?: { clamp?: boolean }): LinearScale

interface Point { x: number; y: number }
lttb(points: Point[], threshold: number): Point[]
```

## 3. Behaviour (testable rules)

1. **`niceTicks`** picks the step as the smallest of `1, 2, 5, 10` times a power of ten that is greater than or equal to `(max - min) / count`. `min` and `max` of the result are the data bounds rounded **outwards** to multiples of that step; `ticks` lists every multiple between them, inclusive.
2. Tick values are rounded to the decimals of the step, so `0.1 + 0.2` never shows as `0.30000000000000004`.
3. **Degenerate input:** when `min === max` the range is widened around the value (by 1, or by half the value's magnitude when it is not zero) so at least two ticks come back. Non-finite input returns `{ ticks: [], step: 0, min, max }`. `min > max` is swapped.
4. **`linearScale`** maps the domain linearly onto the range, in either direction (a reversed range is allowed). `invert(map(v)) === v` within floating-point error. A zero-width domain maps every value to the start of the range.
5. With `clamp: true`, `map` never leaves the range and `invert` never leaves the domain.
6. **`lttb`** returns the input unchanged (a copy) when `threshold >= points.length`, or when there are fewer than 3 points. A `threshold` below 3 returns the first and last point only.
7. Otherwise the result has exactly `threshold` points, always contains the first and the last point, keeps the input order, and every returned point is one of the input points (no averaging).
8. A single spike in flat data survives downsampling (the method keeps the point that forms the largest triangle with its neighbours).
9. Deterministic: the same input gives the same output. The input array is never mutated.

## 4. Required tests

`packages/behaviors/test/scale.test.ts`: the vectors in rules 1 to 9, including `niceTicks(0, 100)`, `niceTicks(0, 7)`, `niceTicks(3, 97)`, `niceTicks(-1, 1, 4)`, the degenerate cases, a reversed range, clamping, a sine of 100 points reduced to 10, and a spike.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-16",
  "declaration": "No third-party source code consulted or copied; implemented from the published description of the nice-number and LTTB methods and the project's own inventory.",
  "assistedBy": null
}
```
