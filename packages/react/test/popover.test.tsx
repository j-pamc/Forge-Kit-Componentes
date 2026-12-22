/**
 * Spec tests — Popover (spec/components/Popover.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { ForgeKCProvider, Popover } from '../src';

afterEach(cleanup);

const escape = () => fireEvent.keyDown(window, { key: 'Escape' });

describe('Popover — opening and aria', () => {
  it('trigger cloned with aria-haspopup/aria-expanded; opens on click', () => {
    render(
      <Popover title="Details" trigger={<button>Open</button>}>
        <p>Popover content</p>
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('fkc-popover');
    expect(dialog.textContent).toContain('Popover content');
  });

  it('portal in document.body (outside the trigger tree)', () => {
    render(
      <Popover title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const popover = document.body.querySelector('.fkc-popover')!;
    expect(popover).toBeTruthy();
    expect(popover.getAttribute('aria-labelledby')).toBeTruthy();
    expect(popover.querySelector('.fkc-popover__title')!.textContent).toBe('T');
  });

  it("Positioner's fixed position applied", () => {
    render(
      <Popover title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const popover = document.body.querySelector('.fkc-popover') as HTMLElement;
    expect(popover.style.position).toBe('fixed');
    expect(popover.style.left).toBeTruthy();
    expect(popover.style.top).toBeTruthy();
  });

  it('positions a popover that is open on mount', () => {
    render(
      <Popover title="T" defaultOpen trigger={<button>A</button>}>
        X
      </Popover>
    );
    const popover = document.body.querySelector('.fkc-popover') as HTMLElement;
    expect(popover).toBeTruthy();
    expect(popover.style.position).toBe('fixed');
    expect(popover.style.left).toBeTruthy();
    expect(popover.style.top).toBeTruthy();
  });
});

describe('Popover — Escape, outside and focus (spec section 4)', () => {
  it('Escape closes (LayerStack) and returns focus to the trigger', () => {
    render(
      <Popover title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' }) as HTMLButtonElement;
    trigger.focus();
    fireEvent.click(trigger);
    expect(document.body.querySelector('.fkc-popover')).toBeTruthy();

    escape();
    expect(document.body.querySelector('.fkc-popover')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  it('outside click closes', () => {
    render(
      <div>
        <Popover title="T" trigger={<button>A</button>}>
          X
        </Popover>
        <button>Outside</button>
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(document.body.querySelector('.fkc-popover')).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(document.body.querySelector('.fkc-popover')).toBeNull();
  });

  it('modal: outside click does NOT close', () => {
    render(
      <div>
        <Popover title="T" modal trigger={<button>A</button>}>
          X
        </Popover>
        <button>Outside</button>
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(
      document.body.querySelector('.fkc-popover')!.hasAttribute('data-fkc-modal')
    ).toBe(true);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside' }));
    expect(document.body.querySelector('.fkc-popover')).toBeTruthy();
    escape(); // clears
  });

  it('modal: Tab is trapped inside the panel (P3 light trap); non-modal stays free', () => {
    const { unmount } = render(
      <Popover title="T" modal trigger={<button>A</button>}>
        <button>Inside</button>
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const active = document.activeElement as HTMLElement;
    expect(active.textContent).toBe('Inside'); // first tabbable of the panel

    const trapped = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    active.dispatchEvent(trapped);
    expect(trapped.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(active); // single stop → wraps to itself
    escape(); // clears

    unmount();
    render(
      <Popover title="T" trigger={<button>A</button>}>
        <button>Inside</button>
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const free = document.activeElement as HTMLElement;
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    free.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false); // no trap outside modal mode
    escape();
  });

  it('click on the trigger closes (toggle)', () => {
    render(
      <Popover title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    fireEvent.click(trigger);
    fireEvent.click(trigger);
    expect(document.body.querySelector('.fkc-popover')).toBeNull();
  });
});

describe('Popover — onOpenChange cycle and control', () => {
  it('onOpenChange fires on all transitions', () => {
    const onOpenChange = vi.fn();
    render(
      <Popover title="T" onOpenChange={onOpenChange} trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    escape();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('controlled: the state follows the prop, not the click', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Popover title="T" open={false} onOpenChange={onOpenChange} trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(document.body.querySelector('.fkc-popover')).toBeNull(); // controlled: does not open by itself

    rerender(
      <Popover title="T" open onOpenChange={onOpenChange} trigger={<button>A</button>}>
        X
      </Popover>
    );
    expect(document.body.querySelector('.fkc-popover')).toBeTruthy();
  });
});

describe('Popover — presence and placement (T902)', () => {
  it('the floating surface carries the resolved side after the flip', () => {
    render(
      <Popover title="T" placement="top" trigger={<button>A</button>}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const popover = document.querySelector('.fkc-popover') as HTMLElement;
    // jsdom puts the anchor at the top, so a top placement flips to bottom.
    expect(popover.getAttribute('data-fkc-placement')).toBe('bottom');
  });

  it('keeps the panel mounted with data-fkc-state="closing" until the exit animation ends', () => {
    vi.useFakeTimers();
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: () => []
    });
    try {
      render(
        <Popover title="T" trigger={<button>A</button>}>
          X
        </Popover>
      );
      const trigger = screen.getByRole('button', { name: 'A' });
      fireEvent.click(trigger);
      expect(document.querySelector('.fkc-popover')).toBeTruthy();

      fireEvent.click(trigger); // close: presence holds the surface for the exit
      const closing = document.querySelector('.fkc-popover') as HTMLElement;
      expect(closing).toBeTruthy();
      expect(closing.getAttribute('data-fkc-state')).toBe('closing');

      act(() => vi.advanceTimersByTime(139));
      expect(document.querySelector('.fkc-popover')).toBeTruthy();
      act(() => vi.advanceTimersByTime(1));
      expect(document.querySelector('.fkc-popover')).toBeNull();
    } finally {
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
      vi.useRealTimers();
    }
  });

  it('animationend ends the exit before the timeout', () => {
    vi.useFakeTimers();
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: () => []
    });
    try {
      render(
        <Popover title="T" trigger={<button>A</button>}>
          X
        </Popover>
      );
      const trigger = screen.getByRole('button', { name: 'A' });
      fireEvent.click(trigger);
      fireEvent.click(trigger);
      const closing = document.querySelector('.fkc-popover') as HTMLElement;
      expect(closing.getAttribute('data-fkc-state')).toBe('closing');
      fireEvent.animationEnd(closing);
      expect(document.querySelector('.fkc-popover')).toBeNull();
    } finally {
      delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
      vi.useRealTimers();
    }
  });
});

describe('Popover — customization contract', () => {
  const open = (name = 'A') => {
    fireEvent.click(screen.getByRole('button', { name }));
    return document.querySelector('.fkc-popover') as HTMLElement;
  };

  it('applies props from components.defaults.Popover and lets an explicit prop win', () => {
    const config = { components: { defaults: { Popover: { title: 'From config' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Popover trigger={<button>A</button>}>X</Popover>
      </ForgeKCProvider>
    );
    open();
    expect(document.querySelector('.fkc-popover__title')!.textContent).toBe('From config');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Popover title="Mine" trigger={<button>A</button>}>
          X
        </Popover>
      </ForgeKCProvider>
    );
    open();
    expect(document.querySelector('.fkc-popover__title')!.textContent).toBe('Mine');
  });

  it('puts classNames.<part> on the part and classNames.root on the root', () => {
    render(
      <Popover
        title="T"
        classNames={{ root: 'named-root', title: 'title-class', arrow: 'arrow-class' }}
        trigger={<button>A</button>}
      >
        X
      </Popover>
    );
    const panel = open();
    expect(panel.className).toBe('fkc-popover named-root');
    expect(document.querySelector('.fkc-popover__title')!.className).toBe(
      'fkc-popover__title title-class'
    );
    expect(document.querySelector('.fkc-popover__arrow')!.className).toBe(
      'fkc-popover__arrow arrow-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Popover unstyled className="app-popover" title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    const panel = screen.getByRole('dialog') as HTMLElement;
    expect(panel.className).toBe('app-popover');
    expect(panel.hasAttribute('data-fkc-placement')).toBe(true);
    expect(document.querySelector('.fkc-popover__title')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Popover
        title="T"
        style={{ marginTop: 4 }}
        styles={{ title: { color: 'red' } }}
        trigger={<button>A</button>}
      >
        X
      </Popover>
    );
    const panel = open();
    expect(panel.style.marginTop).toBe('4px');
    expect((document.querySelector('.fkc-popover__title') as HTMLElement).style.color).toBe('red');
  });
});

describe('Popover — accessibility (T1225)', () => {
  it('the panel id is generated with useId and referenced by the trigger aria-controls', () => {
    render(
      <Popover title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    const panelId = trigger.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    const panel = document.querySelector('.fkc-popover')!;
    expect(panel.id).toBe(panelId);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('respects a consumer id for the panel and aria-controls', () => {
    render(
      <Popover id="details-panel" title="T" trigger={<button>A</button>}>
        X
      </Popover>
    );
    const trigger = screen.getByRole('button', { name: 'A' });
    expect(trigger.getAttribute('aria-controls')).toBe('details-panel');
    fireEvent.click(trigger);
    expect(document.querySelector('.fkc-popover')!.id).toBe('details-panel');
  });

  it('writes the full placement resolved after the flip', () => {
    render(
      <Popover title="T" placement="top-start" trigger={<button>A</button>}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    // jsdom puts the anchor at the top edge, so top-start flips to bottom-start.
    expect(document.querySelector('.fkc-popover')!.getAttribute('data-fkc-placement')).toBe(
      'bottom-start'
    );
  });

  it('an outside click on another focusable control keeps focus where the user clicked', () => {
    render(
      <div>
        <Popover title="T" trigger={<button>A</button>}>
          X
        </Popover>
        <button>Outside</button>
      </div>
    );
    const trigger = screen.getByRole('button', { name: 'A' }) as HTMLButtonElement;
    const outside = screen.getByRole('button', { name: 'Outside' }) as HTMLButtonElement;
    fireEvent.click(trigger);
    expect(document.body.querySelector('.fkc-popover')).toBeTruthy();

    outside.focus();
    fireEvent.pointerDown(outside);
    expect(document.body.querySelector('.fkc-popover')).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it('Escape still returns focus to the trigger, even when another control has focus', () => {
    render(
      <div>
        <Popover title="T" trigger={<button>A</button>}>
          X
        </Popover>
        <button>Outside</button>
      </div>
    );
    const trigger = screen.getByRole('button', { name: 'A' }) as HTMLButtonElement;
    fireEvent.click(trigger);
    screen.getByRole('button', { name: 'Outside' }).focus();
    escape();
    expect(document.body.querySelector('.fkc-popover')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('Popover — audit fixes', () => {
  it('arrow={false} renders no arrow and a modal panel declares aria-modal', () => {
    render(
      <Popover title="T" trigger={<button>A</button>} arrow={false} modal>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(document.querySelector('.fkc-popover__arrow')).toBeNull();
    expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true');
  });

  it('Escape reports the close through the latest onOpenChange', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <Popover title="T" trigger={<button>A</button>} onOpenChange={first}>
        X
      </Popover>
    );
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    rerender(
      <Popover title="T" trigger={<button>A</button>} onOpenChange={second}>
        X
      </Popover>
    );
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(second).toHaveBeenLastCalledWith(false);
    expect(first).not.toHaveBeenCalledWith(false);
  });
});

describe('Popover — panel ref', () => {
  it('forwards the panel element through ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Popover title="T" defaultOpen trigger={<button>A</button>} ref={ref}>
        X
      </Popover>
    );
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
    expect(ref.current?.getAttribute('role')).toBe('dialog');
  });
});
