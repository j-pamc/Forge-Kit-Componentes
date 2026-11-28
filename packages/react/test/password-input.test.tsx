/**
 * Spec tests — PasswordInput (spec/components/PasswordInput.md; contract: src/PasswordInput/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PasswordInput, passwordStrength } from '../src';

afterEach(cleanup);

describe('PasswordInput — render and reveal toggle', () => {
  it('renders the label, a password field and a real toggle button in the tab order', () => {
    render(<PasswordInput label="Password" />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(field.className).toContain('fkc-input__field');
    expect(field.getAttribute('type')).toBe('password');
    expect(field.id).toBeTruthy();
    expect(field.id).toBe((screen.getByText('Password') as HTMLLabelElement).htmlFor);

    const button = screen.getByRole('button', { name: 'Show password' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.tabIndex).toBe(0);
  });

  it('toggles the type, aria-pressed and the accessible name', () => {
    render(<PasswordInput label="Password" />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    const button = screen.getByRole('button', { name: 'Show password' });

    fireEvent.click(button);
    expect(field.getAttribute('type')).toBe('text');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBe(button);

    fireEvent.click(button);
    expect(field.getAttribute('type')).toBe('password');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Show password' })).toBe(button);
  });

  it('wires size, name, required, disabled and the default autocomplete', () => {
    render(<PasswordInput label="Password" size="lg" name="pwd" required disabled />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    const root = document.querySelector('.fkc-password-input')!;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(true);
    expect(field.name).toBe('pwd');
    expect(field.required).toBe(true);
    expect(field.disabled).toBe(true);
    expect(field.getAttribute('autocomplete')).toBe('new-password');
  });

  it('accepts a custom autocomplete and forwards the ref', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(<PasswordInput label="Password" autoComplete="current-password" ref={ref} />);
    expect(ref.current).toBe(screen.getByLabelText('Password'));
    expect(ref.current?.getAttribute('autocomplete')).toBe('current-password');
  });
});

describe('PasswordInput — local strength score', () => {
  it('is a pure function from 0 to 4', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('password')).toBe(0);
    expect(passwordStrength('12345678')).toBe(0);
    expect(passwordStrength('abcdefgh')).toBe(1);
    expect(passwordStrength('abcdefgh1')).toBe(2);
    expect(passwordStrength('Abcdefg1')).toBe(3);
    expect(passwordStrength('Abcdefghij1!')).toBe(4);
  });

  it('rewards length and character classes monotonically', () => {
    expect(passwordStrength('abcdefghijkl')).toBeGreaterThan(passwordStrength('abcdefgh'));
    expect(passwordStrength('abcdefgh1')).toBeGreaterThan(passwordStrength('abcdefgh'));
    expect(passwordStrength('Abcdefgh1')).toBeGreaterThan(passwordStrength('abcdefgh1'));
    for (const value of ['', 'password', 'abc', 'abcdefgh', 'Abcdefgh1', 'Abcdefghij1!']) {
      const score = passwordStrength(value);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(4);
    }
  });
});

describe('PasswordInput — strength meter and polite label', () => {
  it('shows a meter and updates the value, text and live label while typing', () => {
    render(<PasswordInput label="Password" strength />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    const meter = screen.getByRole('meter');

    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('4');
    expect(meter.getAttribute('aria-valuenow')).toBe('0');
    expect(meter.getAttribute('aria-valuetext')).toBe('Very weak');

    const live = document.querySelector('.fkc-input__strength')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('Very weak');

    field.focus();
    fireEvent.change(field, { target: { value: 'abcdefgh1' } });
    expect(meter.getAttribute('aria-valuenow')).toBe('2');
    expect(meter.getAttribute('aria-valuetext')).toBe('Fair');
    expect(live.textContent).toBe('Fair');
    expect(document.querySelectorAll('.fkc-input__segment').length).toBe(5);
    expect(
      document.querySelectorAll('.fkc-input__segment[data-fkc-active]').length
    ).toBe(2);
    expect(document.activeElement).toBe(field);

    fireEvent.change(field, { target: { value: 'Abcdefghij1!' } });
    expect(meter.getAttribute('aria-valuenow')).toBe('4');
    expect(meter.getAttribute('aria-valuetext')).toBe('Strong');
    expect(live.textContent).toBe('Strong');
  });

  it('uses the strength labels from texts', () => {
    const texts = {
      show: 'Mostrar',
      hide: 'Ocultar',
      strength: ['Muito fraca', 'Fraca', 'Razoável', 'Boa', 'Forte']
    };
    render(<PasswordInput label="Senha" strength texts={texts} defaultValue="abcdefgh1" />);

    expect(screen.getByRole('button', { name: 'Mostrar' })).toBeTruthy();
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuenow')).toBe('2');
    expect(meter.getAttribute('aria-valuetext')).toBe('Razoável');
    expect(document.querySelector('.fkc-input__strength')?.textContent).toBe('Razoável');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }));
    expect(screen.getByRole('button', { name: 'Ocultar' })).toBeTruthy();
  });
});

describe('PasswordInput — minStrength and the error convention', () => {
  it('marks the field invalid below minStrength with the strength message', () => {
    const { rerender } = render(
      <PasswordInput
        label="Password"
        strength
        minStrength={3}
        value="abcdefgh1"
        onChange={() => {}}
      />
    );
    let field = screen.getByLabelText('Password') as HTMLInputElement;
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-password-input')?.hasAttribute('data-fkc-invalid')).toBe(
      true
    );
    expect(document.querySelector('.fkc-input__error')?.textContent).toBe('Fair');

    rerender(
      <PasswordInput
        label="Password"
        strength
        minStrength={3}
        value="Abcdefghij1!"
        onChange={() => {}}
      />
    );
    field = screen.getByLabelText('Password') as HTMLInputElement;
    expect(field.getAttribute('aria-invalid')).toBeNull();
    expect(document.querySelector('.fkc-password-input')?.hasAttribute('data-fkc-invalid')).toBe(
      false
    );
    expect(document.querySelector('.fkc-input__error')).toBeNull();
  });

  it('links the hint and the error through aria-describedby; errorMessage wins', () => {
    const { rerender } = render(
      <PasswordInput label="Password" hint="Use 12 characters" error="Blocked" />
    );
    let field = screen.getByLabelText('Password') as HTMLInputElement;
    const ids = field.getAttribute('aria-describedby')!.split(' ');
    expect(ids.length).toBe(2);
    expect(document.getElementById(ids[0]!)?.textContent).toBe('Use 12 characters');
    expect(document.getElementById(ids[1]!)?.textContent).toBe('Blocked');
    expect(field.getAttribute('aria-invalid')).toBe('true');

    rerender(
      <PasswordInput label="Password" hint="Use 12 characters" error errorMessage="Too short" />
    );
    field = screen.getByLabelText('Password') as HTMLInputElement;
    expect(document.querySelector('.fkc-input__error')?.textContent).toBe('Too short');
    expect(field.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('PasswordInput — the value is private', () => {
  it('never logs the value and never writes it to a data attribute', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    const secret = 'S3cret-Example!';
    render(<PasswordInput label="Password" strength defaultValue={secret} />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Another-secret-2!' } });

    const values = Array.from(document.querySelectorAll('*')).flatMap((element) =>
      Array.from(element.attributes)
        .filter((attribute) => attribute.name.startsWith('data-'))
        .map((attribute) => attribute.value)
    );
    expect(values.some((value) => value.includes(secret))).toBe(false);
    expect(values.some((value) => value.includes('Another-secret-2!'))).toBe(false);
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});

describe('PasswordInput — audit fixes', () => {
  it('a revealed password opts out of spellcheck and autocorrect, and the toggle keeps the caret in the field', () => {
    render(<PasswordInput label="Password" defaultValue="secret" />);
    const field = screen.getByLabelText('Password') as HTMLInputElement;
    const toggle = screen.getByRole('button', { name: /show/i });
    const down = fireEvent.mouseDown(toggle);
    expect(down).toBe(false); // default prevented: focus stays in the field
    fireEvent.click(toggle);
    expect(field.type).toBe('text');
    expect(field.getAttribute('spellcheck')).toBe('false');
    expect(field.getAttribute('autocapitalize')).toBe('none');
  });

  it('disabling the field hides a revealed password again', () => {
    const { rerender } = render(<PasswordInput label="Password" defaultValue="secret" />);
    fireEvent.click(screen.getByRole('button', { name: /show/i }));
    rerender(<PasswordInput label="Password" defaultValue="secret" disabled />);
    rerender(<PasswordInput label="Password" defaultValue="secret" />);
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe('password');
  });
});
