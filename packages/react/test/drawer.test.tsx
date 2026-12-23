/**
 * Spec tests — Drawer (spec/components/Drawer.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRef } from 'react';
import { act, render, cleanup, fireEvent, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Drawer, ForgeKCProvider } from '../src';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

const drawerOf = (container: HTMLElement) => container.querySelector('dialog') as HTMLDialogElement;

describe('Drawer (spec sections 2-4)', () => {
  it('renders with side/size attributes, labelled title and close button', () => {
    const { container } = render(<Drawer open title="Filters">body text</Drawer>);
    const drawer = drawerOf(container);
    expect(drawer.className).toContain('fkc-drawer');
    expect(drawer.getAttribute('role')).toBe('dialog');
    expect(drawer.getAttribute('data-fkc-side')).toBe('start');
    expect(drawer.getAttribute('data-fkc-size')).toBe('md');
    const title = container.querySelector('.fkc-drawer__title')!;
    expect(drawer.getAttribute('aria-labelledby')).toBe(title.id);
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
    expect(container.querySelector('.fkc-drawer__body')!.textContent).toBe('body text');
    expect(container.querySelector('.fkc-drawer__separator')).toBeNull(); // resizable off
  });

  it('modal: aria-modal and Escape close through the layer stack', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} title="T" modal>
        x
      </Drawer>
    );
    const drawer = drawerOf(container);
    expect(drawer.getAttribute('aria-modal')).toBe('true');
    fireEvent.keyDown(drawer, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('non-modal: no aria-modal and Escape does not close', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} title="T" modal={false}>
        x
      </Drawer>
    );
    const drawer = drawerOf(container);
    expect(drawer.hasAttribute('aria-modal')).toBe(false);
    expect(drawer.hasAttribute('open')).toBe(true);
    fireEvent.keyDown(drawer, { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('forwards the real dialog node and only locks scroll when modal', () => {
    const ref = createRef<HTMLDialogElement>();
    const root = document.documentElement;
    root.style.removeProperty('--fkc-drawer-scrollbar-gap');

    const { unmount } = render(
      <Drawer open title="T" modal={false} ref={ref}>
        x
      </Drawer>
    );
    expect(ref.current).toBeInstanceOf(HTMLDialogElement);
    expect(ref.current?.className).toContain('fkc-drawer');
    expect(root.style.getPropertyValue('--fkc-drawer-scrollbar-gap')).toBe('');
    unmount();

    render(
      <Drawer open title="T" modal ref={createRef<HTMLDialogElement>()}>
        x
      </Drawer>
    );
    expect(root.style.getPropertyValue('--fkc-drawer-scrollbar-gap')).not.toBe('');
  });

  it('close button carries dialog.close and requests close', () => {
    const onOpenChange = vi.fn();
    const { container } = render(<Drawer open onOpenChange={onOpenChange} title="T">x</Drawer>);
    fireEvent.click(container.querySelector('.fkc-drawer__close')!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('resizable: APG separator resizes with the keyboard, clamped, Home/End', () => {
    const { container } = render(<Drawer open title="T" resizable size="md" />);
    const separator = container.querySelector('.fkc-drawer__separator')!;
    const drawer = drawerOf(container);
    expect(separator.getAttribute('role')).toBe('separator');
    expect(separator.getAttribute('aria-orientation')).toBe('vertical');
    expect(separator.getAttribute('tabindex')).toBe('0');
    expect(separator.getAttribute('aria-valuenow')).toBe('480');

    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator.getAttribute('aria-valuenow')).toBe('496');
    expect((drawer as HTMLElement).style.inlineSize).toBe('496px');

    fireEvent.keyDown(separator, { key: 'Home' }); // min
    expect(separator.getAttribute('aria-valuenow')).toBe('160');
    fireEvent.keyDown(separator, { key: 'End' }); // max
    expect(separator.getAttribute('aria-valuenow')).toBe('800');
    for (let i = 0; i < 40; i++) fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(separator.getAttribute('aria-valuenow')).toBe('160'); // clamped
  });

  it('resizable: the md default starts at 480px, matching the CSS token', () => {
    const { container } = render(<Drawer open title="T" resizable size="md">x</Drawer>);
    const drawer = drawerOf(container) as HTMLElement;
    const separator = container.querySelector('.fkc-drawer__separator')!;
    expect(drawer.style.inlineSize).toBe('480px');
    expect(separator.getAttribute('aria-valuenow')).toBe('480');
  });

  it('resizable: pulling the separator left on a right-side (end) drawer grows it by 40', () => {
    const { container } = render(
      <Drawer open title="T" side="end" size="md" resizable persist="t">x</Drawer>
    );
    const drawer = drawerOf(container) as HTMLElement;
    const separator = container.querySelector('.fkc-drawer__separator')! as HTMLElement;
    // jsdom does not implement pointer capture.
    const setPointerCapture = vi.fn();
    const releasePointerCapture = vi.fn();
    separator.setPointerCapture = setPointerCapture;
    separator.releasePointerCapture = releasePointerCapture;
    separator.hasPointerCapture = vi.fn(() => true);

    fireEvent.pointerDown(separator, { pointerId: 1, clientX: 100, clientY: 100 });
    expect(setPointerCapture).toHaveBeenCalledWith(1);
    // The end separator is on the LEFT edge: pull it away from the drawer.
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 60, clientY: 100 });
    fireEvent.pointerUp(separator, { pointerId: 1, clientX: 60, clientY: 100 });

    expect(releasePointerCapture).toHaveBeenCalledWith(1);
    expect(separator.getAttribute('aria-valuenow')).toBe('520');
    expect(drawer.style.inlineSize).toBe('520px');
    expect(JSON.parse(localStorage.getItem('fkc-drawer-size')!)).toEqual({ t: 520 });
  });

  it('top/bottom drawers resize on the vertical axis with a horizontal separator', () => {
    const { container } = render(<Drawer open title="T" side="bottom" resizable />);
    const separator = container.querySelector('.fkc-drawer__separator')!;
    expect(separator.getAttribute('aria-orientation')).toBe('horizontal');
    // The bottom separator is on the TOP edge: ArrowUp pulls it away and grows.
    fireEvent.keyDown(separator, { key: 'ArrowUp' });
    expect(separator.getAttribute('aria-valuenow')).toBe('496');
  });

  it('persist stores the resized size and restores it; corrupt data is ignored', () => {
    const first = render(<Drawer open title="Filters" resizable persist="filters" />);
    const separator = first.container.querySelector('.fkc-drawer__separator')!;
    fireEvent.keyDown(separator, { key: 'End' });
    expect(JSON.parse(localStorage.getItem('fkc-drawer-size')!)).toEqual({ filters: 800 });
    cleanup();

    const second = render(<Drawer open title="Filters" resizable persist="filters" />);
    expect(
      second.container.querySelector('.fkc-drawer__separator')!.getAttribute('aria-valuenow')
    ).toBe('800');
    cleanup();

    localStorage.setItem('fkc-drawer-size', '{corrupt');
    const third = render(<Drawer open title="Filters" resizable persist="filters" />);
    expect(
      third.container.querySelector('.fkc-drawer__separator')!.getAttribute('aria-valuenow')
    ).toBe('480'); // default, no throw
  });

  it('swipeToClose closes past the 40px threshold (side start and bottom)', () => {
    const onStart = vi.fn();
    const { container, unmount } = render(
      <Drawer open onOpenChange={onStart} title="T" side="start" swipeToClose>
        x
      </Drawer>
    );
    const drawer = drawerOf(container);
    fireEvent.pointerDown(drawer, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(drawer, { clientX: 85, clientY: 100 }); // 15px: approaching
    expect(drawer.getAttribute('data-fkc-state')).toBe('dragging');
    expect(onStart).not.toHaveBeenCalled();
    fireEvent.pointerMove(drawer, { clientX: 40, clientY: 100 }); // 60px: past it
    expect(onStart).toHaveBeenCalledWith(false);
    unmount();

    const onBottom = vi.fn();
    const { container: c2 } = render(
      <Drawer open onOpenChange={onBottom} title="T" side="bottom" swipeToClose>
        x
      </Drawer>
    );
    const drawer2 = drawerOf(c2);
    fireEvent.pointerDown(drawer2, { clientX: 100, clientY: 50 });
    fireEvent.pointerMove(drawer2, { clientX: 100, clientY: 110 }); // 60px down
    expect(onBottom).toHaveBeenCalledWith(false);
  });
});

describe('Drawer — audit fixes', () => {
  it('resizes the block axis for top and bottom drawers and the inline axis for the sides', () => {
    const top = render(<Drawer open onOpenChange={() => {}} title="T" side="top" resizable>x</Drawer>);
    const topDialog = drawerOf(top.container);
    expect(topDialog.style.blockSize).not.toBe('');
    expect(topDialog.style.inlineSize).toBe('');
    top.unmount();
    const start = render(<Drawer open onOpenChange={() => {}} title="T" side="start" resizable>x</Drawer>);
    expect(drawerOf(start.container).style.inlineSize).not.toBe('');
  });

  it('dragging part way and back drops the dragging state', () => {
    const { container } = render(
      <Drawer open onOpenChange={() => {}} title="T" side="start" swipeToClose>x</Drawer>
    );
    const drawer = drawerOf(container);
    fireEvent.pointerDown(drawer, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(drawer, { clientX: 85, clientY: 100 });
    expect(drawer.getAttribute('data-fkc-state')).toBe('dragging');
    fireEvent.pointerMove(drawer, { clientX: 100, clientY: 100 });
    expect(drawer.getAttribute('data-fkc-state')).toBeNull();
  });

  it('a press inside a field does not start a swipe', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} title="T" side="start" swipeToClose>
        <input aria-label="Name" />
      </Drawer>
    );
    const input = screen.getByLabelText('Name');
    fireEvent.pointerDown(input, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(drawerOf(container), { clientX: 40, clientY: 100 });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('renders the default size first and applies the saved size after mount (no hydration mismatch)', () => {
    localStorage.setItem('fkc-drawer-size', JSON.stringify({ saved: 480 }));
    const { container } = render(
      <Drawer open onOpenChange={() => {}} title="Saved" resizable persist="saved">x</Drawer>
    );
    expect(drawerOf(container).style.inlineSize).toBe('480px');
  });

  it('re-seeds the size when the size prop changes', () => {
    const { container, rerender } = render(
      <Drawer open onOpenChange={() => {}} title="T" size="sm" resizable>x</Drawer>
    );
    const before = drawerOf(container).style.inlineSize;
    rerender(<Drawer open onOpenChange={() => {}} title="T" size="lg" resizable>x</Drawer>);
    expect(drawerOf(container).style.inlineSize).not.toBe(before);
  });

  it('styles: tokens, containment, reduced motion, forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'dialog.css'), 'utf8');
    expect(css).not.toMatch(/6px|1px/);
    expect(css).not.toContain('100vw');
    expect(css).toContain('overscroll-behavior: contain');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain(':dir(rtl)');
  });
});

describe('Drawer — resize direction (T1223b)', () => {
  const dragSeparator = (
    container: HTMLElement,
    from: { x: number; y: number },
    to: { x: number; y: number }
  ) => {
    const separator = container.querySelector('.fkc-drawer__separator')! as HTMLElement;
    // jsdom does not implement pointer capture.
    separator.setPointerCapture = vi.fn();
    separator.releasePointerCapture = vi.fn();
    separator.hasPointerCapture = vi.fn(() => true);
    fireEvent.pointerDown(separator, { pointerId: 1, clientX: from.x, clientY: from.y });
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: to.x, clientY: to.y });
    fireEvent.pointerUp(separator, { pointerId: 1, clientX: to.x, clientY: to.y });
    return separator;
  };

  const expectGrow = (
    side: 'start' | 'end' | 'top' | 'bottom',
    axis: 'inlineSize' | 'blockSize',
    from: { x: number; y: number },
    to: { x: number; y: number }
  ) => {
    const { container } = render(
      <Drawer open title="T" side={side} size="md" resizable>x</Drawer>
    );
    const drawer = drawerOf(container) as HTMLElement;
    const separator = dragSeparator(container, from, to);
    expect(separator.getAttribute('aria-valuenow')).toBe('520');
    expect(drawer.style[axis]).toBe('520px');
  };

  it('LTR start: pulling the right separator right grows', () => {
    expectGrow('start', 'inlineSize', { x: 100, y: 100 }, { x: 140, y: 100 });
  });

  it('LTR end: pulling the left separator left grows', () => {
    expectGrow('end', 'inlineSize', { x: 100, y: 100 }, { x: 60, y: 100 });
  });

  it('LTR top: pulling the bottom separator down grows', () => {
    expectGrow('top', 'blockSize', { x: 100, y: 100 }, { x: 100, y: 140 });
  });

  it('LTR bottom: pulling the top separator up grows', () => {
    expectGrow('bottom', 'blockSize', { x: 100, y: 100 }, { x: 100, y: 60 });
  });

  it('RTL start: the horizontal sign flips for both keys and drags', () => {
    document.documentElement.dir = 'rtl';
    try {
      const { container } = render(
        <Drawer open title="T" side="start" size="md" resizable>x</Drawer>
      );
      const drawer = drawerOf(container) as HTMLElement;
      const separator = container.querySelector('.fkc-drawer__separator')!;

      fireEvent.keyDown(separator, { key: 'ArrowLeft' }); // screen -x, growSign -1 -> grows
      expect(separator.getAttribute('aria-valuenow')).toBe('496');

      dragSeparator(container, { x: 100, y: 100 }, { x: 60, y: 100 });
      expect(separator.getAttribute('aria-valuenow')).toBe('536');
      expect(drawer.style.inlineSize).toBe('536px');
    } finally {
      document.documentElement.dir = 'ltr';
    }
  });
});

describe('Drawer — animation, look and docs', () => {
  const drawerCss = () =>
    readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'drawer.css'), 'utf8');

  it('keeps the panel open through closing and unmounts only after the exit transition', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<Drawer open title="T">x</Drawer>);
    const openPanel = drawerOf(container);
    expect(openPanel.getAttribute('data-state')).toBe('open');
    expect(openPanel.hasAttribute('data-fkc-state')).toBe(false);
    expect(openPanel.hasAttribute('open')).toBe(true);

    rerender(<Drawer open={false} title="T">x</Drawer>);
    const closingPanel = drawerOf(container);
    expect(closingPanel.getAttribute('data-state')).toBe('closing');
    expect(closingPanel.hasAttribute('open')).toBe(true); // exit must play before close()

    act(() => {
      fireEvent.transitionEnd(closingPanel, { propertyName: 'translate' });
    });
    const closedPanel = drawerOf(container);
    expect(closedPanel.getAttribute('data-state')).toBe('closed');
    expect(closedPanel.hasAttribute('open')).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    const idle = drawerOf(container);
    expect(idle.getAttribute('data-state')).toBe('closed');
    expect(idle.hasAttribute('hidden')).toBe(true);
    expect(container.querySelector('.fkc-drawer__body')).toBeNull();
  });

  it('falls back to a timeout when no transitionend arrives, and a child transition does not count', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<Drawer open title="T">x</Drawer>);
    rerender(<Drawer open={false} title="T">x</Drawer>);
    const panel = drawerOf(container);
    fireEvent.transitionEnd(panel.querySelector('button')!, { propertyName: 'opacity' });
    expect(panel.getAttribute('data-state')).toBe('closing');

    act(() => {
      vi.advanceTimersByTime(240);
    });
    expect(drawerOf(container)?.getAttribute('data-state')).toBe('closed');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(drawerOf(container).hasAttribute('hidden')).toBe(true);
    expect(container.querySelector('.fkc-drawer__body')).toBeNull();
  });

  it('reopening during the exit cancels it', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<Drawer open title="T">x</Drawer>);
    rerender(<Drawer open={false} title="T">x</Drawer>);
    expect(drawerOf(container).getAttribute('data-state')).toBe('closing');
    rerender(<Drawer open title="T">x</Drawer>);
    expect(drawerOf(container).getAttribute('data-state')).toBe('open');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(drawerOf(container).getAttribute('data-state')).toBe('open');
  });

  it('honours reduced motion: fade only, no slide', () => {
    const original = window.matchMedia;
    const query = '(prefers-reduced-motion: reduce)';
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((media: string) => ({
        matches: media === query,
        media,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    });
    try {
      vi.useFakeTimers();
      const { container, rerender } = render(<Drawer open title="T">x</Drawer>);
      rerender(<Drawer open={false} title="T">x</Drawer>);
      const panel = drawerOf(container);
      act(() => {
        fireEvent.transitionEnd(panel, { propertyName: 'opacity' });
      });
      expect(drawerOf(container)?.getAttribute('data-state')).toBe('closed');
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: original
      });
    }

    const css = drawerCss();
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('opacity var(--fkc-duration-fast)');
    expect(reduced).toContain('translate: none');
    expect(reduced).not.toContain('translate: 100%');
  });

  it('exposes all sizes and sides as data attributes', () => {
    const { container, rerender } = render(<Drawer open title="T" size="sm" side="start">x</Drawer>);
    expect(drawerOf(container).getAttribute('data-fkc-size')).toBe('sm');
    expect(drawerOf(container).getAttribute('data-fkc-side')).toBe('start');
    for (const size of ['md', 'lg', 'full'] as const) {
      rerender(<Drawer open title="T" size={size} side="end">x</Drawer>);
      expect(drawerOf(container).getAttribute('data-fkc-size')).toBe(size);
    }
    for (const side of ['top', 'bottom', 'start', 'end'] as const) {
      rerender(<Drawer open title="T" size="md" side={side}>x</Drawer>);
      expect(drawerOf(container).getAttribute('data-fkc-side')).toBe(side);
    }
  });

  it('labels the description and renders sticky footer actions', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer
        open
        onOpenChange={onOpenChange}
        title="Edit project"
        description="Update the details."
        footerActions={[{ label: 'Cancel' }, { label: 'Save', variant: 'primary' }]}
      >
        x
      </Drawer>
    );
    const panel = drawerOf(container);
    const description = container.querySelector('.fkc-drawer__description')!;
    expect(description.textContent).toBe('Update the details.');
    expect(panel.getAttribute('aria-describedby')).toBe(description.id);
    expect(container.querySelector('.fkc-drawer__footer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('styles: the docked geometry does not depend on [open], so the exit slide keeps the panel at its edge', () => {
    const sheets = [
      drawerCss(),
      readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'dialog.css'), 'utf8')
    ];
    for (const css of sheets) {
      for (const side of ['start', 'end', 'top', 'bottom']) {
        expect(css).not.toContain(`.fkc-drawer[data-fkc-side="${side}"][open] {`);
        expect(css).toContain(`.fkc-drawer[data-fkc-side="${side}"] {`);
      }
      // The UA gives a modal dialog inset: 0 on every side; the far side must be released.
      expect(css).toContain('inset-inline-start: auto;');
      expect(css).toContain('inset-block-start: auto;');
    }
    // Closed panels take no focus; display switches to none only after the exit transition.
    expect(drawerCss()).toMatch(/\.fkc-drawer:not\(\[open\]\) \{\s+display: none;/);
  });

  it('styles: decelerating slide in without overshoot, faster ease-in out, fade-only backdrop, stable gutter, rounded inner corner', () => {
    const css = drawerCss();
    expect(css).toContain('@starting-style');
    expect(css).toContain('280ms');
    expect(css).toContain('translate var(--_enter-duration) var(--fkc-ease-out)');
    expect(css).not.toContain('--fkc-ease-spring');
    expect(css).not.toContain('1.56');
    expect(css).toContain('180ms');
    expect(css).toContain('--fkc-ease-in');
    expect(css).toContain('.fkc-drawer[data-state="closing"]');
    expect(css).toContain('opacity: 0');
    expect(css).toContain('scrollbar-gutter: stable');
    expect(css).toContain('box-shadow: var(--fkc-shadow-xl)');
    expect(css).toContain('border-start-end-radius');
    expect(css).toContain('.fkc-drawer__description');
    expect(css).toContain('.fkc-drawer__footer');
    expect(css).not.toContain('100vw');
  });

  it('the scroll lock reserves the scrollbar width and restores it after close', () => {
    vi.useFakeTimers();
    const root = document.documentElement;
    const before = root.style.getPropertyValue('--fkc-drawer-scrollbar-gap');
    const { container, rerender } = render(<Drawer open title="T">x</Drawer>);
    expect(root.style.getPropertyValue('--fkc-drawer-scrollbar-gap')).toMatch(/px$/);
    rerender(<Drawer open={false} title="T">x</Drawer>);
    expect(root.style.getPropertyValue('--fkc-drawer-scrollbar-gap')).toMatch(/px$/); // still locked while closing
    act(() => {
      fireEvent.transitionEnd(drawerOf(container), { propertyName: 'translate' });
      vi.advanceTimersByTime(1);
    });
    expect(root.style.getPropertyValue('--fkc-drawer-scrollbar-gap')).toBe(before);
  });
});

describe('Drawer — shared CloseButton', () => {
  it('renders the internal close control at md and closes by click and keyboard', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Drawer open onOpenChange={onOpenChange} title="T">
        x
      </Drawer>
    );
    const close = container.querySelector('.fkc-close-button') as HTMLButtonElement;
    expect(close).toBeTruthy();
    expect(close.className).toContain('fkc-drawer__close');
    expect(close.getAttribute('data-fkc-size')).toBe('md');
    expect(close.getAttribute('aria-label')).toBe('Close');

    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    fireEvent.keyDown(drawerOf(container), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Drawer — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Drawer: { side: 'end' } } } }}>
        <Drawer open title="Filters">body text</Drawer>
      </ForgeKCProvider>
    );
    expect(drawerOf(container).getAttribute('data-fkc-side')).toBe('end');
  });

  it('classNames.title lands on the title, style lands on the root, colour feeds its token', () => {
    const { container } = render(
      <Drawer
        open
        title="Filters"
        classNames={{ title: 'my-title' }}
        style={{ marginTop: 4 }}
        color="--brand-fg"
        background="#fff"
      >
        body text
      </Drawer>
    );
    const drawer = drawerOf(container);
    expect(container.querySelector('.my-title')).toBeTruthy();
    expect(drawer.style.marginTop).toBe('4px');
    expect(drawer.style.getPropertyValue('--fkc-drawer-fg')).toBe('var(--brand-fg)');
    expect(drawer.style.getPropertyValue('--fkc-drawer-bg')).toBe('#fff');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <Drawer open title="Filters" unstyled className="app-drawer">body text</Drawer>
    );
    const drawer = drawerOf(container);
    expect(drawer.className.split(' ')).not.toContain('fkc-drawer');
    expect(drawer.className).toContain('app-drawer');
    expect(drawer.getAttribute('data-fkc-side')).toBe('start');
    expect(drawer.getAttribute('role')).toBe('dialog');
  });
});
