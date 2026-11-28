/**
 * Spec tests — ThemeSwitcher page-theme animation (task TS2).
 * Covers the View Transitions path, the temporary cross-fade class and the
 * prefers-reduced-motion / animation={false} opt-outs.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react';
import { ThemeSwitcher } from '../src';

type StartViewTransition = (update: () => void) => { finished?: Promise<unknown> };
type MediaStub = (query: string) => MediaQueryList;

const originalMatchMedia = window.matchMedia;
const originalStartViewTransition = Object.getOwnPropertyDescriptor(document, 'startViewTransition');
const TRANSITION_CLASS = 'fkc-theme-transition';
const REVEAL_X = '--fkc-theme-reveal-x';

const stubMotion = (reduce: boolean) => {
  const stub: MediaStub = (query) =>
    ({
      matches: query.includes('prefers-reduced-motion') ? reduce : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    }) as MediaQueryList;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: stub
  });
};

const stubViewTransition = (implementation?: StartViewTransition) => {
  const startViewTransition =
    implementation ??
    ((update: () => void) => {
      update();
      return { finished: Promise.resolve() };
    });
  const fn = vi.fn(startViewTransition);
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    writable: true,
    value: fn
  });
  return fn;
};

const removeViewTransition = () => {
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    writable: true,
    value: undefined
  });
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.documentElement.classList.remove(TRANSITION_CLASS);
  document.documentElement.removeAttribute('data-mode');
  document.documentElement.style.removeProperty(REVEAL_X);
  document.documentElement.style.removeProperty('--fkc-theme-reveal-y');
  if (originalStartViewTransition) {
    Object.defineProperty(document, 'startViewTransition', originalStartViewTransition);
  } else {
    Reflect.deleteProperty(document, 'startViewTransition');
  }
  if (originalMatchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia
    });
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
});

describe('ThemeSwitcher — page theme animation (task TS2)', () => {
  it('uses startViewTransition with a reveal origin when the API is available', () => {
    stubMotion(false);
    const start = stubViewTransition();

    render(<ThemeSwitcher defaultValue="light" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0]![0]).toBeTypeOf('function');
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.documentElement.style.getPropertyValue(REVEAL_X)).not.toBe('');
    expect(document.documentElement.classList.contains(TRANSITION_CLASS)).toBe(false);
  });

  it('adds and removes a temporary colour cross-fade class when the API is missing', () => {
    stubMotion(false);
    removeViewTransition();
    vi.useFakeTimers();

    render(<ThemeSwitcher defaultValue="light" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    expect(document.documentElement.classList.contains(TRANSITION_CLASS)).toBe(true);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(document.documentElement.classList.contains(TRANSITION_CLASS)).toBe(false);
  });

  it('skips both mechanisms under prefers-reduced-motion', () => {
    stubMotion(true);
    const start = stubViewTransition();

    render(<ThemeSwitcher defaultValue="light" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(start).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains(TRANSITION_CLASS)).toBe(false);
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });

  it('skips both mechanisms when animation={false}', () => {
    stubMotion(false);
    const start = stubViewTransition();

    render(<ThemeSwitcher defaultValue="light" animation={false} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    expect(start).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains(TRANSITION_CLASS)).toBe(false);
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });
});

describe('ThemeSwitcher — selection icons (task TS2)', () => {
  it('gives each segmented icon a mode class so the selected one can animate in', () => {
    const { container } = render(<ThemeSwitcher defaultValue="light" />);
    const icons = Array.from(
      container.querySelectorAll('.fkc-theme-switcher__option .fkc-icon')
    );
    expect(icons.map((icon) => icon.classList.contains('fkc-theme-switcher__icon--sun'))).toEqual([
      true,
      false,
      false
    ]);
    expect(icons.map((icon) => icon.classList.contains('fkc-theme-switcher__icon--moon'))).toEqual([
      false,
      true,
      false
    ]);
    expect(icons.map((icon) => icon.classList.contains('fkc-theme-switcher__icon--monitor'))).toEqual(
      [false, false, true]
    );
  });

  it('shows the mode icon in the menu and a check mark on the active option', () => {
    stubMotion(false);
    render(<ThemeSwitcher variant="menu" defaultValue="dark" />);
    fireEvent.click(screen.getByRole('button', { name: 'Color mode' }));

    const active = screen.getByRole('menuitemradio', { name: 'Dark' });
    const inactive = screen.getByRole('menuitemradio', { name: 'Light' });
    expect(active.textContent).toBe('Dark');
    expect(active.querySelectorAll('.fkc-icon').length).toBe(2);
    expect(active.querySelector('.fkc-theme-switcher__check')).toBeTruthy();
    expect(inactive.querySelectorAll('.fkc-icon').length).toBe(1);
    expect(inactive.querySelector('.fkc-theme-switcher__check')).toBeNull();
  });
});
