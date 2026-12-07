/**
 * Spec tests — OTPInput (spec/components/OTPInput.md; contract: src/OTPInput/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, OTPInput } from '../src';

afterEach(cleanup);

type BoxList = [
  HTMLInputElement,
  HTMLInputElement,
  HTMLInputElement,
  HTMLInputElement,
  HTMLInputElement,
  HTMLInputElement
];

const boxes = () => screen.getAllByRole('textbox') as unknown as BoxList;

describe('OTPInput — render and attributes', () => {
  it('root is a labelled group and each box is a single-character input', () => {
    render(<OTPInput label="Verification code" length={6} />);
    const group = screen.getByRole('group', { name: 'Verification code' });
    expect(group.className).toContain('fkc-otpinput');
    expect(group.getAttribute('data-fkc-size')).toBe('md');
    expect(screen.getByText('Verification code').className).toContain('fkc-otpinput__label');

    const inputs = boxes();
    expect(inputs).toHaveLength(6);
    for (const input of inputs) {
      expect(input.maxLength).toBe(1);
      expect(input.getAttribute('inputmode')).toBe('numeric');
    }
    expect(inputs[0].getAttribute('autocomplete')).toBe('one-time-code');
    expect(inputs[1].getAttribute('autocomplete')).toBe('off');
    expect(screen.getByLabelText('Digit 1 of 6')).toBe(inputs[0]);
    expect(screen.getByLabelText('Digit 6 of 6')).toBe(inputs[5]);
  });

  it('alphanumeric type uses the text input mode and accepts letters', () => {
    render(<OTPInput label="Code" type="alphanumeric" length={4} />);
    const inputs = boxes();
    expect(inputs[0].getAttribute('inputmode')).toBe('text');
    fireEvent.change(inputs[0], { target: { value: 'a' } });
    expect(inputs[0].value).toBe('a');
    expect(document.activeElement).toBe(inputs[1]);
  });

  it('sizes, mask, error and disabled reach the DOM', () => {
    const { container } = render(
      <OTPInput label="Code" size="lg" mask error="Wrong code" disabled name="code" />
    );
    const group = screen.getByRole('group', { name: 'Code' });
    expect(group.getAttribute('data-fkc-size')).toBe('lg');
    expect(group.getAttribute('data-fkc-invalid')).toBe('');
    expect(group.getAttribute('data-fkc-disabled')).toBe('');
    expect(group.getAttribute('aria-disabled')).toBe('true');

    const first = container.querySelector<HTMLInputElement>('.fkc-otpinput__box')!;
    expect(first.type).toBe('password');
    expect(first.disabled).toBe(true);
    expect(first.getAttribute('aria-invalid')).toBe('true');
    expect(first.getAttribute('aria-describedby')).toBe(
      screen.getByText('Wrong code').id
    );

    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"]')!;
    expect(hidden.name).toBe('code');
    expect(hidden.value).toBe('');
  });

  it('controlled value is reflected in the boxes', () => {
    const { rerender } = render(<OTPInput label="Code" value="12" onChange={() => {}} />);
    expect(boxes()[0].value).toBe('1');
    expect(boxes()[1].value).toBe('2');
    rerender(<OTPInput label="Code" value="34" onChange={() => {}} />);
    expect(boxes()[0].value).toBe('3');
    expect(boxes()[1].value).toBe('4');
  });
});

describe('OTPInput — keyboard and focus', () => {
  it('typing a valid character fills the box and moves to the next', () => {
    const onChange = vi.fn();
    render(<OTPInput label="Code" onChange={onChange} />);
    const inputs = boxes();
    fireEvent.change(inputs[0], { target: { value: '1' } });
    expect(inputs[0].value).toBe('1');
    expect(document.activeElement).toBe(inputs[1]);
    expect(onChange).toHaveBeenLastCalledWith('1');

    fireEvent.change(inputs[1], { target: { value: '2' } });
    expect(document.activeElement).toBe(inputs[2]);
    expect(onChange).toHaveBeenLastCalledWith('12');
  });

  it('ignores characters that the type does not allow', () => {
    const onChange = vi.fn();
    render(<OTPInput label="Code" onChange={onChange} />);
    const inputs = boxes();
    inputs[0].focus();
    fireEvent.change(inputs[0], { target: { value: 'a' } });
    expect(inputs[0].value).toBe('');
    expect(document.activeElement).toBe(inputs[0]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('Backspace on an empty box clears the previous box and focuses it', () => {
    const onChange = vi.fn();
    render(<OTPInput label="Code" defaultValue="12" onChange={onChange} />);
    const inputs = boxes();
    inputs[2].focus();
    fireEvent.keyDown(inputs[2], { key: 'Backspace' });
    expect(inputs[1].value).toBe('');
    expect(document.activeElement).toBe(inputs[1]);
    expect(onChange).toHaveBeenLastCalledWith('1');
  });

  it('ArrowLeft and ArrowRight move focus, mirrored under dir=rtl', () => {
    const { unmount } = render(<OTPInput label="Code" />);
    let inputs = boxes();
    inputs[2].focus();
    fireEvent.keyDown(inputs[2], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(inputs[1]);
    fireEvent.keyDown(inputs[1], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(inputs[2]);
    unmount();

    render(
      <div dir="rtl">
        <OTPInput label="Code" />
      </div>
    );
    inputs = boxes();
    inputs[2].focus();
    fireEvent.keyDown(inputs[2], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(inputs[1]);
    fireEvent.keyDown(inputs[1], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(inputs[2]);
  });

  it('Home and End go to the first and last box', () => {
    render(<OTPInput label="Code" length={6} />);
    const inputs = boxes();
    inputs[3].focus();
    fireEvent.keyDown(inputs[3], { key: 'Home' });
    expect(document.activeElement).toBe(inputs[0]);
    fireEvent.keyDown(inputs[0], { key: 'End' });
    expect(document.activeElement).toBe(inputs[5]);
  });

  it('IME composition does not advance focus', () => {
    const onChange = vi.fn();
    render(<OTPInput label="Code" onChange={onChange} />);
    const inputs = boxes();
    inputs[0].focus();
    fireEvent.compositionStart(inputs[0]);
    fireEvent.change(inputs[0], { target: { value: '1' } });
    expect(inputs[0].value).toBe('1');
    expect(document.activeElement).toBe(inputs[0]);
    expect(onChange).toHaveBeenLastCalledWith('1');
    fireEvent.compositionEnd(inputs[0]);
  });
});

describe('OTPInput — paste, complete and form value', () => {
  it('pasting fills from the focused box, ignoring disallowed characters', () => {
    const onChange = vi.fn();
    render(<OTPInput label="Code" onChange={onChange} />);
    const inputs = boxes();
    inputs[2].focus();
    fireEvent.paste(inputs[2], { clipboardData: { getData: () => '12ab34' } });
    expect(inputs[2].value).toBe('1');
    expect(inputs[3].value).toBe('2');
    expect(inputs[4].value).toBe('3');
    expect(inputs[5].value).toBe('4');
    expect(onChange).toHaveBeenLastCalledWith('1234');
  });

  it('onComplete runs once when every box is filled', () => {
    const onComplete = vi.fn();
    render(<OTPInput label="Code" onComplete={onComplete} />);
    const inputs = boxes();
    inputs[0].focus();
    fireEvent.paste(inputs[0], { clipboardData: { getData: () => '123456' } });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('123456');

    fireEvent.change(inputs[5], { target: { value: '7' } });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('the hidden input carries the joined value for forms', () => {
    const { container } = render(
      <OTPInput label="Code" name="code" defaultValue="123" length={6} />
    );
    const hidden = container.querySelector<HTMLInputElement>('input[type="hidden"]')!;
    expect(hidden.name).toBe('code');
    expect(hidden.value).toBe('123');
    const inputs = boxes();
    fireEvent.change(inputs[3], { target: { value: '4' } });
    expect(hidden.value).toBe('1234');
  });
});

describe('OTPInput — audit fixes', () => {
  it('does not call onComplete for a code that is already complete at mount, but does for a later change', () => {
    const onComplete = vi.fn();
    const { rerender } = render(<OTPInput label="Code" length={4} defaultValue="1234" onComplete={onComplete} />);
    expect(onComplete).not.toHaveBeenCalled();
    rerender(<OTPInput label="Code" length={4} value="12" onChange={() => {}} onComplete={onComplete} />);
    rerender(<OTPInput label="Code" length={4} value="9876" onChange={() => {}} onComplete={onComplete} />);
    expect(onComplete).toHaveBeenCalledWith('9876');
  });

  it('a disabled field does not submit its code', () => {
    const { container } = render(<OTPInput label="Code" length={4} name="otp" defaultValue="1234" disabled />);
    expect((container.querySelector('input[type="hidden"]') as HTMLInputElement).disabled).toBe(true);
  });

  it('reads the group and digit texts from the provider like the other fields', () => {
    const { unmount } = render(
      <ForgeKCProvider texts={{ 'otpInput.group': 'Código', 'otpInput.digit': 'Posição {index}' }}>
        <OTPInput length={4} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group', { name: 'Código' })).toBeTruthy();
    expect(screen.getByLabelText('Posição 1')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider locale="pt-AO">
        <OTPInput length={4} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group', { name: 'Código de uso único' })).toBeTruthy();
    expect(screen.getByLabelText('Dígito 1 de 4')).toBeTruthy();
  });

  it('marks every digit required when required is set (aria-required is not allowed on a group)', () => {
    render(<OTPInput label="Code" length={4} required />);
    expect(screen.getByRole('group', { name: 'Code' }).hasAttribute('aria-required')).toBe(false);
    for (const input of screen.getByRole('group', { name: 'Code' }).querySelectorAll('input')) {
      expect((input as HTMLInputElement).required).toBe(true);
    }
  });
});
