/**
 * RovingFocus — primitive P5 (spec/primitives/roving-focus.md)
 * One tab stop per composite widget; arrows move the active item (APG keyboard interface).
 */

export type RovingOrientation = 'horizontal' | 'vertical' | 'both';
export type RovingDirection = 'ltr' | 'rtl' | 'auto';

export interface RovingFocusOptions {
  selector?: string;
  orientation?: RovingOrientation;
  loop?: boolean;
  direction?: RovingDirection;
  onIndexChange?: (index: number) => void;
}

export interface RovingFocus {
  update(): void;
  focusIndex(index: number): void;
  currentIndex(): number;
  destroy(): void;
}

const DEFAULT_SELECTOR = 'button, [role="option"], [role="tab"], a[href], input';

export function createRovingFocus(
  container: HTMLElement,
  options: RovingFocusOptions = {}
): RovingFocus {
  const selector = options.selector ?? DEFAULT_SELECTOR;
  const orientation = options.orientation ?? 'vertical';
  const loop = options.loop ?? true;

  let items: HTMLElement[] = [];
  let active = -1;
  let destroyed = false;

  const isEnabled = (el: HTMLElement) =>
    !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true';

  const resolveDirection = (): 'ltr' | 'rtl' => {
    if (options.direction && options.direction !== 'auto') return options.direction;
    return container.closest('[dir]')?.getAttribute('dir') === 'rtl' ? 'rtl' : 'ltr';
  };

  const collect = () => {
    items = Array.from(container.querySelectorAll<HTMLElement>(selector));
  };

  const applyTabindexes = (index: number) => {
    items.forEach((el, i) => {
      el.setAttribute('tabindex', i === index ? '0' : '-1');
    });
  };

  const setActive = (index: number, focus: boolean) => {
    active = index;
    applyTabindexes(index);
    if (focus && items[index]) items[index]!.focus();
    options.onIndexChange?.(index);
  };

  const firstEnabled = () => items.findIndex((el) => isEnabled(el));
  const lastEnabled = () => {
    for (let i = items.length - 1; i >= 0; i--) {
      if (isEnabled(items[i]!)) return i;
    }
    return -1;
  };

  /** ±1 movement skipping disabled items; wraps only when loop is on. */
  const step = (delta: number): number => {
    const n = items.length;
    if (n === 0) return -1;
    let idx = active;
    for (let visited = 0; visited < n; visited++) {
      idx += delta;
      if (idx >= n) {
        if (!loop) return -1;
        idx = 0;
      } else if (idx < 0) {
        if (!loop) return -1;
        idx = n - 1;
      }
      if (isEnabled(items[idx]!)) return idx;
    }
    return -1;
  };

  const onKeydown = (event: KeyboardEvent) => {
    const horizontal = orientation !== 'vertical';
    const vertical = orientation !== 'horizontal';
    const rtl = resolveDirection() === 'rtl';
    let target = -1;

    switch (event.key) {
      case 'ArrowDown':
        if (!vertical) return;
        target = step(1);
        break;
      case 'ArrowUp':
        if (!vertical) return;
        target = step(-1);
        break;
      case 'ArrowRight':
        if (!horizontal) return;
        target = rtl ? step(-1) : step(1); // RTL swaps (spec rule 2)
        break;
      case 'ArrowLeft':
        if (!horizontal) return;
        target = rtl ? step(1) : step(-1);
        break;
      case 'Home':
        target = firstEnabled();
        break;
      case 'End':
        target = lastEnabled();
        break;
      default:
        return; // unhandled keys are ignored
    }

    event.preventDefault(); // handled keys are consumed, even at the boundaries
    if (target >= 0 && target !== active) setActive(target, true);
  };

  const onPointerdown = (event: Event) => {
    const target = event.target as Element | null;
    const el = target?.closest<HTMLElement>(selector);
    if (!el || !container.contains(el)) return;
    const index = items.indexOf(el);
    if (index < 0 || !isEnabled(el) || index === active) return;
    setActive(index, false); // tabindex transfer; focus is the browser's business
  };

  // Initial state: first enabled item is the single tab stop (spec rule 1, no callback)
  collect();
  active = firstEnabled();
  if (active >= 0) applyTabindexes(active);

  container.addEventListener('keydown', onKeydown);
  container.addEventListener('pointerdown', onPointerdown);

  return {
    update() {
      if (destroyed) return;
      collect();
      if (active >= items.length) active = items.length - 1;
      if (active < 0 || (active >= 0 && !items[active])) active = firstEnabled();
      if (active >= 0) applyTabindexes(active);
    },
    focusIndex(index: number) {
      if (destroyed) return;
      if (index < 0 || index >= items.length || !isEnabled(items[index]!)) return;
      setActive(index, true);
    },
    currentIndex: () => active,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      container.removeEventListener('keydown', onKeydown);
      container.removeEventListener('pointerdown', onPointerdown);
      // tabindexes left as-is (documented in the spec): the consumer remounts clean state
    }
  };
}
