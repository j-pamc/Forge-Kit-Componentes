/**
 * Spec tests — Input (spec/components/Input.md; contract: src/Input/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Input } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Input — render', () => {
  it('native field with class, linked label and size by default', () => {
    render(<Input label="Email" />);
    const field = screen.getByLabelText('Email') as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(field.className).toContain('fkc-input__field');
    expect(field.getAttribute('type')).toBe('text');
    expect(document.querySelector('.fkc-input')!.getAttribute('data-fkc-size')).toBe('md');
    expect(field.id).toBeTruthy();
    expect(field.id).toBe((screen.getByText('Email') as HTMLLabelElement).htmlFor);
  });

  it('custom type and size', () => {
    render(<Input label="P" type="password" size="lg" />);
    expect((screen.getByLabelText('P') as HTMLInputElement).type).toBe('password');
    expect(document.querySelector('.fkc-input')!.getAttribute('data-fkc-size')).toBe('lg');
  });

  it('controlled: onChange receives the VALUE (not the event)', () => {
    const onChange = vi.fn();
    render(<Input label="N" value="abc" onChange={onChange} />);
    const field = screen.getByLabelText('N') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'xyz' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    const arg = onChange.mock.calls[0]![0];
    expect(typeof arg).toBe('string');
    expect(arg).toBe('xyz');
    expect(field.value).toBe('abc'); // controlled: does not change by itself
  });

  it('uncontrolled: defaultValue starts', () => {
    render(<Input label="U" defaultValue="initial" />);
    expect((screen.getByLabelText('U') as HTMLInputElement).value).toBe('initial');
  });

  it('disabled and readOnly in the attributes + data-fkc-disabled', () => {
    render(<Input label="D" disabled readOnly />);
    const field = screen.getByLabelText('D') as HTMLInputElement;
    expect(field.disabled).toBe(true);
    expect(field.readOnly).toBe(true);
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-disabled')).toBe(true);
  });
});

describe('Input — hint, error and aria (spec sections 4 and 5)', () => {
  it('hint and error linked via aria-describedby; aria-invalid + data-fkc-invalid', () => {
    render(<Input label="Password" hint="At least 8 characters" error="Required" />);
    const field = screen.getByLabelText('Password');
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const hint = screen.getByText('At least 8 characters');
    const error = screen.getByText('Required');
    expect(ids).toContain(hint.id);
    expect(ids).toContain(error.id);
    expect(error.id).toBeTruthy();
  });

  it('no error: no aria-invalid nor data-fkc-invalid', () => {
    render(<Input label="Ok" hint="Help" />);
    const field = screen.getByLabelText('Ok');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-invalid')).toBe(false);
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Help').id);
  });
});

describe('Input — error boolean and errorMessage', () => {
  it('error true: invalid without a message element', () => {
    render(<Input label="R" error />);
    const field = screen.getByLabelText('R');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-input__error')).toBeNull();
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });

  it('errorMessage only: invalid, message shown and referenced', () => {
    render(<Input label="M" error="Server said no" />);
    const field = screen.getByLabelText('M');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Server said no');
    expect(message.className).toContain('fkc-input__error');
    expect(message.id).toBeTruthy();
    expect(field.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('error string only: still shows the message', () => {
    render(<Input label="S" error="Existing message" />);
    const field = screen.getByLabelText('S');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Existing message');
    expect(field.getAttribute('aria-describedby')!.split(' ')).toContain(message.id);
  });

  it('error true plus errorMessage: errorMessage wins', () => {
    render(<Input label="W" error="Precise message" />);
    expect(screen.getByText('Precise message')).toBeTruthy();
    expect(document.querySelectorAll('.fkc-input__error')).toHaveLength(1);
  });

  it('error false with no message: not invalid', () => {
    render(<Input label="F" error={false} />);
    const field = screen.getByLabelText('F');
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-input')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(document.querySelector('.fkc-input__error')).toBeNull();
  });
});

describe('Input — clearable (spec section 4)', () => {
  it('button only with value; click calls onChange("") and returns focus', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Input label="B" clearable value="abc" onChange={onChange} />
    );
    const btn = screen.getByRole('button', { name: 'Clear' });
    expect(btn.className).toContain('fkc-input__clear');
    const field = screen.getByLabelText('B');
    fireEvent.click(btn);
    expect(onChange).toHaveBeenCalledWith('');
    expect(document.activeElement).toBe(field);
    rerender(<Input label="B" clearable value="" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('texts: input.clear from the context', () => {
    render(
      <ForgeKCProvider texts={{ 'input.clear': 'Clear input' }}>
        <Input label="C" clearable value="x" onChange={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Clear input' })).toBeTruthy();
  });

  it('hides the clear control on disabled and readOnly fields', () => {
    const { rerender } = render(<Input label="B" clearable value="abc" disabled />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    rerender(<Input label="B" clearable value="abc" readOnly />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });
});

describe('Input — password toggle (spec section 4)', () => {
  it('toggles type, aria-pressed and texts', () => {
    render(<Input label="P" type="password" defaultValue="secret" />);
    const field = screen.getByLabelText('P') as HTMLInputElement;
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(field.type).toBe('password');
    fireEvent.click(toggle);
    expect(field.type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle);
    expect(field.type).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('provider texts: showPassword/hidePassword', () => {
    render(
      <ForgeKCProvider
        texts={{ 'input.showPassword': 'Show', 'input.hidePassword': 'Hide' }}
      >
        <Input label="P" type="password" defaultValue="x" />
      </ForgeKCProvider>
    );
    const toggle = screen.getByRole('button', { name: 'Show' });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide' })).toBeTruthy();
  });
});

describe('Input — counting (spec section 3)', () => {
  it('showCount with maxLength: {count}/{max}', () => {
    render(<Input label="C" showCount maxLength={10} value="abc" onChange={() => {}} />);
    expect(screen.getByText('3/10').className).toContain('fkc-input__count');
  });

  it('texts: input.count from the context', () => {
    render(
      <ForgeKCProvider texts={{ 'input.count': '{count} of {max}' }}>
        <Input label="C" showCount maxLength={5} value="ab" onChange={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByText('2 of 5')).toBeTruthy();
  });
});

describe('Input — validate (spec section 4)', () => {
  it('blur: applies the message and clears it when it passes', () => {
    const validate = (v: string) => (v.length < 3 ? 'Too short' : undefined);
    render(<Input label="V" defaultValue="a" validate={validate} validateOn="blur" />);
    const field = screen.getByLabelText('V');
    fireEvent.blur(field);
    expect(screen.getByText('Too short')).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(field, { target: { value: 'abcd' } });
    fireEvent.blur(field);
    expect(screen.queryByText('Too short')).toBeNull();
    expect(field.hasAttribute('aria-invalid')).toBe(false);
  });

  it('submit: blocks an invalid form and lets a valid one through', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const validate = (v: string) => (v ? undefined : 'Required');
    render(
      <form onSubmit={onSubmit}>
        <Input label="S" validate={validate} validateOn="submit" />
        <button type="submit">Send</button>
      </form>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Required')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('S'), { target: { value: 'ok' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('change: 300ms debounce with stale cancellation', () => {
    vi.useFakeTimers();
    const validate = (v: string) => (v.length < 3 ? 'Too short' : undefined);
    render(<Input label="D" defaultValue="a" validate={validate} validateOn="change" />);
    const field = screen.getByLabelText('D');
    fireEvent.change(field, { target: { value: 'ab' } }); // does not meet
    fireEvent.change(field, { target: { value: 'abcd' } }); // meets — resets the timer
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByText('Too short')).toBeNull();
  });

  it('change: applies the message after the debounce', () => {
    vi.useFakeTimers();
    const validate = (v: string) => (v.length < 3 ? 'Too short' : undefined);
    render(<Input label="E" defaultValue="abcd" validate={validate} validateOn="change" />);
    const field = screen.getByLabelText('E');
    fireEvent.change(field, { target: { value: 'ab' } });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByText('Too short')).toBeTruthy();
  });

  it('async validate: result applied (Promise)', async () => {
    const validate = async (v: string) => (v === 'bad' ? 'Async: bad' : undefined);
    render(<Input label="F" defaultValue="x" validate={validate} validateOn="blur" />);
    const field = screen.getByLabelText('F');
    fireEvent.change(field, { target: { value: 'bad' } });
    fireEvent.blur(field);
    await screen.findByText('Async: bad');
  });

  it('external error overrides validate', () => {
    const validate = () => 'From validate';
    render(<Input label="G" error="From server" validate={validate} validateOn="blur" />);
    fireEvent.blur(screen.getByLabelText('G'));
    expect(screen.getByText('From server')).toBeTruthy();
    expect(screen.queryByText('From validate')).toBeNull();
  });
});

describe('Input — search and Escape (spec section 4)', () => {
  it('Escape with a value clears via onChange("")', () => {
    const onChange = vi.fn();
    render(<Input label="S" type="search" value="term" onChange={onChange} />);
    const field = screen.getByLabelText('S');
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('Escape on text type does not clear', () => {
    const onChange = vi.fn();
    render(<Input label="T" type="text" value="abc" onChange={onChange} />);
    fireEvent.keyDown(screen.getByLabelText('T'), { key: 'Escape' });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Input — audit fixes', () => {
  it('a pending debounced validation does not run after unmount', () => {
    vi.useFakeTimers();
    const validate = vi.fn(() => undefined);
    const view = render(<Input label="Name" validate={validate} validateOn="change" />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'a' } });
    view.unmount();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(validate).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('Escape in a search input clears a stale validation error like the clear button does', () => {
    render(<Input label="Find" type="search" defaultValue="abc" validate={() => 'Too short'} validateOn="blur" />);
    const field = screen.getByLabelText('Find');
    fireEvent.blur(field);
    expect(screen.queryByText('Too short')).toBeTruthy();
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByText('Too short')).toBeNull();
  });

  it('marks a read-only field and styles it apart from an editable one', () => {
    const { container } = render(<Input label="Code" readOnly defaultValue="X" />);
    expect(container.querySelector('.fkc-input')!.hasAttribute('data-fkc-readonly')).toBe(true);
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'input.css'), 'utf8');
    expect(css).toContain('.fkc-input[data-fkc-readonly] .fkc-input__wrap');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('Input — native attributes, root and ref (audit T1010)', () => {
  it('types and forwards pattern/min/max/step/inputMode, keeping className/style on the root', () => {
    render(
      <Input
        label="Zip"
        pattern="[0-9]{5}"
        inputMode="numeric"
        min={1}
        max={10}
        step={2}
        className="custom-root"
        style={{ width: '12rem' }}
      />
    );
    const field = screen.getByLabelText('Zip') as HTMLInputElement;
    expect(field.getAttribute('pattern')).toBe('[0-9]{5}');
    expect(field.getAttribute('inputmode')).toBe('numeric');
    expect(field.getAttribute('min')).toBe('1');
    expect(field.getAttribute('max')).toBe('10');
    expect(field.getAttribute('step')).toBe('2');
    expect(field.hasAttribute('style')).toBe(false);

    const root = document.querySelector('.fkc-input') as HTMLElement;
    expect(root.className).toContain('custom-root');
    expect(root.style.width).toBe('12rem');
  });

  it('accepts ReactNode label and hint', () => {
    render(
      <Input
        label={<span data-testid="node-label">Amount</span>}
        hint={<em data-testid="node-hint">In EUR</em>}
      />
    );
    expect(screen.getByTestId('node-label')).toBeTruthy();
    expect(screen.getByTestId('node-hint')).toBeTruthy();
    expect((screen.getByLabelText('Amount') as HTMLInputElement).getAttribute('aria-describedby')).toContain(
      screen.getByTestId('node-hint').id
    );
  });
});

describe('Input — required marker (audit T1209)', () => {
  it('shows the shared marker beside the label without changing its accessible name', () => {
    render(<Input label="Email" required />);
    const label = screen.getByText('Email') as HTMLLabelElement;
    const row = label.parentElement!;
    expect(row.querySelector('.fkc-form-field__required')?.textContent).toBe('*');
    expect(row.querySelector('.fkc-visually-hidden')?.textContent).toMatch(/required/i);
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect((screen.getByLabelText('Email') as HTMLInputElement).required).toBe(true);
  });

  it('omits the marker when not required', () => {
    render(<Input label="Email" />);
    expect(document.querySelector('.fkc-form-field__required')).toBeNull();
  });
});

describe('Input — floatLabel (audit T1206)', () => {
  it('floats on focus and stays floated with a value, starting after the prefix', () => {
    render(<Input label="Email" floatLabel prefix={<span aria-hidden="true">@</span>} />);
    const field = screen.getByLabelText('Email') as HTMLInputElement;
    const wrap = document.querySelector('.fkc-input__wrap')!;
    const row = wrap.querySelector('.fkc-input__float-label')!;
    expect(field.getAttribute('placeholder')).toBe(' ');
    expect(wrap.querySelector('.fkc-input__prefix')).toBeTruthy();
    expect(wrap.querySelector('.fkc-input__content .fkc-input__float-label')).toBe(row);
    expect(row.className).not.toContain('fkc-input__label--float');

    fireEvent.focus(field);
    expect(row.className).toContain('fkc-input__label--float');
    fireEvent.blur(field);
    expect(row.className).not.toContain('fkc-input__label--float');

    fireEvent.change(field, { target: { value: 'a' } });
    expect(row.className).toContain('fkc-input__label--float');
  });

  it('CSS implements the 160ms float and the 120ms state animations', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'input.css'), 'utf8');
    expect(css).toContain('--fkc-input-float-duration: 160ms');
    expect(css).toContain('transform var(--fkc-input-float-duration)');
    expect(css).toContain('scale(.85)');
    expect(css).toContain('.fkc-input__wrap:hover');
    expect(css).toContain('fkc-input-focus-in');
    expect(css).toContain('fkc-input-error-in');
    expect(css).toContain('--fkc-input-state-duration: 120ms');
  });
});

describe('Input — add-ons and counter states (audit T1206)', () => {
  it('renders attached add-ons apart from the inside prefix and suffix', () => {
    render(
      <Input
        label="Site"
        addonBefore="https://"
        addonAfter=".com"
        prefix={<span data-testid="inside-prefix" />}
        suffix={<span data-testid="inside-suffix" />}
      />
    );
    const wrap = document.querySelector('.fkc-input__wrap')!;
    expect(wrap.querySelector('.fkc-input__addon--before')?.textContent).toBe('https://');
    expect(wrap.querySelector('.fkc-input__addon--after')?.textContent).toBe('.com');
    expect(wrap.hasAttribute('data-fkc-addon-before')).toBe(true);
    expect(wrap.hasAttribute('data-fkc-addon-after')).toBe(true);
    expect(wrap.querySelector('.fkc-input__prefix')).toBeTruthy();
    expect(wrap.querySelector('.fkc-input__suffix')).toBeTruthy();
  });

  it('turns the counter warning at 90% and danger at maxLength', () => {
    const view = render(
      <Input label="C" showCount maxLength={10} value="12345678" onChange={() => {}} />
    );
    const counter = () => document.querySelector('.fkc-input__count')!;
    expect(counter().hasAttribute('data-fkc-count-state')).toBe(false);

    view.rerender(
      <Input label="C" showCount maxLength={10} value="123456789" onChange={() => {}} />
    );
    expect(counter().getAttribute('data-fkc-count-state')).toBe('warning');
    expect(screen.getByText('9/10')).toBe(counter());

    view.rerender(
      <Input label="C" showCount maxLength={10} value="1234567890" onChange={() => {}} />
    );
    expect(counter().getAttribute('data-fkc-count-state')).toBe('danger');

    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'input.css'), 'utf8');
    expect(css).toContain('.fkc-input__count[data-fkc-count-state="warning"]');
    expect(css).toContain('.fkc-input__count[data-fkc-count-state="danger"]');
  });
});

describe('Input — strength meter (audit T1209)', () => {
  it('shows the local meter and a polite label under a password field', () => {
    render(<Input label="Password" type="password" strength defaultValue="abcdefgh1" />);
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuenow')).toBe('2');
    expect(meter.getAttribute('aria-valuetext')).toBe('Fair');
    expect(document.querySelectorAll('.fkc-input__segment')).toHaveLength(5);
    expect(document.querySelectorAll('.fkc-input__segment[data-fkc-active]')).toHaveLength(2);
    expect(document.querySelector('.fkc-input__strength')?.getAttribute('aria-live')).toBe('polite');
    expect(document.querySelector('.fkc-input__strength')?.textContent).toBe('Fair');
  });

  it('accepts a custom scoring function', () => {
    const score = vi.fn(() => 4 as const);
    render(<Input label="Password" type="password" strength={score} defaultValue="x" />);
    expect(score).toHaveBeenCalledWith('x');
    expect(screen.getByRole('meter').getAttribute('aria-valuenow')).toBe('4');
    expect(document.querySelectorAll('.fkc-input__segment[data-fkc-active]')).toHaveLength(4);
  });

  it('uses custom strength labels and marks minStrength failures invalid', () => {
    render(
      <Input
        label="Password"
        type="password"
        strength
        minStrength={3}
        defaultValue="abcdefgh1"
        texts={{ strength: ['zero', 'one', 'two', 'three', 'four'] }}
      />
    );
    expect(screen.getByRole('meter').getAttribute('aria-valuetext')).toBe('two');
    expect(document.querySelector('.fkc-input__error')?.textContent).toBe('two');
    expect((screen.getByLabelText('Password') as HTMLInputElement).getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Input — mask mode', () => {
  it('formats the value and onChange receives the masked text plus the raw characters', () => {
    const onChange = vi.fn();
    render(<Input label="Phone" mask="+244 999 999 999" onChange={onChange} />);
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '923456789' } });
    expect(field.value).toBe('+244 923 456 789');
    expect(onChange).toHaveBeenLastCalledWith('+244 923 456 789', '923456789');
  });

  it('filters paste, keeps the caret and removes literals on Backspace', () => {
    render(<Input label="Phone" mask="(999) 999-9999" />);
    const field = screen.getByLabelText('Phone') as HTMLInputElement;

    fireEvent.change(field, { target: { value: 'abc1234567890xyz' } });
    expect(field.value).toBe('(123) 456-7890');

    field.setSelectionRange(field.value.length, field.value.length);
    fireEvent.keyDown(field, { key: 'Backspace' });
    expect(field.value).toBe('(123) 456-789');
    expect(field.selectionStart).toBe(field.value.length);
  });

  it('keeps the Input frame: label, hint, error, counter, required mark and add-ons', () => {
    render(
      <Input
        label="Phone"
        mask="(999) 999-9999"
        hint="Digits only"
        error="Incomplete"
        showCount
        maxLength={14}
        required
        addonBefore="+1"
        addonAfter="ext"
        defaultValue="123"
      />
    );
    const field = screen.getByLabelText('Phone');
    expect(field.tagName).toBe('INPUT');
    expect(field.className).toContain('fkc-input__field');
    expect(field.getAttribute('aria-describedby')).toContain(screen.getByText('Digits only').id);
    expect(field.getAttribute('aria-describedby')).toContain(screen.getByText('Incomplete').id);
    expect(screen.getByText('4/14').className).toContain('fkc-input__count');
    expect(document.querySelector('.fkc-form-field__required')?.textContent).toBe('*');
    expect(document.querySelector('.fkc-input__addon--before')?.textContent).toBe('+1');
    expect(document.querySelector('.fkc-input__addon--after')?.textContent).toBe('ext');
  });

  it('a required mask is invalid until every slot is filled', () => {
    render(<Input label="Phone" mask="(999) 999-9999" required defaultValue="123" />);
    const field = screen.getByLabelText('Phone');
    const root = document.querySelector('.fkc-input') as HTMLElement;
    expect(root.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(field, { target: { value: '1234567890' } });
    expect(root.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(field.hasAttribute('aria-invalid')).toBe(false);
  });

  it('unmask submits the raw characters from a hidden input; name reaches the visible field otherwise', () => {
    const { container, rerender } = render(
      <Input label="Phone" mask="(999) 999-9999" name="phone" defaultValue="(123) 456-7890" />
    );
    let field = screen.getByLabelText('Phone') as HTMLInputElement;
    expect(field.name).toBe('phone');
    expect(container.querySelector('.fkc-input__hidden')).toBeNull();

    rerender(
      <Input
        label="Phone"
        mask="(999) 999-9999"
        name="phone"
        unmask
        defaultValue="(123) 456-7890"
      />
    );
    field = screen.getByLabelText('Phone') as HTMLInputElement;
    const hidden = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(field.hasAttribute('name')).toBe(false);
    expect(hidden.className).toContain('fkc-input__hidden');
    expect(hidden.name).toBe('phone');
    expect(hidden.value).toBe('1234567890');
  });
});

describe('Input — multiline mode', () => {
  it('renders a textarea inside the same frame with label, rows, hint, error, add-ons and counter', () => {
    render(
      <Input
        label="Notes"
        multiline
        rows={4}
        cols={20}
        wrap="soft"
        hint="Be brief"
        error="Too long"
        addonBefore="A"
        addonAfter="B"
        showCount
        maxLength={10}
        defaultValue="abc"
      />
    );
    const field = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(field.tagName).toBe('TEXTAREA');
    expect(field.rows).toBe(4);
    expect(field.cols).toBe(20);
    expect(field.wrap).toBe('soft');
    expect(field.className).toContain('fkc-input__field');
    expect(field.className).toContain('fkc-input__field--area');
    expect(field.getAttribute('aria-describedby')).toContain(screen.getByText('Be brief').id);
    expect(field.getAttribute('aria-describedby')).toContain(screen.getByText('Too long').id);
    expect(screen.getByText('3/10').className).toContain('fkc-input__count');
    expect(document.querySelector('.fkc-input__addon--before')?.textContent).toBe('A');
    expect(document.querySelector('.fkc-input__addon--after')?.textContent).toBe('B');
  });

  it('controlled onChange receives the value and name reaches the textarea', () => {
    const onChange = vi.fn();
    render(<Input label="Notes" multiline name="notes" value="hello" onChange={onChange} />);
    const field = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(field.name).toBe('notes');
    fireEvent.change(field, { target: { value: 'hello world' } });
    expect(onChange).toHaveBeenCalledWith('hello world');
    expect(field.value).toBe('hello');
  });

  it('marks autoResize and the default no-resize; uses textarea.count from the context', () => {
    const { container } = render(
      <ForgeKCProvider texts={{ 'textarea.count': '{count} of {max}' }}>
        <Input label="Notes" multiline autoResize maxRows={8} showCount maxLength={10} value="a" onChange={() => {}} />
      </ForgeKCProvider>
    );
    const field = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(field.className).toContain('fkc-input__field--auto');
    expect(screen.getByText('1 of 10')).toBeTruthy();

    const view = render(<Input label="Plain" multiline />);
    expect((view.container.querySelector('textarea') as HTMLTextAreaElement).className).toContain(
      'fkc-input__field--no-resize'
    );
  });

  it('emits the Textarea counter state at the limit', () => {
    render(<Input label="Notes" multiline showCount maxLength={4} value="abcd" onChange={() => {}} />);
    const root = document.querySelector('.fkc-input') as HTMLElement;
    expect(root.getAttribute('data-fkc-state')).toBe('warning');
    expect(document.querySelector('.fkc-input__count')?.textContent).toBe('4/4');
  });
});

describe('Input — customization contract', () => {
  it('applies props from components.defaults.Input and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Input: { size: 'lg', placeholder: 'From config' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Input label="A" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-input')!.getAttribute('data-fkc-size')).toBe('lg');
    expect((screen.getByLabelText('A') as HTMLInputElement).placeholder).toBe('From config');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Input label="B" size="sm" placeholder="Mine" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-input')!.getAttribute('data-fkc-size')).toBe('sm');
    expect((screen.getByLabelText('B') as HTMLInputElement).placeholder).toBe('Mine');
  });

  it('puts classNames.root on the root and classNames.field on the control', () => {
    render(
      <Input
        label="A"
        className="root-class"
        classNames={{ root: 'named-root', field: 'field-class' }}
      />
    );
    const root = document.querySelector('.fkc-input') as HTMLElement;
    expect(root.className).toBe('fkc-input named-root root-class');
    expect((screen.getByLabelText('A') as HTMLInputElement).className).toBe(
      'fkc-input__field field-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    render(
      <Input label="A" unstyled className="app-input" classNames={{ field: 'app-field' }} />
    );
    const root = document.querySelector('div.app-input') as HTMLElement;
    expect(root.className).toBe('app-input');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    const field = screen.getByLabelText('A') as HTMLInputElement;
    expect(field.className).toBe('app-field');
    expect(field.className).not.toContain('fkc-input');
  });

  it('puts style and the remaining DOM props on the root, styles.field on the control', () => {
    render(
      <Input
        label="A"
        data-testid="input-root"
        style={{ width: '12rem' }}
        styles={{ field: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('input-root') as HTMLElement;
    const field = screen.getByLabelText('A') as HTMLInputElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(field.style.color).toBe('red');
    expect(field.style.width).toBe('');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Input label="A" color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-input') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-input-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-input-bg')).toBe('var(--brand-bg)');
  });
});
