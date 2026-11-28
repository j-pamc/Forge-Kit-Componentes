/**
 * Spec tests — Tooltip (spec/components/Tooltip.md)
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Button, ForgeKCProvider, Tooltip } from '../src';
import { TOOLTIP_LAYER_ID } from '../src/shared/tooltip-layer';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

/** Advances the clock inside act: the Portal mounts in an effect (React 19). */
const tick = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

// pointerover/pointerout bubble, so they reach both React's enter/leave synthesis (standalone
// Tooltip) and the document listener of the delegated TooltipLayer.
const hover = (el: Element, type: 'mouse' | 'touch' = 'mouse') =>
  fireEvent.pointerOver(el, { pointerType: type });
const leave = (el: Element, related?: Element | null) =>
  fireEvent.pointerOut(el, related ? { relatedTarget: related } : {});

const renderWithProvider = (ui: ReactElement) =>
  render(<ForgeKCProvider>{ui}</ForgeKCProvider>);

describe('Tooltip — opening with delay (spec section 4)', () => {
  it('opens 300ms after hover, not before', () => {
    render(
      <Tooltip content="Tip" trigger={<button>Target</button>}>
      </Tooltip>
    );
    const trigger = screen.getByRole('button', { name: 'Target' });
    hover(trigger);
    tick(299);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Tip');
  });

  it('focus opens (with delay)', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    fireEvent.focus(trigger);
    tick(300);
    expect(screen.getByRole('tooltip')).toBeTruthy();
  });

  it('disabled on touch (pointerType touch does not open)', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    hover(screen.getByRole('button', { name: 'Target' }), 'touch');
    tick(1000);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('disabled never opens', () => {
    render(<Tooltip content="Tip" disabled trigger={<button>Target</button>} />);
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(1000);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('Tooltip — closing and WCAG 1.4.13 hoverable (spec section 4)', () => {
  it('pointerleave closes after a 100ms grace period', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    hover(trigger);
    tick(300);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    leave(trigger);
    tick(99);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    tick(1);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('moving to the tooltip keeps it open (1.4.13); leaving the tooltip closes it', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    hover(trigger);
    tick(300);
    const tooltip = screen.getByRole('tooltip');

    leave(trigger, tooltip); // pointer enters the tooltip
    tick(100);
    expect(screen.getByRole('tooltip')).toBeTruthy();

    leave(tooltip); // leaves the tooltip
    tick(99);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    tick(1);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('blur closes', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    fireEvent.focus(trigger);
    tick(300);
    fireEvent.blur(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('Escape closes (LayerStack — top of the stack)', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    hover(trigger);
    tick(300);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('Tooltip — aria (spec section 4)', () => {
  it('aria-describedby on the trigger only while open; correct role and id', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);

    hover(trigger);
    tick(300);
    const tooltip = screen.getByRole('tooltip');
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(tooltip.className).toContain('fkc-tooltip');

    leave(trigger);
    tick(100);
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('Tooltip — presence and placement (T902)', () => {
  const stubAnimations = () =>
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: () => []
    });
  const clearAnimations = () => {
    delete (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations;
  };

  it('the floating surface carries the resolved side after the flip', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    hover(trigger);
    tick(300);
    // jsdom puts the anchor at the top, so a top placement flips to bottom.
    expect(screen.getByRole('tooltip').getAttribute('data-fkc-placement')).toBe('bottom');
  });

  it('closing keeps the tooltip mounted with data-fkc-state="closing" until the exit ends', () => {
    stubAnimations();
    try {
      render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
      const trigger = screen.getByRole('button', { name: 'Target' });
      hover(trigger);
      tick(300);
      expect(screen.getByRole('tooltip')).toBeTruthy();

      leave(trigger);
      tick(100); // the close grace period ends and the exit animation starts
      expect(screen.getByRole('tooltip').getAttribute('data-fkc-state')).toBe('closing');
      tick(139);
      expect(screen.getByRole('tooltip')).toBeTruthy();
      tick(1);
      expect(screen.queryByRole('tooltip')).toBeNull();
    } finally {
      clearAnimations();
    }
  });

  it('animationend ends the exit before the timeout', () => {
    stubAnimations();
    try {
      render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
      const trigger = screen.getByRole('button', { name: 'Target' });
      hover(trigger);
      tick(300);
      leave(trigger);
      tick(100);
      const tooltip = screen.getByRole('tooltip');
      fireEvent.animationEnd(tooltip);
      expect(screen.queryByRole('tooltip')).toBeNull();
    } finally {
      clearAnimations();
    }
  });
});

describe('Tooltip — T1226 panel, touch and presence', () => {
  it('accepts a className on the floating panel', () => {
    render(<Tooltip content="Tip" className="app-tip" trigger={<button>Target</button>} />);
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(300);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.className).toContain('fkc-tooltip');
    expect(tooltip.className).toContain('app-tip');
  });

  it('a 500ms touch long-press opens it and release closes it', () => {
    render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    const trigger = screen.getByRole('button', { name: 'Target' });
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    tick(499);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    expect(screen.getByRole('tooltip')).toBeTruthy();

    fireEvent.pointerUp(trigger, { pointerType: 'touch' });
    tick(100);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('Delegated tooltip as a prop on every component (FIX5)', () => {
  it('annotates the Button without adding a wrapper element', () => {
    const { container } = renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.parentElement).toBe(container);
    expect(button.getAttribute('data-fkc-tooltip')).toBe('Save');
    expect(container.querySelectorAll('[data-fkc-tooltip]')).toHaveLength(1);
  });

  it('shows the single layer tooltip after the 400ms default delay', () => {
    renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    // The layer owns the hover, so it drops the native fallback right away.
    expect(button.getAttribute('title')).toBe('Save');
    hover(button);
    expect(button.hasAttribute('title')).toBe(false);
    tick(399);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe('Save');
    expect(tooltip.id).toBe(TOOLTIP_LAYER_ID);
  });

  it('reuses the same layer element when moving between targets', () => {
    renderWithProvider(
      <>
        <Button tooltip="First">One</Button>
        <Button tooltip="Second">Two</Button>
      </>
    );
    const first = screen.getByRole('button', { name: 'One' });
    const second = screen.getByRole('button', { name: 'Two' });
    hover(first);
    tick(400);
    expect(screen.getByRole('tooltip').textContent).toBe('First');

    leave(first, second);
    hover(second);
    tick(0);
    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Second');
  });

  it('nested providers still share a single layer element', () => {
    render(
      <ForgeKCProvider>
        <ForgeKCProvider>
          <Button tooltip="Save">Save</Button>
        </ForgeKCProvider>
      </ForgeKCProvider>
    );
    hover(screen.getByRole('button', { name: 'Save' }));
    tick(400);
    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Save');
  });

  it('falls back to the native title attribute without a provider', () => {
    render(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.getAttribute('title')).toBe('Save');
    hover(button);
    tick(1000);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('applies the object options (content and delay)', () => {
    renderWithProvider(<Button tooltip={{ content: 'Careful', delay: 100 }}>Delete</Button>);
    const button = screen.getByRole('button', { name: 'Delete' });
    hover(button);
    tick(99);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Careful');
  });

  it('shows on focus and closes on focusout', () => {
    renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.focusIn(button);
    tick(400);
    expect(screen.getByRole('tooltip').textContent).toBe('Save');
    fireEvent.focusOut(button);
    tick(100);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('renders rich ReactNode content through the shared registry', () => {
    renderWithProvider(
      <Button tooltip={<strong>Rich tip</strong>}>Rich</Button>
    );
    const button = screen.getByRole('button', { name: 'Rich' });
    expect(button.hasAttribute('title')).toBe(false);
    hover(button);
    tick(400);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.querySelector('strong')?.textContent).toBe('Rich tip');
  });

  it('Escape hides the layer and restores aria-describedby', () => {
    renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    hover(button);
    tick(400);
    expect(button.getAttribute('aria-describedby')).toBe(TOOLTIP_LAYER_ID);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(button.hasAttribute('aria-describedby')).toBe(false);
  });

  it('closes after the 100ms grace period and restores the native title', () => {
    renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    hover(button);
    tick(400);
    leave(button);
    tick(99);
    expect(screen.getByRole('tooltip')).toBeTruthy();
    tick(1);
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(button.getAttribute('title')).toBe('Save');
  });

  it('a 500ms touch long-press opens it and release closes it', () => {
    renderWithProvider(<Button tooltip="Save">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    fireEvent.pointerDown(button, { pointerType: 'touch' });
    tick(499);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Save');
    fireEvent.pointerUp(button, { pointerType: 'touch' });
    tick(100);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('icon-only Button defaults the tooltip to its aria-label', () => {
    renderWithProvider(
      <Button iconOnly aria-label="Add item">
        +
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Add item' });
    hover(button);
    tick(400);
    expect(screen.getByRole('tooltip').textContent).toBe('Add item');
  });

  it('an explicit tooltip wins over the icon-only aria-label', () => {
    renderWithProvider(
      <Button iconOnly aria-label="Add item" tooltip="Create a record">
        +
      </Button>
    );
    const button = screen.getByRole('button', { name: 'Add item' });
    hover(button);
    tick(400);
    expect(screen.getByRole('tooltip').textContent).toBe('Create a record');
  });
});

describe('Tooltip — customization contract', () => {
  it('applies props from components.defaults.Tooltip and lets an explicit prop win', () => {
    const config = { components: { defaults: { Tooltip: { delay: 100 } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Tooltip content="Tip" trigger={<button>Target</button>} />
      </ForgeKCProvider>
    );
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(99);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Tip');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Tooltip content="Tip" delay={300} trigger={<button>Target</button>} />
      </ForgeKCProvider>
    );
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(100);
    expect(screen.queryByRole('tooltip')).toBeNull();
    tick(200);
    expect(screen.getByRole('tooltip').textContent).toBe('Tip');
  });

  it('puts classNames.root on the floating panel', () => {
    render(
      <Tooltip
        content="Tip"
        classNames={{ root: 'named-tip' }}
        trigger={<button>Target</button>}
      />
    );
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(300);
    expect(screen.getByRole('tooltip').className).toBe('fkc-tooltip named-tip');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Tooltip
        content="Tip"
        unstyled
        className="app-tip"
        trigger={<button>Target</button>}
      />
    );
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(300);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.className).toBe('app-tip');
    expect(tooltip.hasAttribute('data-fkc-placement')).toBe(true);
  });

  it('puts style on the root and styles.root on the panel', () => {
    render(
      <Tooltip
        content="Tip"
        style={{ marginTop: 4 }}
        styles={{ root: { color: 'red' } }}
        trigger={<button>Target</button>}
      />
    );
    hover(screen.getByRole('button', { name: 'Target' }));
    tick(300);
    const tooltip = screen.getByRole('tooltip') as HTMLElement;
    expect(tooltip.style.marginTop).toBe('4px');
    expect(tooltip.style.color).toBe('red');
  });
});

describe('Tooltip — audit fixes', () => {
  it('turning disabled on while it is open hides it, and disabling during the delay never opens it', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Tooltip content="Tip" trigger={<button>Target</button>} />);
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Target' }), { pointerType: 'mouse' });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.queryByRole('tooltip')).toBeTruthy();
    rerender(<Tooltip content="Tip" trigger={<button>Target</button>} disabled />);
    expect(screen.queryByRole('tooltip')).toBeNull();
    vi.useRealTimers();
  });
});
