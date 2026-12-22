/**
 * Spec tests — NumberInput (spec/components/NumberInput.md; contract: src/NumberInput/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { ForgeKCProvider, NumberInput } from '../src';

afterEach(cleanup);

describe('NumberInput — render and spinbutton attributes', () => {
  it('text input with inputMode decimal, role=spinbutton, aria values and linked label', () => {
    render(<NumberInput label="Quantity" defaultValue={5} min={0} max={10} />);
    const field = screen.getByRole('spinbutton', { name: 'Quantity' }) as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(field.type).toBe('text');
    expect(field.getAttribute('inputmode')).toBe('decimal');
    expect(field.getAttribute('aria-valuenow')).toBe('5');
    expect(field.getAttribute('aria-valuemin')).toBe('0');
    expect(field.getAttribute('aria-valuemax')).toBe('10');
    expect(field.id).toBe((screen.getByText('Quantity') as HTMLLabelElement).htmlFor);
    expect(document.querySelector('.fkc-number-input')!.getAttribute('data-fkc-size')).toBe('md');
  });

  it('increment and decrement buttons have accessible names and stay out of the tab order', () => {
    render(<NumberInput label="Quantity" />);
    const increment = screen.getByRole('button', { name: 'Increment' });
    const decrement = screen.getByRole('button', { name: 'Decrement' });
    expect(increment.className).toContain('fkc-number-input__increment');
    expect(decrement.className).toContain('fkc-number-input__decrement');
    expect(increment.getAttribute('type')).toBe('button');
    expect(decrement.getAttribute('type')).toBe('button');
    expect(increment.tabIndex).toBe(-1);
    expect(decrement.tabIndex).toBe(-1);
  });

  it('texts and the provider override the button names', () => {
    const { unmount } = render(
      <NumberInput label="A" texts={{ increment: 'Add one', decrement: 'Remove one' }} />
    );
    expect(screen.getByRole('button', { name: 'Add one' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove one' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'numberInput.increment': 'From provider' }}>
        <NumberInput label="B" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decrement' })).toBeTruthy();
  });

  it('locale pack translates the button names', () => {
    render(
      <ForgeKCProvider locale="pt-AO">
        <NumberInput label="Quantidade" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Incrementar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decrementar' })).toBeTruthy();
  });

  it('showButtons false hides both buttons; size reflects in the root attribute', () => {
    const { rerender } = render(<NumberInput label="A" showButtons={false} />);
    expect(screen.queryByRole('button', { name: 'Increment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Decrement' })).toBeNull();
    rerender(<NumberInput label="A" size="lg" />);
    expect(document.querySelector('.fkc-number-input')!.getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('NumberInput — keyboard stepping (spec section 4)', () => {
  it('ArrowUp/ArrowDown change the value by step and clamp to min and max', () => {
    const onChange = vi.fn();
    render(
      <NumberInput label="Q" defaultValue={5} step={2} min={0} max={10} onChange={onChange} />
    );
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(7);
    expect(field.value).toBe('7');

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(9);

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(10);

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(8);

    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('PageUp/PageDown move by ten steps', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={5} min={0} max={100} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' });

    fireEvent.keyDown(field, { key: 'PageUp' });
    expect(onChange).toHaveBeenLastCalledWith(15);
    fireEvent.keyDown(field, { key: 'PageDown' });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  it('Home and End jump to min and max when they are defined', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={5} min={2} max={8} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' });

    fireEvent.keyDown(field, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(field, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(8);
  });

  it('Home and End do nothing without bounds', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={5} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' });

    fireEvent.keyDown(field, { key: 'Home' });
    fireEvent.keyDown(field, { key: 'End' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('rounds to precision after stepping', () => {
    render(<NumberInput label="Q" defaultValue={0.2} step={0.1} precision={1} min={0} max={1} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(field.value).toBe('0.3');
    expect(field.getAttribute('aria-valuenow')).toBe('0.3');
  });

  it('commits the typed value on Enter before submitting', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: '12' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith(12);
    expect(field.value).toBe('12');
  });

  it('keeps DOM-only props on the input', () => {
    render(<NumberInput label="Q" placeholder="0" tabIndex={-1} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;
    expect(field.getAttribute('placeholder')).toBe('0');
    expect(field.getAttribute('tabindex')).toBe('-1');
  });

  it('exposes readOnly to assistive tech', () => {
    render(<NumberInput label="Q" defaultValue={5} readOnly />);
    expect(screen.getByRole('spinbutton', { name: 'Q' }).getAttribute('aria-readonly')).toBe(
      'true'
    );
  });

  it('does not truncate a controlled value without precision', () => {
    render(<NumberInput label="Q" defaultValue={1.23456} />);
    expect((screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement).value).toBe(
      '1.23456'
    );
  });

  it('the step buttons use the same step and clamping', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={4} min={0} max={5} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(field.value).toBe('5');

    fireEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(onChange).toHaveBeenLastCalledWith(5);

    fireEvent.click(screen.getByRole('button', { name: 'Decrement' }));
    expect(onChange).toHaveBeenLastCalledWith(4);
  });
});

describe('NumberInput — typing, parsing and formatting (spec sections 4 and 5)', () => {
  it('typing is free text; blur parses the locale decimal separator and reformats', () => {
    const onChange = vi.fn();
    const locale = 'pt-AO';
    const formatted = new Intl.NumberFormat(locale).format(1234.5);
    render(<NumberInput label="Total" locale={locale} defaultValue={10} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Total' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: formatted } });
    expect(field.value).toBe(formatted);

    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(1234.5);
    expect(field.value).toBe(formatted);
  });

  it('clamps and rounds a typed value on blur', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" precision={2} min={0} max={10} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: '50.239' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(10);
    expect(field.value).toBe('10');
  });

  it('unparsable text becomes null and the field is invalid', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: 'not a number' } });
    fireEvent.blur(field);

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(field.value).toBe('not a number');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.hasAttribute('aria-valuenow')).toBe(false);
    expect(document.querySelector('.fkc-number-input')!.hasAttribute('data-fkc-invalid')).toBe(true);
  });

  it('clearing the text becomes null without marking the field invalid', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={3} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: '' } });
    fireEvent.blur(field);

    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(field.hasAttribute('aria-invalid')).toBe(false);
  });

  it('the displayed text uses the locale and the format options', () => {
    render(
      <NumberInput
        label="Price"
        locale="en-US"
        format={{ style: 'currency', currency: 'USD' }}
        defaultValue={1234.5}
      />
    );
    const field = screen.getByRole('spinbutton', { name: 'Price' }) as HTMLInputElement;
    expect(field.value).toBe(new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(1234.5));
  });

  it('onChange always receives a number or null, never a string', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={1} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: '2' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(typeof onChange.mock.calls[0]![0]).toBe('number');

    fireEvent.change(field, { target: { value: 'abc' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('controlled value only changes through onChange', () => {
    const onChange = vi.fn();
    const { rerender } = render(<NumberInput label="Q" value={2} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(field.value).toBe('2');

    rerender(<NumberInput label="Q" value={3} onChange={onChange} />);
    expect(field.value).toBe('3');
  });
});

describe('NumberInput — hint, error, disabled and readOnly', () => {
  it('hint and error are linked with aria-describedby and the invalid attributes', () => {
    render(<NumberInput label="Q" hint="Between 0 and 9" error="Too large" defaultValue={10} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' });
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    const hint = screen.getByText('Between 0 and 9');
    const error = screen.getByText('Too large');

    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-number-input')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(ids).toContain(hint.id);
    expect(ids).toContain(error.id);
    expect(error.className).toContain('fkc-number-input__error');
  });

  it('error true is invalid without a message element', () => {
    render(<NumberInput label="Q" error />);
    const field = screen.getByRole('spinbutton', { name: 'Q' });
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-number-input__error')).toBeNull();
  });

  it('disabled and readOnly disable the field and the buttons and block stepping', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={1} disabled readOnly onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;

    expect(field.disabled).toBe(true);
    expect(field.readOnly).toBe(true);
    expect(document.querySelector('.fkc-number-input')!.hasAttribute('data-fkc-disabled')).toBe(true);
    expect((screen.getByRole('button', { name: 'Increment' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Decrement' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(field, { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('required and name reach the native field', () => {
    render(<NumberInput label="Q" name="quantity" required />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;
    expect(field.name).toBe('quantity');
    expect(field.required).toBe(true);
  });
});

describe('NumberInput — audit fixes', () => {
  it('re-reads a currency-formatted text instead of committing null', () => {
    const onChange = vi.fn();
    render(
      <NumberInput label="Price" locale="en-US" format={{ style: 'currency', currency: 'USD' }} defaultValue={1234.5} onChange={onChange} />
    );
    const field = screen.getByRole('spinbutton', { name: 'Price' }) as HTMLInputElement;
    fireEvent.change(field, { target: { value: '$2,500.75' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(2500.75);
  });

  it('still rejects words that are not decoration', () => {
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={1} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;
    fireEvent.change(field, { target: { value: '12abc' } });
    fireEvent.blur(field);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('steps on wheel only while focused, prevents scrolling and throttles repeats', () => {
    let now = 1000;
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => now);
    const onChange = vi.fn();
    render(<NumberInput label="Q" defaultValue={5} onChange={onChange} />);
    const field = screen.getByRole('spinbutton', { name: 'Q' }) as HTMLInputElement;
    const wheel = (deltaY: number) => {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY });
      act(() => {
        field.dispatchEvent(event);
      });
      return event;
    };

    expect(wheel(-1).defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled(); // not focused: no step, no preventDefault

    field.focus();
    expect(wheel(-1).defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(6);

    wheel(1); // inside the throttle window
    expect(onChange).toHaveBeenCalledTimes(1);

    now += 200;
    wheel(1);
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(onChange).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it('exposes data-fkc-readonly on the root', () => {
    render(<NumberInput label="Q" readOnly />);
    expect(document.querySelector('.fkc-number-input')?.hasAttribute('data-fkc-readonly')).toBe(true);
  });
});

describe('NumberInput — customization contract', () => {
  it('applies props from components.defaults.NumberInput and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { NumberInput: { size: 'lg', showButtons: false } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <NumberInput label="A" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-number-input')!.getAttribute('data-fkc-size')).toBe('lg');
    expect(screen.queryByRole('button', { name: 'Increment' })).toBeNull();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <NumberInput label="B" size="sm" showButtons />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-number-input')!.getAttribute('data-fkc-size')).toBe('sm');
    expect(screen.getByRole('button', { name: 'Increment' })).toBeTruthy();
  });

  it('puts classNames.root on the root and classNames.field on the control', () => {
    render(
      <NumberInput
        label="A"
        className="root-class"
        classNames={{ root: 'named-root', field: 'field-class' }}
      />
    );
    const root = document.querySelector('.fkc-number-input') as HTMLElement;
    expect(root.className).toBe('fkc-number-input named-root root-class');
    expect((screen.getByRole('spinbutton', { name: 'A' }) as HTMLInputElement).className).toBe(
      'fkc-number-input__field field-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <NumberInput
        label="A"
        unstyled
        className="app-number"
        classNames={{ field: 'app-field' }}
      />
    );
    const root = document.querySelector('div.app-number') as HTMLElement;
    expect(root.className).toBe('app-number');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const field = screen.getByRole('spinbutton', { name: 'A' }) as HTMLInputElement;
    expect(field.className).toBe('app-field');
    expect(field.className).not.toContain('fkc-number-input');
  });

  it('puts style and the remaining DOM props on the root, styles.field on the control', () => {
    render(
      <NumberInput
        label="A"
        data-testid="number-root"
        style={{ width: '12rem' }}
        styles={{ field: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('number-root') as HTMLElement;
    const field = screen.getByRole('spinbutton', { name: 'A' }) as HTMLInputElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(field.style.color).toBe('red');
    expect(field.style.width).toBe('');
  });

  it('feeds color and background into the component tokens', () => {
    render(<NumberInput label="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-number-input') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-number-input-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-number-input-bg')).toBe('var(--brand-bg)');
  });
});
