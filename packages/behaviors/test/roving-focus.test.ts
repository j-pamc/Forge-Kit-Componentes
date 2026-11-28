/**
 * Spec tests — RovingFocus (spec/primitives/roving-focus.md; P5)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { createRovingFocus } from '../src/index.ts';

const build = (dir?: 'ltr' | 'rtl') => {
  const container = document.createElement('div');
  if (dir) container.setAttribute('dir', dir);
  container.innerHTML = `
    <button id="i0">A</button>
    <button id="i1" disabled>B</button>
    <button id="i2">C</button>
  `;
  document.body.append(container);
  const items = ['i0', 'i1', 'i2'].map((id) => container.querySelector(`#${id}`) as HTMLButtonElement);
  return { container, items };
};

const activeIndex = (items: HTMLButtonElement[]) =>
  items.findIndex((el) => el.getAttribute('tabindex') === '0');

let cleanups: Array<() => void> = [];
afterEach(() => {
  for (const c of cleanups) c();
  cleanups = [];
  document.body.innerHTML = '';
});

describe('RovingFocus (P5) — initial state', () => {
  it('exactly one tab stop: first enabled item gets tabindex 0, the rest -1', () => {
    const { container, items } = build();
    const rf = createRovingFocus(container, {});
    cleanups.push(rf.destroy);

    expect(items[0]!.getAttribute('tabindex')).toBe('0');
    expect(items[1]!.getAttribute('tabindex')).toBe('-1'); // even disabled
    expect(items[2]!.getAttribute('tabindex')).toBe('-1');
    expect(items.filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1);
    expect(rf.currentIndex()).toBe(0);
  });
});

describe('RovingFocus (P5) — keys (spec rule 2)', () => {
  it('ArrowDown moves to the next ENABLED item and transfers focus/tabindex', () => {
    const { container, items } = build();
    const onChange = vi.fn();
    const rf = createRovingFocus(container, { onIndexChange: onChange });
    cleanups.push(rf.destroy);

    fireEventKey(container, 'ArrowDown');
    expect(rf.currentIndex()).toBe(2); // i1 disabled skipped
    expect(document.activeElement).toBe(items[2]);
    expect(onChange).toHaveBeenCalledWith(2);
    // single tab stop preserved
    expect(items.filter((el) => el.getAttribute('tabindex') === '0')).toHaveLength(1);
  });

  it('loop: true wraps; loop: false stops at the end (key still consumed)', () => {
    const { container } = build();
    const rf = createRovingFocus(container, { loop: false });
    cleanups.push(rf.destroy);
    fireEventKey(container, 'ArrowDown'); // 0 → 2 (skips disabled)
    expect(rf.currentIndex()).toBe(2);
    const ev = keyEvent('ArrowDown');
    container.dispatchEvent(ev);
    expect(rf.currentIndex()).toBe(2); // no wrap
    expect(ev.defaultPrevented).toBe(true); // still consumed (no scroll)

    const { container: c2 } = build();
    const rf2 = createRovingFocus(c2, { loop: true });
    cleanups.push(rf2.destroy);
    fireEventKey(c2, 'ArrowDown');
    fireEventKey(c2, 'ArrowDown'); // 2 → wrap → 0
    expect(rf2.currentIndex()).toBe(0);
  });

  it('orientation horizontal: ArrowRight is next, ArrowDown is ignored', () => {
    const { container } = build();
    const rf = createRovingFocus(container, { orientation: 'horizontal', loop: false });
    cleanups.push(rf.destroy);
    fireEventKey(container, 'ArrowDown');
    expect(rf.currentIndex()).toBe(0); // vertical key ignored
    fireEventKey(container, 'ArrowRight');
    expect(rf.currentIndex()).toBe(2); // skips disabled
  });

  it('RTL: ArrowRight moves to the previous item', () => {
    const { container } = build('rtl');
    const rf = createRovingFocus(container, { orientation: 'horizontal' });
    cleanups.push(rf.destroy);
    fireEventKey(container, 'ArrowRight');
    expect(rf.currentIndex()).toBe(2); // previous from 0 wraps (loop default)
    fireEventKey(container, 'ArrowLeft');
    expect(rf.currentIndex()).toBe(0);
  });

  it('Home and End jump to first/last enabled item', () => {
    const { container } = build();
    const rf = createRovingFocus(container, {});
    cleanups.push(rf.destroy);
    fireEventKey(container, 'End');
    expect(rf.currentIndex()).toBe(2);
    fireEventKey(container, 'Home');
    expect(rf.currentIndex()).toBe(0);
  });

  it('handled keys are prevented, others are not', () => {
    const { container } = build();
    const rf = createRovingFocus(container, {});
    cleanups.push(rf.destroy);
    const arrow = keyEvent('ArrowDown');
    container.dispatchEvent(arrow);
    expect(arrow.defaultPrevented).toBe(true);
    const enter = keyEvent('Enter');
    container.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    expect(rf.currentIndex()).toBe(2); // Enter does not move the active item
  });
});

describe('RovingFocus (P5) — pointer, update, destroy (spec rules 4-6)', () => {
  it('pointerdown on an item makes it active', () => {
    const { container, items } = build();
    const onChange = vi.fn();
    const rf = createRovingFocus(container, { onIndexChange: onChange });
    cleanups.push(rf.destroy);
    fireEventPointerDown(items[2]!);
    expect(rf.currentIndex()).toBe(2);
    expect(items[2]!.getAttribute('tabindex')).toBe('0');
    expect(items[0]!.getAttribute('tabindex')).toBe('-1');
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('update() collects items added to the DOM', () => {
    const { container, items } = build();
    const rf = createRovingFocus(container, {});
    cleanups.push(rf.destroy);
    const extra = document.createElement('button');
    extra.id = 'i3';
    extra.textContent = 'D';
    container.append(extra);
    rf.update();
    fireEventKey(container, 'End');
    expect(rf.currentIndex()).toBe(3);
    expect(items[2]!.getAttribute('tabindex')).toBe('-1');
  });

  it('destroy() removes the key behaviour', () => {
    const { container } = build();
    const rf = createRovingFocus(container, {});
    rf.destroy();
    fireEventKey(container, 'ArrowDown');
    expect(rf.currentIndex()).toBe(0); // untouched
  });
});

// --- tiny helpers (fireEvent-free so cancelable events are explicit) ---
function keyEvent(key: string) {
  return new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
}
function fireEventKey(container: Element, key: string) {
  container.dispatchEvent(keyEvent(key));
}
function fireEventPointerDown(target: Element) {
  target.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
}
