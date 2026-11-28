# Spec: PanZoom (P18)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (pure functions, no DOM)
- Spec source: affine view transform `screen = world * k + (x, y)`; WCAG 2.5.1 and 2.5.7 (every gesture has a single-pointer or keyboard alternative, provided by the consumer with `pan` and `zoomAt`)
- Status: approved for implementation (2026-11-16)
- Consumers: diagram family (OrgChart, Flowchart, MindMap, Pipeline), Chart (zoom and brush), DocumentViewer

## 1. Purpose

The maths of a pannable, zoomable canvas, separate from any event wiring, so the same code serves wheel, pinch, keyboard and buttons.

## 2. API

```ts
interface View { x: number; y: number; k: number }            // translation in screen px, scale factor
interface ScaleLimits { min?: number; max?: number }           // defaults 0.1 and 8
interface Size { width: number; height: number }
interface Bounds { x: number; y: number; width: number; height: number }

identityView(): View                                           // { x: 0, y: 0, k: 1 }
pan(view: View, dx: number, dy: number): View
zoomAt(view: View, factor: number, cx: number, cy: number, limits?: ScaleLimits): View
toWorld(view: View, sx: number, sy: number): { x: number; y: number }
toScreen(view: View, wx: number, wy: number): { x: number; y: number }
fitBounds(bounds: Bounds, viewport: Size, options?: { padding?: number } & ScaleLimits): View
wheelFactor(deltaY: number, sensitivity?: number): number     // default sensitivity 0.002
```

## 3. Behaviour (testable rules)

1. Every function is pure: it returns a new `View` and never mutates its input.
2. **`pan`** adds `dx` and `dy` to `x` and `y`; `k` is unchanged.
3. **`zoomAt`** multiplies `k` by `factor`, clamped to `[min, max]`, and adjusts `x` and `y` so the world point under screen point `(cx, cy)` stays under it. When clamping changes the effective factor, the anchor still holds.
4. A `factor` that is not a finite positive number returns the view unchanged.
5. **`toWorld`** and **`toScreen`** are inverses: `toScreen(v, ...toWorld(v, sx, sy))` equals `(sx, sy)` within floating-point error.
6. **`fitBounds`** returns the view in which `bounds` fits entirely inside `viewport` minus `padding` on every side (default 0), centred on both axes, with `k` clamped to the limits. Empty bounds (zero width or height) or an empty viewport return the identity view.
7. **`wheelFactor`** is `exp(-deltaY * sensitivity)`: `0` gives `1`, a negative delta (scroll up) zooms in, and opposite deltas cancel (`wheelFactor(d) * wheelFactor(-d) === 1` within error).

## 4. Required tests

`packages/behaviors/test/pan-zoom.test.ts`: the vectors in rules 1 to 7, including zoom anchored at a point, clamping at both limits with the anchor kept, the round trip, two fit cases (one clamped), and the wheel factor.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-16",
  "declaration": "No third-party source code consulted or copied; implemented from the definition of an affine view transform and the project's own inventory.",
  "assistedBy": null
}
```
