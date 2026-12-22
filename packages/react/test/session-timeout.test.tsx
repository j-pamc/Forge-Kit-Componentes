/**
 * Spec tests — SessionTimeout (spec/components/SessionTimeout.md; contract: src/SessionTimeout/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { ForgeKCProvider, SessionTimeout } from '../src';

const TIMEOUT_MINUTES = 30;
const WARN_MINUTES = 2;
const OPEN_MS = (TIMEOUT_MINUTES - WARN_MINUTES) * 60 * 1000;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

const openWarning = () => advance(OPEN_MS);

describe('SessionTimeout — inactivity timer (spec rule 1)', () => {
  for (const type of ['pointerDown', 'keyDown', 'scroll', 'touchStart'] as const) {
    it(`${type} activity resets the timer while the warning is not shown`, () => {
      vi.useFakeTimers();
      render(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);

      advance(20 * 60 * 1000);
      expect(screen.queryByRole('alertdialog')).toBeNull();

      fireEvent[type](window);
      advance(20 * 60 * 1000);
      expect(screen.queryByRole('alertdialog')).toBeNull(); // 40 min elapsed, 20 since the reset

      advance(8 * 60 * 1000);
      expect(screen.getByRole('alertdialog')).toBeTruthy();
    });
  }

  it('clears the timer on unmount', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    const { unmount } = render(
      <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} onExpire={onExpire} />
    );
    unmount();
    advance(60 * 60 * 1000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onExpire).not.toHaveBeenCalled();
  });

  it('runs only while active and clears when it becomes false', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} active={false} />
    );
    advance(60 * 60 * 1000);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    rerender(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);
    openWarning();
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    rerender(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} active={false} />);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('SessionTimeout — warning and countdown (spec rule 2)', () => {
  it('opens an alertdialog at timeout minus warn with an mm:ss countdown every second', () => {
    vi.useFakeTimers();
    render(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);

    advance(OPEN_MS - 1000);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    advance(1000);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText('02:00')).toBeTruthy();

    advance(1000);
    expect(screen.getByText('01:59')).toBeTruthy();
    advance(1000);
    expect(screen.getByText('01:58')).toBeTruthy();
  });

  it('announces politely only every 30 seconds and at 10 seconds', () => {
    vi.useFakeTimers();
    render(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);
    openWarning();

    const live = screen.getByRole('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.textContent).toBe('Session expires in 02:00');

    advance(1000);
    expect(live.textContent).toBe('Session expires in 02:00'); // not on every tick

    advance(29 * 1000); // 01:30
    expect(live.textContent).toBe('Session expires in 01:30');

    advance(59 * 1000); // 00:31, last milestone was 01:00
    expect(live.textContent).toBe('Session expires in 01:00');

    advance(21 * 1000); // 00:10
    expect(live.textContent).toBe('Session expires in 00:10');

    advance(1000); // 00:09
    expect(live.textContent).toBe('Session expires in 00:10');
  });

  it('still announces 00:00 after the dialog closes', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    render(
      <SessionTimeout
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        onExpire={onExpire}
      />
    );
    openWarning();
    advance(120 * 1000);

    expect(screen.queryByRole('alertdialog')).toBeNull();
    const live = screen.getByRole('status');
    expect(live.isConnected).toBe(true);
    expect(live.textContent).toBe('Session expires in 00:00');
    expect(onExpire).toHaveBeenCalledTimes(1);
  });
});

describe('SessionTimeout — extend and expiry (spec rule 3)', () => {
  it('Stay signed in calls onExtend, closes and restarts the timer', () => {
    vi.useFakeTimers();
    const onExtend = vi.fn();
    render(
      <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} onExtend={onExtend} />
    );
    openWarning();

    fireEvent.click(screen.getByRole('button', { name: 'Stay signed in' }));
    expect(onExtend).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    advance(OPEN_MS - 1000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    advance(1000);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('calls onExpire once at zero and closes the dialog', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    render(
      <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} onExpire={onExpire} />
    );
    openWarning();
    expect(onExpire).not.toHaveBeenCalled();

    advance(120 * 1000);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    advance(60 * 1000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('Sign out ends the session through onExpire and closes the dialog', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    render(
      <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} onExpire={onExpire} />
    );
    openWarning();

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('SessionTimeout — texts and focus (spec rule 4)', () => {
  it('uses the registry defaults and focuses Stay signed in', () => {
    vi.useFakeTimers();
    render(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);
    openWarning();

    expect(screen.getByRole('alertdialog', { name: 'Session expiring' })).toBeTruthy();
    expect(screen.getByText('You will be signed out in')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Stay signed in' }));
  });

  it('texts by prop and by the provider context', () => {
    vi.useFakeTimers();
    const { unmount } = render(
      <SessionTimeout
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        texts={{ title: 'Heads up', message: 'Time left', extend: 'Keep me', signOut: 'Leave' }}
      />
    );
    openWarning();
    expect(screen.getByRole('alertdialog', { name: 'Heads up' })).toBeTruthy();
    expect(screen.getByText('Time left')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Keep me' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Leave' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'sessionTimeout.extend': 'From provider' }}>
        <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />
      </ForgeKCProvider>
    );
    openWarning();
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
  });
});

describe('SessionTimeout — audit fixes', () => {
  it('announces the last second (00:00) at the final tick', () => {
    vi.useFakeTimers();
    render(<SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />);
    openWarning();
    advance(WARN_MINUTES * 60 * 1000 - 1000);
    const live = () => Array.from(document.querySelectorAll('[aria-live]')).map((n) => n.textContent ?? '').join('|');
    const before = live();
    advance(1000);
    expect(live()).not.toBe(before);
  });

  it('forwards ref, style and rest to the root wrapper', () => {
    vi.useFakeTimers();
    const ref = createRef<HTMLDivElement>();
    render(
      <SessionTimeout
        ref={ref}
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        data-testid="session-root"
        style={{ marginTop: 2 }}
        className="app-session"
      />
    );
    const root = screen.getByTestId('session-root');
    expect(root).toBe(ref.current);
    expect(root.className).toContain('app-session');
    expect(root.style.marginTop).toBe('2px');
  });
});

describe('SessionTimeout — customization contract', () => {
  it('applies config.components.defaults.SessionTimeout and lets a direct prop win', () => {
    vi.useFakeTimers();
    const config = { components: { defaults: { SessionTimeout: { active: false } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <SessionTimeout timeoutMinutes={TIMEOUT_MINUTES} warnMinutes={WARN_MINUTES} />
      </ForgeKCProvider>
    );
    advance(60 * 60 * 1000);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <SessionTimeout
          timeoutMinutes={TIMEOUT_MINUTES}
          warnMinutes={WARN_MINUTES}
          active
        />
      </ForgeKCProvider>
    );
    openWarning();
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('puts classNames.message on the message part when the warning is open', () => {
    vi.useFakeTimers();
    render(
      <SessionTimeout
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        classNames={{ message: 'my-message' }}
      />
    );
    openWarning();
    const message = document.querySelector('.fkc-session-timeout__message') as HTMLElement;
    expect(message.className).toContain('my-message');
    expect(message.className).toContain('fkc-session-timeout__message');
  });

  it('unstyled drops the base class but keeps consumer className, data-* and ARIA', () => {
    render(
      <SessionTimeout
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        unstyled
        className="app-session"
        aria-label="root label"
        data-testid="session-root"
      />
    );
    const root = screen.getByTestId('session-root');
    expect(root.className).toBe('app-session');
    expect(root.getAttribute('aria-label')).toBe('root label');
    expect(root.getAttribute('data-testid')).toBe('session-root');
  });

  it('puts style on the root element', () => {
    render(
      <SessionTimeout
        timeoutMinutes={TIMEOUT_MINUTES}
        warnMinutes={WARN_MINUTES}
        style={{ marginTop: 4 }}
        data-testid="session-root"
      />
    );
    const root = screen.getByTestId('session-root') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
