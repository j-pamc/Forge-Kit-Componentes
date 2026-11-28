/**
 * Positioner — P7 primitive (spec/primitives/positioner.md)
 * DOM geometry is our own; fixed strategy (portal/top layer, see P2).
 * Source: our own spec — no positioning library code was consulted.
 */

export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';
export type Placement = Side | `${Side}-${Align}`;
export type Direction = 'ltr' | 'rtl';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ComputeInput {
  anchor: Rect;
  floating: { width: number; height: number };
  viewport: { width: number; height: number };
  placement?: Placement;
  offset?: number;
  padding?: number;
  direction?: Direction;
  arrow?: { size: number } | null;
}

export interface Position {
  x: number;
  y: number;
  /** Effective placement (after the flip). */
  placement: Placement;
  strategy: 'fixed';
  arrow: { x: number; y: number } | null;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const OPPOSITE: Record<Side, Side> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left'
};

function parse(placement: Placement): { side: Side; align: Align } {
  const [side, align] = placement.split('-') as [Side, Align | undefined];
  return { side, align: align ?? 'center' };
}

export function computePosition(input: ComputeInput): Position {
  const { anchor, floating, viewport } = input;
  const offset = input.offset ?? 8;
  const padding = input.padding ?? 8;
  const direction = input.direction ?? 'ltr';
  const { side: preferred, align } = parse(input.placement ?? 'bottom');

  let side = preferred;
  const vertical = side === 'top' || side === 'bottom';

  // RTL swaps start/end on vertical placements (spec rule 2)
  let effectiveAlign = align;
  if (vertical && direction === 'rtl' && align !== 'center') {
    effectiveAlign = align === 'start' ? 'end' : 'start';
  }

  const base = (): { x: number; y: number } => {
    if (side === 'bottom' || side === 'top') {
      const y =
        side === 'bottom'
          ? anchor.y + anchor.height + offset
          : anchor.y - floating.height - offset;
      let x: number;
      if (effectiveAlign === 'start') x = anchor.x;
      else if (effectiveAlign === 'end') x = anchor.x + anchor.width - floating.width;
      else x = anchor.x + anchor.width / 2 - floating.width / 2;
      return { x, y };
    }
    const x =
      side === 'right'
        ? anchor.x + anchor.width + offset
        : anchor.x - floating.width - offset;
    let y: number;
    if (align === 'start') y = anchor.y;
    else if (align === 'end') y = anchor.y + anchor.height - floating.height;
    else y = anchor.y + anchor.height / 2 - floating.height / 2;
    return { x, y };
  };

  const fits = (candidate: Side): boolean => {
    if (candidate === 'bottom')
      return anchor.y + anchor.height + offset + floating.height <= viewport.height - padding;
    if (candidate === 'top') return anchor.y - offset - floating.height >= padding;
    if (candidate === 'right')
      return anchor.x + anchor.width + offset + floating.width <= viewport.width - padding;
    return anchor.x - offset - floating.width >= padding;
  };

  let { x, y } = base();

  // Flip (spec rule 4): only runs if the preferred side overflows and the opposite fits
  const overflowsPreferred =
    side === 'bottom'
      ? y + floating.height > viewport.height - padding
      : side === 'top'
        ? y < padding
        : side === 'right'
          ? x + floating.width > viewport.width - padding
          : x < padding;

  if (overflowsPreferred && fits(OPPOSITE[side])) {
    side = OPPOSITE[side];
    ({ x, y } = base());
  }

  // Shift/clamp (spec rule 5)
  x = clamp(x, padding, viewport.width - floating.width - padding);
  y = clamp(y, padding, viewport.height - floating.height - padding);

  // Arrow (spec rule 6)
  let arrow: { x: number; y: number } | null = null;
  if (input.arrow) {
    const size = input.arrow.size;
    if (side === 'bottom' || side === 'top') {
      const center = anchor.x + anchor.width / 2 - x;
      arrow = {
        x: clamp(center, size, floating.width - size),
        y: side === 'bottom' ? 0 : floating.height
      };
    } else {
      const center = anchor.y + anchor.height / 2 - y;
      arrow = {
        x: side === 'right' ? 0 : floating.width,
        y: clamp(center, size, floating.height - size)
      };
    }
  }

  const placement: Placement =
    align === 'center' || align === undefined ? side : `${side}-${align}`;

  return { x, y, placement, strategy: 'fixed', arrow };
}

/**
 * Ancestors with overflow != visible, nearest first.
 * The consumer listens to scroll on each one (with capture) — createPositioner does it.
 */
export function getScrollParents(el: Element): HTMLElement[] {
  const parents: HTMLElement[] = [];
  let current = el.parentElement;
  while (current) {
    const overflow = getComputedStyle(current).overflow;
    if (overflow.includes('auto') || overflow.includes('scroll') || overflow.includes('hidden')) {
      parents.push(current);
    }
    current = current.parentElement;
  }
  return parents;
}

export interface PositionerOptions {
  placement?: Placement;
  offset?: number;
  padding?: number;
  direction?: Direction | 'auto';
  arrow?: boolean;
  arrowSize?: number;
  /** Sets the floating width to the anchor width before measuring (Select/Combobox). */
  matchAnchorWidth?: boolean;
  onUpdate?: (position: Position) => void;
}

export interface Positioner {
  update(): Position;
  destroy(): void;
  placement(): Placement;
}

export function createPositioner(
  anchor: HTMLElement,
  floating: HTMLElement,
  options: PositionerOptions = {}
): Positioner {
  let current: Position | null = null;

  const resolveDirection = (): Direction => {
    if (options.direction && options.direction !== 'auto') return options.direction;
    return anchor.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
  };

  const update = (): Position => {
    const a = anchor.getBoundingClientRect();
    if (options.matchAnchorWidth) floating.style.width = `${a.width}px`;
    const f = floating.getBoundingClientRect();
    current = computePosition({
      anchor: { x: a.x, y: a.y, width: a.width, height: a.height },
      // With matchAnchorWidth the width is the anchor's by construction; measuring it can read a stale
      // content-box size (RTL end alignment then drifts by the padding and border).
      floating: { width: options.matchAnchorWidth ? a.width : f.width, height: f.height },
      viewport: { width: window.innerWidth, height: window.innerHeight },
      placement: options.placement,
      offset: options.offset,
      padding: options.padding,
      direction: resolveDirection(),
      arrow: options.arrow ? { size: options.arrowSize ?? 8 } : null
    });

    floating.style.position = current.strategy;
    floating.style.left = `${current.x}px`;
    floating.style.top = `${current.y}px`;
    if (current.arrow) {
      floating.style.setProperty('--fkc-arrow-x', `${current.arrow.x}px`);
      floating.style.setProperty('--fkc-arrow-y', `${current.arrow.y}px`);
    }
    options.onUpdate?.(current);
    return current;
  };

  const onScroll = () => update();
  // A single capture listener covers scroll from scrollable ancestors and the document,
  // without double firing (spec, rule 8).
  window.addEventListener('scroll', onScroll, { capture: true });
  window.addEventListener('resize', onScroll);

  update();

  let destroyed = false;
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
    },
    placement: () => current?.placement ?? (options.placement ?? 'bottom')
  };
}
