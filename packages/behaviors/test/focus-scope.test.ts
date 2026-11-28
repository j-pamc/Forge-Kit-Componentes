/**
 * Spec tests — FocusScope P3 (spec/primitives/focus-scope.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createFocusScope, type FocusScope } from '../src';

const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function surface(): { container: HTMLElement; a: HTMLButtonElement; b: HTMLButtonElement; c: HTMLButtonElement } {
  const container = document.createElement('div');
  container.innerHTML = `
    <button id="a">A</button>
    <button id="b" disabled>B</button>
    <button id="c">C</button>
  `;
  document.body.appendChild(container);
  const a = container.querySelector('#a') as HTMLButtonElement;
  const b = container.querySelector('#b') as HTMLButtonElement;
  const c = container.querySelector('#c') as HTMLButtonElement;
  return { container, a, b, c };
}

let scope: FocusScope | null = null;
const open = (container: HTMLElement, options?: Parameters<typeof createFocusScope>[1]) => {
  scope = createFocusScope(container, options);
  return scope;
};

afterEach(() => {
  scope?.destroy();
  scope = null;
  document.body.innerHTML = '';
});

describe('FocusScope — initial focus (spec rule 1)', () => {
  it('focuses the first tabbable when no initialFocus is given (skips disabled)', () => {
    const { container, a } = surface();
    const s = open(container);
    s.focusInitial();
    expect(document.activeElement).toBe(a); // #b is disabled
  });

  it('focuses an explicit initialFocus when it is connected', () => {
    const { container, c } = surface();
    const s = open(container, { initialFocus: c });
    s.focusInitial();
    expect(document.activeElement).toBe(c);
  });

  it('falls back to the container (focusable for the scope)', () => {
    const container = document.createElement('div');
    container.innerHTML = '<span>no tabbables</span>';
    document.body.appendChild(container);
    const s = open(container);
    s.focusInitial();
    expect(document.activeElement).toBe(container);
    expect(container.getAttribute('tabindex')).toBe('-1');
  });

  it('never counts disabled, hidden or aria-hidden elements', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <button id="hidden" hidden>H</button>
      <button id="ghost" aria-hidden="true">G</button>
      <button id="real" tabindex="-1">R</button>
      <button id="ok">OK</button>
    `;
    document.body.appendChild(container);
    const s = open(container);
    s.focusInitial();
    expect(document.activeElement).toBe(container.querySelector('#ok'));
  });
});

describe('FocusScope — restore (spec rule 2)', () => {
  it('returns focus to the element that was focused when the scope opened', () => {
    const outside = document.createElement('button');
    outside.textContent = 'outside';
    document.body.appendChild(outside);
    outside.focus();

    const { container } = surface();
    const s = open(container);
    s.focusInitial();
    expect(document.activeElement).not.toBe(outside);

    s.restore();
    expect(document.activeElement).toBe(outside);
  });

  it('an explicit returnFocus wins over the remembered element', () => {
    const outside = document.createElement('button');
    const target = document.createElement('button');
    document.body.append(outside, target);
    outside.focus();

    const { container } = surface();
    const s = open(container, { returnFocus: target });
    s.focusInitial();
    s.restore();
    expect(document.activeElement).toBe(target);
  });
});

describe('FocusScope — light trap (spec rule 3)', () => {
  it('Tab wraps forward and Shift+Tab wraps backward, preventing the default', () => {
    const { container, a, c } = surface();
    const s = open(container, { trap: true });
    s.focusInitial();

    // from the last tabbable (C) Tab wraps to the first (A)
    c.focus();
    const forward = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    c.dispatchEvent(forward);
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(a);

    // from the first, Shift+Tab wraps to the last
    a.focus();
    const backward = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true
    });
    a.dispatchEvent(backward);
    expect(backward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(c);
  });

  it('moves to the next tabbable in the middle without wrapping', () => {
    const { container, a, c } = surface();
    // make B tabbable so the order is A → B → C
    c.id = 'c';
    const b = container.querySelector('#b') as HTMLButtonElement;
    b.removeAttribute('disabled');
    const s = open(container, { trap: true });
    s.focusInitial();
    expect(document.activeElement).toBe(a);

    a.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    );
    expect(document.activeElement).toBe(b);
    expect(document.activeElement).not.toBe(c);
  });

  it('does not intercept Tab when trap is off', () => {
    const { container, a } = surface();
    const s = open(container); // trap defaults to false
    s.focusInitial();
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(a);
  });

  it('destroy removes the listener (Tab is no longer intercepted)', () => {
    const { container, a } = surface();
    const s = open(container, { trap: true });
    s.focusInitial();
    s.destroy();
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('FocusScope — live list and isolation (spec rules 4, 7)', () => {
  it('tabbables() sees elements added after the scope opened', () => {
    const { container, a } = surface();
    const s = open(container);
    expect(s.tabbables().map((el) => el.id)).toEqual(['a', 'c']);

    const added = document.createElement('button');
    added.id = 'late';
    container.appendChild(added);
    expect(s.tabbables().map((el) => el.id)).toEqual(['a', 'c', 'late']);
    expect(s.tabbables()[0]).toBe(a);
  });

  it('a nested scope only traps inside its own container', () => {
    const outer = surface();
    const inner = document.createElement('div');
    inner.innerHTML = '<button id="only">Only</button>';
    outer.container.appendChild(inner);

    const outerScope = open(outer.container, { trap: true });
    const innerScope = createFocusScope(inner, { trap: true });
    try {
      const only = inner.querySelector('#only') as HTMLButtonElement;
      only.focus();
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      only.dispatchEvent(event);
      // wraps inside the inner container (single tabbable → stays)
      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(only);
      // the outer scope's list still covers its own subtree
      expect(outerScope.tabbables().map((el) => el.id)).toContain('a');
      expect(innerScope.tabbables().map((el) => el.id)).toEqual(['only']);
    } finally {
      innerScope.destroy();
      outerScope.destroy();
      scope = null; // already destroyed above
    }
  });
});

describe('FocusScope — audit fixes', () => {
  it('removes the fallback tabindex it added when destroyed, and leaves an existing one alone', () => {
    const empty = document.createElement('div');
    document.body.appendChild(empty);
    const own = createFocusScope(empty);
    own.focusInitial();
    expect(empty.getAttribute('tabindex')).toBe('-1');
    own.destroy();
    expect(empty.hasAttribute('tabindex')).toBe(false);
    empty.remove();

    const preset = document.createElement('div');
    preset.setAttribute('tabindex', '0');
    document.body.appendChild(preset);
    const kept = createFocusScope(preset);
    kept.focusInitial();
    kept.destroy();
    expect(preset.getAttribute('tabindex')).toBe('0');
    preset.remove();
  });
});
