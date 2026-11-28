/**
 * PanZoom — P18 primitive (spec/primitives/pan-zoom.md)
 * The maths of a pannable, zoomable canvas: an affine view transform
 * `screen = world * k + (x, y)` — pure functions, no DOM.
 */

export interface View {
  x: number;
  y: number;
  k: number;
}

export interface ScaleLimits {
  min?: number;
  max?: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const DEFAULT_MIN = 0.1;
const DEFAULT_MAX = 8;
const DEFAULT_SENSITIVITY = 0.002;

/** Order the limits; the defaults are 0.1 and 8. */
function limitsOf(limits?: ScaleLimits): [number, number] {
  const min = limits?.min ?? DEFAULT_MIN;
  const max = limits?.max ?? DEFAULT_MAX;
  return min <= max ? [min, max] : [max, min];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The identity view: no translation, scale 1. */
export function identityView(): View {
  return { x: 0, y: 0, k: 1 };
}

/** Translate the view; the scale is unchanged. */
export function pan(view: View, dx: number, dy: number): View {
  return { x: view.x + dx, y: view.y + dy, k: view.k };
}

/**
 * Multiply the scale by `factor`, clamped to the limits, keeping the world
 * point under the screen point `(cx, cy)` fixed even when clamping applies.
 */
export function zoomAt(
  view: View,
  factor: number,
  cx: number,
  cy: number,
  limits?: ScaleLimits
): View {
  if (!Number.isFinite(factor) || factor <= 0 || !(view.k > 0) || !Number.isFinite(view.k)) {
    return view;
  }
  const [min, max] = limitsOf(limits);
  const k = clamp(view.k * factor, min, max);
  const worldX = (cx - view.x) / view.k;
  const worldY = (cy - view.y) / view.k;
  return { x: cx - worldX * k, y: cy - worldY * k, k };
}

/** Convert a screen point to world coordinates. */
export function toWorld(view: View, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - view.x) / view.k, y: (sy - view.y) / view.k };
}

/** Convert a world point to screen coordinates. */
export function toScreen(view: View, wx: number, wy: number): { x: number; y: number } {
  return { x: wx * view.k + view.x, y: wy * view.k + view.y };
}

/**
 * The view in which `bounds` fits inside `viewport` minus `padding` on every
 * side, centred on both axes. Empty bounds or an empty viewport give the
 * identity view.
 */
export function fitBounds(
  bounds: Bounds,
  viewport: Size,
  options: { padding?: number } & ScaleLimits = {}
): View {
  const padding = options.padding ?? 0;
  const availableWidth = viewport.width - padding * 2;
  const availableHeight = viewport.height - padding * 2;
  if (bounds.width <= 0 || bounds.height <= 0 || availableWidth <= 0 || availableHeight <= 0) {
    return identityView();
  }

  const [min, max] = limitsOf(options);
  const k = clamp(
    Math.min(availableWidth / bounds.width, availableHeight / bounds.height),
    min,
    max
  );
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  return {
    x: viewport.width / 2 - centerX * k,
    y: viewport.height / 2 - centerY * k,
    k
  };
}

/** Wheel-driven scale factor: `exp(-deltaY * sensitivity)`. */
export function wheelFactor(deltaY: number, sensitivity: number = DEFAULT_SENSITIVITY): number {
  return Math.exp(-deltaY * sensitivity);
}
