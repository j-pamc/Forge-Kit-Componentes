/**
 * Customization contract — OTPInput.
 * The behaviour tests live in otpinput.test.tsx; this file covers the shared surfaces.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ForgeKCProvider, OTPInput } from '../src';

afterEach(cleanup);

describe('OTPInput — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { OTPInput: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <OTPInput />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <OTPInput size="sm" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.box on a box and styles.boxes on the boxes wrapper', () => {
    const { container } = render(
      <OTPInput
        classNames={{ box: 'named-box' }}
        styles={{ boxes: { gap: '2px' } }}
      />
    );
    expect((container.querySelector('input.fkc-otpinput__box') as HTMLElement).className).toBe(
      'fkc-otpinput__box named-box'
    );
    expect((container.querySelector('.fkc-otpinput__boxes') as HTMLElement).style.gap).toBe('2px');
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    render(<OTPInput unstyled className="app-otp" />);
    const root = screen.getByRole('group');
    expect(root.className).toBe('app-otp');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(document.querySelector('.fkc-otpinput__boxes')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    render(<OTPInput data-testid="otp-root" style={{ width: '12rem' }} />);
    const root = screen.getByTestId('otp-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-otpinput');
  });
});
