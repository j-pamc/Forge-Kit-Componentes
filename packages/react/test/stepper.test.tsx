/**
 * Spec tests — Stepper (spec/components/Stepper.md; contract: src/Stepper/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Stepper } from '../src';

afterEach(cleanup);

const checkout = [
  { id: 'cart', label: 'Cart', description: 'Review items' },
  { id: 'payment', label: 'Payment' },
  { id: 'confirm', label: 'Confirm' }
];

const items = () => screen.getAllByRole('listitem');
const item = (index: number) => items()[index] as HTMLElement;
const button = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('Stepper — structure and states (spec behaviour 1-2)', () => {
  it('ol inside a named nav, aria-current on the current item, labels and descriptions', () => {
    const { container } = render(
      <Stepper label="Checkout" current="payment" steps={checkout} />
    );
    const nav = screen.getByRole('navigation', { name: 'Checkout' });
    expect(nav.className).toContain('fkc-stepper');
    const list = screen.getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(list.className).toContain('fkc-stepper__list');
    expect(container.querySelector('nav > ol.fkc-stepper__list')).toBe(list);

    expect(items()).toHaveLength(3);
    expect(item(1).getAttribute('aria-current')).toBe('step');
    expect(item(0).hasAttribute('aria-current')).toBe(false);

    expect(screen.getByText('Cart').className).toContain('fkc-stepper__label');
    expect(screen.getByText('Review items').className).toContain('fkc-stepper__description');
    expect(screen.getByText('Confirm')).toBeTruthy();
  });

  it('completed steps show a check, current and upcoming show a number', () => {
    render(<Stepper label="Checkout" current="payment" steps={checkout} />);
    const markers = Array.from(document.querySelectorAll('.fkc-stepper__marker'));
    expect(markers[0]!.querySelector('.fkc-icon')).toBeTruthy();
    expect(markers[0]!.getAttribute('aria-hidden')).toBe('true');
    expect(markers[1]!.textContent).toBe('2');
    expect(markers[2]!.textContent).toBe('3');
    expect(item(0).textContent).toContain('Completed'); // hidden text, not color alone
  });

  it('clamps an unknown current id and keeps the stepper keyboard reachable', () => {
    render(<Stepper label="Checkout" current="does-not-exist" steps={checkout} />);
    expect(item(0).getAttribute('aria-current')).toBe('step');
    expect(item(0).getAttribute('tabindex')).toBe('0');
    item(0).focus();
    fireEvent.keyDown(item(0), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(item(1));
  });

  it('data-fkc-state is complete, current or upcoming around the current id', () => {
    render(<Stepper label="Checkout" current="payment" steps={checkout} />);
    expect(items().map((item) => item.getAttribute('data-fkc-state'))).toEqual([
      'complete',
      'current',
      'upcoming'
    ]);
  });

  it('optional steps show the Optional text and error steps show a mark plus text', () => {
    render(
      <Stepper
        label="Checkout"
        current="cart"
        steps={[
          { id: 'cart', label: 'Cart' },
          { id: 'payment', label: 'Payment', optional: true },
          { id: 'confirm', label: 'Confirm', error: true }
        ]}
      />
    );
    expect(item(1).textContent).toContain('Optional');
    expect(item(2).getAttribute('data-fkc-state')).toBe('error');
    expect(item(2).querySelector('.fkc-stepper__marker .fkc-icon')).toBeTruthy();
    expect(item(2).querySelector('.fkc-stepper__error')!.textContent).toBe('Error');
  });

  it('texts override the English defaults through props and the provider', () => {
    const { unmount } = render(
      <Stepper
        label="Checkout"
        current="cart"
        texts={{ optional: 'Can skip', error: 'Fix this' }}
        steps={[
          { id: 'cart', label: 'Cart', optional: true },
          { id: 'payment', label: 'Payment', error: true }
        ]}
      />
    );
    expect(screen.getByText('Can skip')).toBeTruthy();
    expect(screen.getByText('Fix this')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'stepper.optional': 'From provider' }}>
        <Stepper
          label="Checkout"
          current="cart"
          steps={[
            { id: 'cart', label: 'Cart', optional: true },
            { id: 'payment', label: 'Payment' }
          ]}
        />
      </ForgeKCProvider>
    );
    expect(screen.getByText('From provider')).toBeTruthy();
  });

  it('uncontrolled defaultCurrent starts on that step and moves on activation', () => {
    render(<Stepper label="Checkout" defaultCurrent="payment" clickable steps={checkout} />);
    expect(item(1).getAttribute('aria-current')).toBe('step');
    fireEvent.click(button('Cart'));
    expect(item(0).getAttribute('aria-current')).toBe('step');
    expect(item(1).getAttribute('data-fkc-state')).toBe('upcoming');
  });
});

describe('Stepper — clickable and keyboard (spec behaviour 3)', () => {
  it('reachable steps are buttons; upcoming steps stay plain content', () => {
    const { unmount } = render(
      <Stepper label="Checkout" current="confirm" clickable steps={checkout} />
    );
    expect(screen.getAllByRole('button')).toHaveLength(3);
    unmount();

    render(<Stepper label="Checkout" current="cart" clickable steps={checkout} />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /Payment/ })).toBeNull();
  });

  it('Enter and Space activate the step and call onChange', () => {
    const onChange = vi.fn();
    render(
      <Stepper label="Checkout" current="confirm" clickable onChange={onChange} steps={checkout} />
    );
    const cart = button('Cart');
    fireEvent.keyDown(cart, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith('cart');
    fireEvent.keyDown(cart, { key: ' ' });
    expect(onChange).toHaveBeenLastCalledWith('cart');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('calls onChange on click and respects the controlled current id', () => {
    const onChange = vi.fn();
    render(
      <Stepper label="Checkout" current="confirm" clickable onChange={onChange} steps={checkout} />
    );
    fireEvent.click(button('Payment'));
    expect(onChange).toHaveBeenCalledWith('payment');
    expect(item(2).getAttribute('aria-current')).toBe('step'); // still controlled
  });

  it('horizontal arrows move focus between reachable steps', () => {
    render(<Stepper label="Checkout" current="confirm" clickable steps={checkout} />);
    const cart = button('Cart');
    const payment = button('Payment');
    cart.focus();
    fireEvent.keyDown(cart, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(payment);
    fireEvent.keyDown(payment, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(cart);
  });

  it('horizontal arrows are mirrored under dir=rtl', () => {
    render(<Stepper label="Checkout" current="confirm" clickable steps={checkout} />);
    const previous = document.documentElement.dir;
    document.documentElement.dir = 'rtl';
    try {
      const cart = button('Cart');
      const payment = button('Payment');
      cart.focus();
      fireEvent.keyDown(cart, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(payment);
      fireEvent.keyDown(payment, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(cart);
    } finally {
      document.documentElement.dir = previous;
    }
  });

  it('vertical arrows move focus with ArrowDown and ArrowUp', () => {
    render(
      <Stepper
        label="Checkout"
        current="confirm"
        orientation="vertical"
        clickable
        steps={checkout}
      />
    );
    const cart = button('Cart');
    const payment = button('Payment');
    cart.focus();
    fireEvent.keyDown(cart, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(payment);
    fireEvent.keyDown(payment, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(cart);
  });
});

describe('Stepper — orientation and layout (spec behaviour 4-5)', () => {
  it('vertical renders a connector between items; horizontal renders none', () => {
    const { unmount } = render(
      <Stepper label="Checkout" current="payment" orientation="vertical" steps={checkout} />
    );
    expect(document.querySelectorAll('.fkc-stepper__connector')).toHaveLength(2);
    unmount();

    render(<Stepper label="Checkout" current="payment" steps={checkout} />);
    expect(document.querySelectorAll('.fkc-stepper__connector')).toHaveLength(0);
  });

  it('horizontal list is contained with min-inline-size 0 and vertical lines in the CSS', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '../styles/src/components/stepper.css'),
      'utf8'
    );
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('.fkc-stepper__connector');
    expect(css).toContain('.fkc-stepper[data-fkc-orientation="vertical"] .fkc-stepper__connector');
  });

  it('orientation sets data-fkc-orientation and never aria-orientation on the list', () => {
    const { rerender } = render(
      <Stepper label="Checkout" current="payment" steps={checkout} />
    );
    const nav = screen.getByRole('navigation', { name: 'Checkout' });
    const list = screen.getByRole('list');
    expect(nav.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(list.hasAttribute('aria-orientation')).toBe(false);
    expect(nav.hasAttribute('aria-orientation')).toBe(false);

    rerender(
      <Stepper label="Checkout" current="payment" orientation="vertical" steps={checkout} />
    );
    expect(nav.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(list.hasAttribute('aria-orientation')).toBe(false);
  });

  it('size maps to data-fkc-size with md as the default', () => {
    const { rerender } = render(<Stepper label="Checkout" steps={checkout} />);
    const nav = screen.getByRole('navigation', { name: 'Checkout' });
    expect(nav.getAttribute('data-fkc-size')).toBe('md');
    rerender(<Stepper label="Checkout" size="lg" steps={checkout} />);
    expect(nav.getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Stepper — audit BG4', () => {
  it('keeps steps focusable for reading when they are not clickable', () => {
    render(<Stepper label="Checkout" current="payment" steps={checkout} />);
    const steps = items();
    const stops = steps.filter((step) => step.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(stops[0]).toBe(item(1));
    for (const step of steps) expect(step.querySelector('button')).toBeNull();

    steps[1]!.focus();
    fireEvent.keyDown(steps[1]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(steps[2]);
    expect(steps[2]!.tabIndex).toBe(0);
    expect(steps[1]!.tabIndex).toBe(-1);
    fireEvent.keyDown(steps[2]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(steps[1]);
  });

  it('does not activate a step when clickable is false', () => {
    const onChange = vi.fn();
    render(<Stepper label="Checkout" current="payment" onChange={onChange} steps={checkout} />);
    fireEvent.keyDown(item(1)!, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Stepper — audit fixes', () => {
  it('an uncontrolled stepper whose steps arrive later starts at the first step', () => {
    const { rerender } = render(<Stepper label="Checkout" steps={[]} />);
    rerender(<Stepper label="Checkout" steps={checkout} />);
    expect(item(0).getAttribute('aria-current')).toBe('step');
  });
});

describe('Stepper — customization contract', () => {
  it('fills orientation from components.defaults.Stepper', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Stepper: { orientation: 'vertical' } } } }}>
        <Stepper steps={checkout} label="Checkout" />
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-stepper') as HTMLElement).getAttribute('data-fkc-orientation')).toBe('vertical');
  });

  it('puts classNames.marker on the marker', () => {
    render(<Stepper steps={checkout} label="Checkout" classNames={{ marker: 'app-marker' }} />);
    expect((document.querySelector('.fkc-stepper__marker') as HTMLElement).className).toBe('fkc-stepper__marker app-marker');
  });

  it('unstyled removes the fkc-stepper classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <Stepper steps={checkout} label="Checkout" unstyled className="app-stepper" />
    );
    const root = container.querySelector('[data-fkc-orientation]') as HTMLElement;
    expect(root.className).toBe('app-stepper');
    expect(root.getAttribute('aria-label')).toBe('Checkout');
    expect(container.querySelector('.fkc-stepper__item')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<Stepper steps={checkout} label="Checkout" style={{ marginTop: 4 }} />);
    expect((container.querySelector('.fkc-stepper') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color into the component token', () => {
    const { container } = render(<Stepper steps={checkout} label="Checkout" color="#123456" />);
    expect((container.querySelector('.fkc-stepper') as HTMLElement).style.getPropertyValue('--fkc-stepper-fg')).toBe('#123456');
  });
});
