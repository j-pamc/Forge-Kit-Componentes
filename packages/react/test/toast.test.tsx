/**
 * Spec tests — Toast and its API (spec/components/Toast.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, screen, act } from '@testing-library/react';
import { ForgeKCProvider, ToastProvider, useToast, type ToastApi } from '../src';

const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
  toFake: ['setTimeout', 'clearTimeout', 'Date']
};
let toast: ToastApi;

function Harness() {
  toast = useToast();
  return (
    <button type="button" onClick={() => toast.info('Ready')}>
      push
    </button>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const region = () => document.querySelector('.fkc-toast-region') as HTMLElement;
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const show = (fn: () => unknown) => act(() => void fn());

describe('Toast — auto-close rules (spec rule 1)', () => {
  it('success closes after 5s minimum (4999 still open, 5000 gone)', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.success('Saved'));
    expect(screen.getByText('Saved')).toBeTruthy();
    advance(4999);
    expect(screen.getByText('Saved')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('success with an action stays 12s', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.success({ title: 'Deleted', action: { kind: 'undo', onClick: vi.fn() } }));
    advance(11999);
    expect(screen.getByText('Deleted')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Deleted')).toBeNull();
  });

  it('error and loading persist until dismissed', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.error('Could not save'));
    show(() => toast.loading('Uploading'));
    advance(60_000);
    expect(screen.getByText('Could not save')).toBeTruthy();
    expect(screen.getByText('Uploading')).toBeTruthy();
    show(() => toast.dismiss());
    expect(screen.queryByText('Could not save')).toBeNull();
    expect(screen.queryByText('Uploading')).toBeNull();
  });
});

describe('Toast — roles, ids and visibility (spec rules 3-5)', () => {
  it('error announces as role=alert, everything else as role=status', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.error('Boom'));
    show(() => toast.success('Yay'));
    expect(screen.getByText('Boom').closest('.fkc-toast')!.getAttribute('role')).toBe('alert');
    expect(screen.getByText('Yay').closest('.fkc-toast')!.getAttribute('role')).toBe('status');
  });

  it('the same id updates in place (no duplicates) and restarts the timer', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.show({ id: 'job', variant: 'loading', title: 'Step 1' }));
    show(() => toast.show({ id: 'job', variant: 'info', title: 'Step 2' }));
    expect(screen.queryByText('Step 1')).toBeNull();
    expect(screen.getByText('Step 2')).toBeTruthy();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    advance(4999); // the timer restarted on update
    expect(screen.getByText('Step 2')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Step 2')).toBeNull();
  });

  it('maxVisible collapses older toasts into a +N more indicator', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider maxVisible={2}>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.info('One'));
    show(() => toast.info('Two'));
    show(() => toast.info('Three'));
    expect(screen.queryByText('One')).toBeNull();
    expect(screen.getByText('Two')).toBeTruthy();
    expect(screen.getByText('Three')).toBeTruthy();
    expect(screen.getByText('+1 more')).toBeTruthy();
  });

  it('dismiss(id) removes only that toast; the close button works', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    let first = '';
    act(() => {
      first = toast.info('First');
    });
    show(() => toast.info('Second'));
    show(() => toast.dismiss(first));
    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Second')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Second')).toBeNull();
  });
});

describe('Toast — pause, focus and keys (spec rules 2, 6, 7)', () => {
  it('timers pause on hover and resume on leave', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.success('Saved'));
    advance(2000);
    fireEvent.pointerEnter(region());
    advance(10_000); // hovering must not consume the countdown
    expect(screen.getByText('Saved')).toBeTruthy();
    fireEvent.pointerLeave(region());
    advance(2999);
    expect(screen.getByText('Saved')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('timers pause while the region has focus and resume on blur', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.success('Saved'));
    advance(1000);
    act(() => region().focus());
    advance(9000);
    expect(screen.getByText('Saved')).toBeTruthy();
    act(() => (document.activeElement as HTMLElement)?.blur());
    advance(3999);
    expect(screen.getByText('Saved')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('F8 focuses the region; Escape inside it dismisses everything', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.info('One'));
    show(() => toast.error('Two'));
    fireEvent.keyDown(document.body, { key: 'F8' });
    expect(document.activeElement).toBe(region());
    fireEvent.keyDown(region(), { key: 'Escape' });
    expect(screen.queryByText('One')).toBeNull();
    expect(screen.queryByText('Two')).toBeNull();
  });

  it('the region carries position and gap from the provider', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider position="top-center" gap={12}>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.info('Hi'));
    expect(region().getAttribute('data-fkc-position')).toBe('top-center');
    expect(region().style.gap).toBe('12px');
  });
});

describe('Toast — promise and action labels (spec rules 8-10)', () => {
  it('promise: loading first, then success on the same id; resolves with the value', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    let result: number | undefined;
    show(() => {
      void toast
        .promise(Promise.resolve(42), {
          loading: 'Working…',
          success: (value) => `Got ${value}`,
          error: () => 'Failed'
        })
        .then((value) => {
          result = value;
        });
    });
    expect(screen.getByText('Working…')).toBeTruthy();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByText('Working…')).toBeNull();
    expect(screen.getByText('Got 42')).toBeTruthy();
    expect(result).toBe(42);
  });

  it('promise: rejection lands as an error toast and keeps rejecting', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    let failed: string | undefined;
    show(() => {
      void toast.promise(Promise.reject(new Error('nope')), {
        loading: 'Working…',
        success: () => 'ok',
        error: (error: unknown) => (error as Error).message
      }).catch((error: unknown) => {
        failed = (error as Error).message;
      });
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText('nope').closest('.fkc-toast')!.getAttribute('role')).toBe('alert');
    expect(failed).toBe('nope');
  });

  it('action labels come from the context texts (i18n)', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ForgeKCProvider texts={{ 'toast.undo': 'Desfazer', 'toast.close': 'Fechar' }}>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </ForgeKCProvider>
    );
    show(() => toast.success({ title: 'Deleted', action: { kind: 'undo', onClick: vi.fn() } }));
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });
});

describe('ToastProvider — audit fixes', () => {
  it('a promise that settles after the provider unmounted shows nothing and does not throw', async () => {
    let resolve: (value: number) => void = () => {};
    const pending = new Promise<number>((done) => (resolve = done));
    const view = render(
      <ForgeKCProvider>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </ForgeKCProvider>
    );
    act(() => {
      void toast.promise(pending, { loading: 'Saving', success: () => 'Saved', error: () => 'Failed' });
    });
    view.unmount();
    resolve(1);
    await pending;
    expect(document.querySelector('.fkc-toast-region')).toBeNull();
  });

  it('hover and focus pause independently: leaving with the pointer resumes only without focus', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.success('Saved'));
    advance(1000);
    fireEvent.pointerEnter(region());
    act(() => region().focus());
    fireEvent.pointerLeave(region());
    advance(10_000);
    expect(screen.getByText('Saved')).toBeTruthy();
    act(() => (document.activeElement as HTMLElement)?.blur());
    advance(3999);
    expect(screen.getByText('Saved')).toBeTruthy();
    advance(1);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('closing a focused toast moves focus to the next toast, then to the previous element', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <div>
        <button type="button">Outside</button>
        <ToastProvider>
          <Harness />
        </ToastProvider>
      </div>
    );
    show(() => toast.error('First'));
    show(() => toast.error('Second'));
    const [firstClose, secondClose] = screen.getAllByRole('button', { name: 'Close' });
    firstClose!.focus();
    fireEvent.click(firstClose!);
    const secondToast = screen.getByText('Second').closest('.fkc-toast');
    expect(document.activeElement).toBe(secondToast);

    const outside = screen.getByRole('button', { name: 'Outside' });
    outside.focus();
    secondClose!.focus();
    fireEvent.click(secondClose!);
    expect(document.activeElement).toBe(outside);
  });

  it('css: the region has a viewport height cap and the more indicator', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'toast.css'),
      'utf8'
    );
    expect(css).toContain('max-block-size: calc(100dvh - 2rem)');
    expect(css).toContain('.fkc-toast__more');
  });
});

describe('Toast — shared CloseButton', () => {
  it('renders the internal close control at md and dismisses by click and keyboard', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ToastProvider>
        <Harness />
      </ToastProvider>
    );
    show(() => toast.info('Dismiss me'));
    const close = screen.getByRole('button', { name: 'Close' }) as HTMLButtonElement;
    expect(close.className).toContain('fkc-close-button');
    expect(close.className).toContain('fkc-toast__close');
    expect(close.getAttribute('data-fkc-size')).toBe('md');

    fireEvent.click(close);
    expect(screen.queryByText('Dismiss me')).toBeNull();

    show(() => toast.info('Keyboard'));
    fireEvent.keyDown(region(), { key: 'Escape' });
    expect(screen.queryByText('Keyboard')).toBeNull();
  });
});

describe('Toast — customization contract', () => {
  it('fills position from components.defaults.Toast', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(
      <ForgeKCProvider config={{ components: { defaults: { Toast: { position: 'top-center' } } } }}>
        <ToastProvider><Harness /></ToastProvider>
      </ForgeKCProvider>
    );
    show(() => toast.info('Ready'));
    expect(region().getAttribute('data-fkc-position')).toBe('top-center');
  });

  it('puts classNames.title on the toast title', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(<ToastProvider classNames={{ title: 'app-title' }}><Harness /></ToastProvider>);
    show(() => toast.info({ title: 'Saved' }));
    expect(screen.getByText('Saved').className).toBe('fkc-toast__title app-title');
  });

  it('unstyled removes the fkc-* classes but keeps the live region', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(<ToastProvider unstyled className="app-toast"><Harness /></ToastProvider>);
    show(() => toast.info({ title: 'Saved' }));
    const liveRegion = document.querySelector('[role="region"]') as HTMLElement;
    expect(liveRegion.className).toBe('');
    expect(liveRegion.getAttribute('aria-label')).toBe('Notifications');
    expect(document.querySelector('.fkc-toast')).toBeNull();
    expect((document.querySelector('[data-fkc-toast-id]') as HTMLElement).className).toBe('app-toast');
  });

  it('puts style on the root toast', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(<ToastProvider style={{ marginTop: 4 }}><Harness /></ToastProvider>);
    show(() => toast.info({ title: 'Saved' }));
    expect((screen.getByText('Saved').closest('.fkc-toast') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color and background into the component tokens', () => {
    vi.useFakeTimers(FAKE_TIMERS);
    render(<ToastProvider color="#fff" background="#000"><Harness /></ToastProvider>);
    show(() => toast.info({ title: 'Saved' }));
    const card = screen.getByText('Saved').closest('.fkc-toast') as HTMLElement;
    expect(card.style.getPropertyValue('--fkc-toast-fg')).toBe('#fff');
    expect(card.style.getPropertyValue('--fkc-toast-bg')).toBe('#000');
  });
});
