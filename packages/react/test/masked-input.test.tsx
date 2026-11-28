/**
 * Spec tests — MaskedInput (spec/components/MaskedInput.md; contract: src/MaskedInput/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState, type ComponentProps } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MaskedInput } from '../src';

const PHONE = '(999) 999-9999';
const PHONE_VALUE = '(123) 456-7890';

const followsPattern = (value: string, mask: string) =>
  [...value].every((char, index) => {
    const token = mask.charAt(index);
    return token === char || token === '9' || token === 'a' || token === '*';
  });

afterEach(cleanup);

const phone = (props: Partial<ComponentProps<typeof MaskedInput>> = {}) => (
  <MaskedInput label="Phone" mask={PHONE} {...props} />
);

describe('MaskedInput — typing (behaviour 1)', () => {
  it('inserts the allowed characters at the next free slot and adds literals', () => {
    render(phone());
    const field = screen.getByLabelText('Phone') as HTMLInputElement;

    fireEvent.change(field, { target: { value: '1' } });
    expect(field.value).toBe('(1');
    expect(followsPattern(field.value, PHONE)).toBe(true);

    fireEvent.change(field, { target: { value: '(123' } });
    expect(field.value).toBe('(123');
    expect(followsPattern(field.value, PHONE)).toBe(true);

    fireEvent.change(field, { target: { value: '(123) 4' } });
    expect(field.value).toBe('(123) 4');
    expect(followsPattern(field.value, PHONE)).toBe(true);
  });

  it('rejects characters that the next slot does not accept', () => {
    render(phone());
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '(1a' } });
    expect(field.value).toBe('(1');
  });

  it('keeps the caret after the last typed character', () => {
    render(phone());
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '(12' } });
    expect(field.value).toBe('(12');
    expect(field.selectionStart).toBe(field.value.length);
    expect(field.selectionEnd).toBe(field.value.length);
  });

  it('keeps the caret after the edited digit when editing in the middle', () => {
    const ControlledPhone = () => {
      const [rawValue, setRawValue] = useState('5551234567');
      return (
        <MaskedInput
          label="Phone"
          mask={PHONE}
          value={rawValue}
          onChange={(_masked, raw) => setRawValue(raw)}
        />
      );
    };
    render(<ControlledPhone />);
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    expect(field.value).toBe('(555) 123-4567');

    // Change the 2nd digit (index 2) and leave the caret right after it (index 3).
    fireEvent.change(field, {
      target: { value: '(565) 123-4567', selectionStart: 3, selectionEnd: 3 },
    });

    expect(field.value).toBe('(565) 123-4567');
    expect(field.selectionStart).toBe(3);
    expect(field.selectionEnd).toBe(3);
    expect(field.selectionStart).not.toBe(field.value.length);
  });
});

describe('MaskedInput — paste and Backspace (behaviour 2)', () => {
  it('filters a pasted or autofilled value through the mask', () => {
    render(phone());
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'abc1234567890xyz' } });
    expect(field.value).toBe(PHONE_VALUE);
  });

  it('Backspace removes the previous allowed character and any literal before it', () => {
    render(phone({ defaultValue: PHONE_VALUE }));
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    expect(field.value).toBe(PHONE_VALUE);

    field.setSelectionRange(field.value.length, field.value.length);
    fireEvent.keyDown(field, { key: 'Backspace' });

    expect(field.value).toBe('(123) 456-789');
    expect(field.selectionStart).toBe(field.value.length);
  });

  it('Backspace across a literal removes the allowed character before it', () => {
    render(<MaskedInput label="Code" mask="99/99" defaultValue="12/34" />);
    const field = screen.getByLabelText('Code') as HTMLInputElement;
    expect(field.value).toBe('12/34');

    field.setSelectionRange(3, 3);
    fireEvent.keyDown(field, { key: 'Backspace' });

    expect(field.value).toBe('13/4');
  });
});

describe('MaskedInput — onChange and validity (behaviour 3)', () => {
  it('onChange receives the masked text and the raw characters', () => {
    const onChange = vi.fn();
    render(phone({ onChange }));
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '1234567890' } });
    expect(onChange).toHaveBeenLastCalledWith(PHONE_VALUE, '1234567890');
  });

  it('required and incomplete is invalid until the mask is complete', () => {
    render(phone({ required: true, defaultValue: '123' }));
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    const root = document.querySelector('.fkc-masked-input') as HTMLElement;

    expect(root.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(field, { target: { value: '1234567890' } });
    expect(root.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(field.hasAttribute('aria-invalid')).toBe(false);
  });

  it('error string, hint and the describedby wiring', () => {
    render(phone({ hint: 'Digits only', error: 'Phone number is incomplete' }));
    const field = screen.getByLabelText('Phone');
    const hint = screen.getByText('Digits only');
    const error = screen.getByText('Phone number is incomplete');
    expect(field.getAttribute('aria-describedby')).toContain(hint.id);
    expect(field.getAttribute('aria-describedby')).toContain(error.id);
    expect(field.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('MaskedInput — IME and autofill (behaviour 4)', () => {
  it('does not interrupt composition and formats only on compositionend', () => {
    const onChange = vi.fn();
    render(phone({ onChange }));
    const field = screen.getByLabelText('Phone') as HTMLInputElement;

    fireEvent.compositionStart(field);
    fireEvent.change(field, { target: { value: '1' } });
    expect(field.value).toBe('1');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.compositionEnd(field);
    expect(field.value).toBe('(1');
    expect(onChange).toHaveBeenLastCalledWith('(1', '1');
  });

  it('formats an autofilled value without blocking the native input event', () => {
    render(phone());
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    fireEvent.input(field, { target: { value: '351912345678' } });
    fireEvent.change(field, { target: { value: '351912345678' } });
    expect(field.value).toBe('(351) 912-3456');
  });
});

describe('MaskedInput — sizes, states and form value', () => {
  it('size, disabled and the default md attribute', () => {
    const { rerender } = render(phone());
    let root = document.querySelector('.fkc-masked-input') as HTMLElement;
    expect(root.getAttribute('data-fkc-size')).toBe('md');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(false);

    rerender(phone({ size: 'lg', disabled: true }));
    root = document.querySelector('.fkc-masked-input') as HTMLElement;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(true);
    expect((screen.getByLabelText('Phone') as HTMLInputElement).disabled).toBe(true);
  });

  it('submits the masked text by default and the raw characters with unmask', () => {
    const { container, rerender } = render(phone({ name: 'phone', defaultValue: PHONE_VALUE }));
    let field = screen.getByLabelText('Phone') as HTMLInputElement;
    expect(field.name).toBe('phone');
    expect(container.querySelector('.fkc-masked-input__hidden')).toBeNull();

    rerender(phone({ name: 'phone', defaultValue: PHONE_VALUE, unmask: true }));
    field = screen.getByLabelText('Phone') as HTMLInputElement;
    const hidden = container.querySelector('.fkc-masked-input__hidden') as HTMLInputElement;
    expect(field.hasAttribute('name')).toBe(false);
    expect(hidden.type).toBe('hidden');
    expect(hidden.name).toBe('phone');
    expect(hidden.value).toBe('1234567890');
  });
});

describe('MaskedInput — audit fixes', () => {
  it('a disabled field neither sends its raw value nor shows a required error', () => {
    const { container } = render(<MaskedInput label="Phone" mask="(999) 999" name="phone" unmask required disabled defaultValue="" />);
    const hidden = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.disabled).toBe(true);
    expect(container.querySelector('.fkc-masked-input')!.hasAttribute('data-fkc-invalid')).toBe(false);
  });
});

describe('MaskedInput — deprecated alias', () => {
  it('forwards to the mask mode of Input and keeps the legacy root and hidden classes', () => {
    const { container } = render(
      <MaskedInput label="Phone" mask="(999) 999" name="phone" unmask defaultValue="123456" />
    );
    const field = screen.getByLabelText('Phone') as HTMLInputElement;
    expect(field.className).toContain('fkc-input__field');
    expect(container.querySelector('.fkc-masked-input')).toBe(field.closest('.fkc-input'));
    expect(
      (container.querySelector('input[type="hidden"]') as HTMLInputElement).className
    ).toContain('fkc-masked-input__hidden');
  });

  it('warns once in development, no matter how many times it renders', async () => {
    vi.resetModules();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { MaskedInput: Deprecated } = await import('../src/MaskedInput');
    const view = render(<Deprecated label="Phone" mask="(999) 999" />);
    view.rerender(<Deprecated label="Phone" mask="(999) 999" size="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(' ')).toContain('deprecated');
    expect(warn.mock.calls.flat().join(' ')).toContain('<Input mask="…" />');
    warn.mockRestore();
  });
});
