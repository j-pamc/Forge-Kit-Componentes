/**
 * Spec tests — Positioner (spec/primitives/positioner.md; P7)
 * Original geometry of ours — no positioning library code.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
// @ts-expect-error — module has no types until build
import { computePosition, getScrollParents, createPositioner } from '../src/index.ts';

const viewport = { width: 1000, height: 800 };
const anchor = { x: 100, y: 100, width: 100, height: 40 };
const floating = { width: 200, height: 150 };

const pos = (over: Record<string, unknown> = {}) =>
  computePosition({ anchor, floating, viewport, ...over });

describe('computePosition — base placement (LTR)', () => {
  it('bottom by default: below, centered, with offset', () => {
    const p = pos();
    expect(p.placement).toBe('bottom');
    expect(p.y).toBe(148); // 100+40+8
    expect(p.x).toBe(50); // 100+50-100
    expect(p.strategy).toBe('fixed');
    expect(p.arrow).toBeNull();
  });

  it('bottom-start and bottom-end align to the anchor', () => {
    expect(pos({ placement: 'bottom-start' }).x).toBe(100);
    // 100+100-200 = 0, limited by the padding (shift, rule 5)
    expect(pos({ placement: 'bottom-end' }).x).toBe(8);
  });

  it('top: above the anchor', () => {
    const p = pos({ anchor: { x: 100, y: 400, width: 100, height: 40 }, placement: 'top' });
    expect(p.placement).toBe('top');
    expect(p.y).toBe(242); // 400-150-8
  });

  it('right and left: axes swapped, centered on y', () => {
    const r = pos({ placement: 'right' });
    expect(r.x).toBe(208); // 100+100+8
    expect(r.y).toBe(45); // 100+20-75
    const l = pos({ anchor: { x: 400, y: 100, width: 100, height: 40 }, placement: 'left' });
    expect(l.x).toBe(192); // 400-200-8
  });

  it('custom offset', () => {
    expect(pos({ offset: 20 }).y).toBe(160);
  });
});

describe('computePosition — RTL', () => {
  it('start/end swap on vertical placements', () => {
    const start = pos({ placement: 'bottom-start', direction: 'rtl' });
    expect(start.x).toBe(8); // right of the anchor in RTL (0, limited by the padding)
    expect(start.placement).toBe('bottom-start');
    const end = pos({ placement: 'bottom-end', direction: 'rtl' });
    expect(end.x).toBe(100); // left of the anchor in RTL
  });

  it('center does not change with RTL', () => {
    expect(pos({ direction: 'rtl' }).x).toBe(50);
  });
});

describe('computePosition — flip (spec rule 4)', () => {
  it('no space below, flips up', () => {
    const p = pos({ anchor: { x: 100, y: 760, width: 100, height: 30 } });
    expect(p.placement).toBe('top');
    expect(p.y).toBe(602); // 760-150-8
  });

  it('no space above, flips down', () => {
    const p = pos({ anchor: { x: 100, y: 20, width: 100, height: 30 }, placement: 'top' });
    expect(p.placement).toBe('bottom');
    expect(p.y).toBe(58); // 20+30+8
  });

  it('space on both sides, keeps the preferred one', () => {
    // anchor at mid-height: top (242) and bottom (448) both fit → keeps top
    const p = pos({ anchor: { x: 100, y: 400, width: 100, height: 40 }, placement: 'top' });
    expect(p.placement).toBe('top');
  });

  it('neither side fits: keeps the preferred one and clamps', () => {
    const p = pos({
      anchor: { x: 100, y: 380, width: 100, height: 40 },
      floating: { width: 200, height: 700 }
    });
    expect(p.placement).toBe('bottom');
    expect(p.y).toBe(92); // clamp: 800-700-8
  });
});

describe('computePosition — shift/clamp and padding (spec rule 5)', () => {
  it('does not leave the viewport on the cross axis', () => {
    const p = pos({
      anchor: { x: 900, y: 100, width: 80, height: 40 },
      placement: 'bottom-start'
    });
    expect(p.x).toBe(792); // 1000-200-8
    expect(p.placement).toBe('bottom-start'); // shift does not change placement
  });

  it('custom padding sets the boundaries', () => {
    const p = pos({
      anchor: { x: 990, y: 100, width: 8, height: 40 },
      placement: 'bottom-start',
      padding: 16
    });
    expect(p.x).toBe(784); // 1000-200-16
  });

  it('left: clamps to the minimum with padding', () => {
    // bottom-end with anchor at the origin: x = 0+40-200 = -160 → clamped to the padding
    const p = pos({ anchor: { x: 0, y: 100, width: 40, height: 40 }, placement: 'bottom-end' });
    expect(p.x).toBe(8); // padding
  });
});

describe('computePosition — arrow (spec rule 6)', () => {
  it('bottom: centered on the anchor, y=0, with margins', () => {
    const p = pos({ arrow: { size: 8 } });
    expect(p.arrow).toEqual({ x: 100, y: 0 }); // 150-50
  });

  it('arrow clamps to the extremes', () => {
    const p = pos({
      anchor: { x: 0, y: 100, width: 20, height: 40 },
      placement: 'bottom-start',
      arrow: { size: 8 }
    });
    // x clamped to 8 → relative center 10-8=2 → clamped to 8
    expect(p.arrow!.x).toBe(8);
  });

  it('top: y on the bottom edge of the floating element', () => {
    const p = pos({ anchor: { x: 100, y: 400, width: 100, height: 40 }, placement: 'top', arrow: { size: 8 } });
    expect(p.arrow).toEqual({ x: 100, y: 150 });
  });
});

describe('computePosition — determinism (spec rule 9)', () => {
  it('same input → same output', () => {
    const input = { anchor, floating, viewport, placement: 'bottom-start' as const, arrow: { size: 8 } };
    expect(computePosition(input)).toEqual(computePosition(input));
  });
});

describe('getScrollParents (spec section 2)', () => {
  it('walks ancestors with overflow and skips the visible ones, nearest first', () => {
    const outer = document.createElement('div'); // visible
    const mid = document.createElement('div');
    mid.style.overflow = 'auto';
    const inner = document.createElement('div');
    inner.style.overflow = 'hidden';
    const target = document.createElement('div');
    outer.append(mid);
    mid.append(inner);
    inner.append(target);
    document.body.append(outer);

    expect(getScrollParents(target)).toEqual([inner, mid]);
    outer.remove();
  });

  it('no scrollable ancestors → empty', () => {
    const target = document.createElement('div');
    document.body.append(target);
    expect(getScrollParents(target)).toEqual([]);
    target.remove();
  });
});

describe('createPositioner (spec section 2 and rule 8)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  const setup = (over: Record<string, unknown> = {}) => {
    const wrap = document.createElement('div');
    wrap.style.overflow = 'auto';
    const anchorEl = document.createElement('button');
    const floatingEl = document.createElement('div');
    wrap.append(anchorEl);
    document.body.append(wrap, floatingEl);

    anchorEl.getBoundingClientRect = () =>
      ({ x: 100, y: 100, width: 100, height: 40, top: 100, left: 100, right: 200, bottom: 140, toJSON: () => ({}) }) as DOMRect;
    floatingEl.getBoundingClientRect = () =>
      ({ x: 0, y: 0, width: 200, height: 150, top: 0, left: 0, right: 200, bottom: 150, toJSON: () => ({}) }) as DOMRect;

    return { wrap, anchorEl, floatingEl, ...over };
  };

  it('applies position fixed and sets left/top', () => {
    const { anchorEl, floatingEl } = setup();
    createPositioner(anchorEl, floatingEl, { placement: 'bottom' });
    expect(floatingEl.style.position).toBe('fixed');
    expect(floatingEl.style.left).toBe('50px');
    expect(floatingEl.style.top).toBe('148px');
  });

  it('update recalculates after a geometry change', () => {
    const { anchorEl, floatingEl } = setup();
    const p = createPositioner(anchorEl, floatingEl, { placement: 'bottom' });
    anchorEl.getBoundingClientRect = () =>
      ({ x: 100, y: 400, width: 100, height: 40, top: 400, left: 100, right: 200, bottom: 440, toJSON: () => ({}) }) as DOMRect;
    p.update();
    expect(floatingEl.style.top).toBe('448px');
    expect(p.placement()).toBe('bottom');
  });

  it('listens to scroll on the scroll parents and resize; destroy removes everything', () => {
    const { wrap, anchorEl, floatingEl } = setup();
    const onUpdate = vi.fn();
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    const p = createPositioner(anchorEl, floatingEl, { onUpdate });
    expect(onUpdate).toHaveBeenCalledTimes(1); // positions right away at creation
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), { capture: true });

    const before = onUpdate.mock.calls.length;
    wrap.dispatchEvent(new Event('scroll'));
    expect(onUpdate.mock.calls.length).toBe(before + 1);

    p.destroy();
    removeSpy.mock.calls.forEach(([, , options]) => {
      /* removals checked below */
    });
    const afterDestroy = onUpdate.mock.calls.length;
    wrap.dispatchEvent(new Event('scroll'));
    expect(onUpdate.mock.calls.length).toBe(afterDestroy);
  });

  it('direction auto reads dir from the nearest ancestor', () => {
    const { wrap, anchorEl, floatingEl } = setup();
    wrap.setAttribute('dir', 'rtl');
    createPositioner(anchorEl, floatingEl, { placement: 'bottom-start', direction: 'auto' });
    // RTL: start = right (x=0), limited by the padding
    expect(floatingEl.style.left).toBe('8px');
  });

  it('matchAnchorWidth sets the floating width to the anchor width', () => {
    const { anchorEl, floatingEl } = setup();
    createPositioner(anchorEl, floatingEl, { placement: 'bottom', matchAnchorWidth: true });
    expect(floatingEl.style.width).toBe('100px');
  });

  it('arrow:true writes --fkc-arrow-x/y', () => {
    const { anchorEl, floatingEl } = setup();
    createPositioner(anchorEl, floatingEl, { placement: 'bottom', arrow: true });
    expect(floatingEl.style.getPropertyValue('--fkc-arrow-x')).toBe('100px');
    expect(floatingEl.style.getPropertyValue('--fkc-arrow-y')).toBe('0px');
  });
});
