/**
 * DragSession — primitive P11 (spec/primitives/drag-session.md)
 * One state machine for picking something up, moving it over targets and
 * dropping or cancelling it — pure logic, hit testing and scrolling are injected.
 */

import type { Point } from './scale';

/** Lifecycle of a drag session. */
export type DragState = 'idle' | 'pending' | 'dragging';

/** What a drag session reports so the component can update a live region. */
export type DragAnnouncement<Item, Target> =
  | { type: 'pickup'; item: Item }
  | { type: 'over'; item: Item; target: Target; position: number; total: number }
  | { type: 'drop'; item: Item; target: Target }
  | { type: 'cancel'; item: Item }
  | { type: 'refused'; item: Item; target: Target | null };

/** Injected collaborators: targets, hit testing, policy and callbacks. */
export interface DragEvents<Item, Target> {
  targets: () => Target[];
  targetAt: (point: Point) => Target | null;
  canDrop?: (item: Item, target: Target) => boolean;
  onDrop: (item: Item, target: Target) => void;
  onCancel?: (item: Item) => void;
  announce?: (event: DragAnnouncement<Item, Target>) => void;
  threshold?: number;
}

/** Public surface of a drag session. */
export interface DragSession<Item, Target> {
  readonly state: DragState;
  readonly item: Item | null;
  readonly target: Target | null;
  pointerDown(item: Item, point: Point): void;
  pointerMove(point: Point): void;
  pointerUp(point: Point): void;
  pointerCancel(): void;
  keyboard(item: Item, key: string): void;
  destroy(): void;
}

const DEFAULT_THRESHOLD = 4;
const DEFAULT_EDGE = 40;
const DEFAULT_MAX_SPEED = 20;

/** Straight-line distance between two points. */
function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Signed scroll speed for one axis; zero when the point is far from both sides. */
function axisDelta(
  start: number,
  end: number,
  value: number,
  edge: number,
  maxSpeed: number
): number {
  const fromStart = value - start;
  const fromEnd = end - value;
  const towardsStart = fromStart <= fromEnd;
  const gap = towardsStart ? fromStart : fromEnd;
  if (gap >= edge) return 0;
  if (gap <= 0) return towardsStart ? -maxSpeed : maxSpeed;
  const speed = (maxSpeed * (edge - gap)) / edge;
  const signed = towardsStart ? -speed : speed;
  return signed === 0 ? 0 : signed;
}

/**
 * Scroll speed near the edges of `rect` for a pointer at `point`.
 * Grows linearly from zero at `edge` to `maxSpeed` at the border, stays capped
 * beyond it, and is negative towards the start of each axis. A zero is never -0.
 */
export function autoScrollDelta(
  rect: { left: number; top: number; right: number; bottom: number },
  point: Point,
  options: { edge?: number; maxSpeed?: number } = {}
): { dx: number; dy: number } {
  const edge = options.edge ?? DEFAULT_EDGE;
  const maxSpeed = options.maxSpeed ?? DEFAULT_MAX_SPEED;
  return {
    dx: axisDelta(rect.left, rect.right, point.x, edge, maxSpeed),
    dy: axisDelta(rect.top, rect.bottom, point.y, edge, maxSpeed)
  };
}

/**
 * Create a pointer and keyboard drag session. The component owns rendering;
 * this decides state, tracked target and the announcements a live region needs.
 */
export function createDragSession<Item, Target>(
  events: DragEvents<Item, Target>
): DragSession<Item, Target> {
  const threshold = events.threshold ?? DEFAULT_THRESHOLD;
  const canDrop: (item: Item, target: Target) => boolean = events.canDrop ?? (() => true);

  let state: DragState = 'idle';
  let item: Item | null = null;
  let target: Target | null = null;
  let start: Point | null = null;
  let destroyed = false;

  const reset = () => {
    state = 'idle';
    item = null;
    target = null;
    start = null;
  };

  const announces = (event: DragAnnouncement<Item, Target>) => events.announce?.(event);

  const accepts = (candidate: Target): boolean => {
    if (item === null) return false;
    return canDrop(item, candidate);
  };

  const announceOver = (candidate: Target) => {
    if (item === null) return;
    const list = events.targets();
    announces({
      type: 'over',
      item,
      target: candidate,
      position: list.indexOf(candidate) + 1,
      total: list.length
    });
  };

  /** Store the tracked target, announcing only a change to a non-null value. */
  const trackTarget = (next: Target | null) => {
    if (next === target) return;
    target = next;
    if (next !== null) announceOver(next);
  };

  /** Hit test, then apply the drop policy; a refused target is no target. */
  const resolveTarget = (point: Point): Target | null => {
    const candidate = events.targetAt(point);
    return candidate !== null && accepts(candidate) ? candidate : null;
  };

  const cancelDrag = () => {
    const held = item;
    reset();
    if (held === null) return;
    events.onCancel?.(held);
    announces({ type: 'cancel', item: held });
  };

  const dropOnTarget = (held: Item) => {
    if (target === null) {
      announces({ type: 'refused', item: held, target: null });
      return;
    }
    const chosen = target;
    reset();
    events.onDrop(held, chosen);
    announces({ type: 'drop', item: held, target: chosen });
  };

  /** Select the next or previous accepting target, staying put at either end. */
  const moveTarget = (direction: 1 | -1) => {
    const list = events.targets();
    const current = target === null ? -1 : list.indexOf(target);
    const from = current < 0 ? (direction === 1 ? -1 : list.length) : current;
    for (let index = from + direction; index >= 0 && index < list.length; index += direction) {
      const candidate = list[index];
      if (candidate !== undefined && accepts(candidate)) {
        trackTarget(candidate);
        return;
      }
    }
  };

  return {
    get state() {
      return state;
    },
    get item() {
      return item;
    },
    get target() {
      return target;
    },

    pointerDown(nextItem: Item, point: Point) {
      if (destroyed || state !== 'idle') return;
      state = 'pending';
      item = nextItem;
      target = null;
      start = point;
    },

    pointerMove(point: Point) {
      if (destroyed) return;
      if (state === 'pending' && start !== null && distance(start, point) < threshold) return;
      if (state === 'pending') {
        state = 'dragging';
        start = null;
        const held = item;
        if (held !== null) announces({ type: 'pickup', item: held });
      }
      if (state === 'dragging') trackTarget(resolveTarget(point));
    },

    pointerUp(point: Point) {
      if (destroyed) return;
      if (state === 'pending') {
        reset();
        return;
      }
      if (state !== 'dragging') return;
      const held = item;
      if (held === null) {
        reset();
        return;
      }
      const next = resolveTarget(point);
      reset();
      if (next !== null) {
        events.onDrop(held, next);
        announces({ type: 'drop', item: held, target: next });
      } else {
        events.onCancel?.(held);
        announces({ type: 'cancel', item: held });
      }
    },

    pointerCancel() {
      if (destroyed) return;
      if (state === 'dragging') cancelDrag();
      else if (state === 'pending') reset();
    },

    keyboard(nextItem: Item, key: string) {
      if (destroyed) return;
      if (state === 'idle') {
        if (key !== 'Enter' && key !== ' ') return;
        state = 'dragging';
        item = nextItem;
        target = null;
        start = null;
        announces({ type: 'pickup', item: nextItem });
        return;
      }
      if (state !== 'dragging') return;
      const held = item;
      if (held === null) return;
      switch (key) {
        case 'Enter':
        case ' ':
          dropOnTarget(held);
          return;
        case 'Escape':
          cancelDrag();
          return;
        case 'ArrowDown':
        case 'ArrowRight':
          moveTarget(1);
          return;
        case 'ArrowUp':
        case 'ArrowLeft':
          moveTarget(-1);
          return;
        default:
          return;
      }
    },

    destroy() {
      if (destroyed) return;
      const held = state === 'dragging' ? item : null;
      reset();
      destroyed = true;
      if (held === null) return;
      events.onCancel?.(held);
      announces({ type: 'cancel', item: held });
    }
  };
}
