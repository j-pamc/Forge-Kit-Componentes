/**
 * Shortcut wiring tests — ForgeKCProvider engine + components (T8.6)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ForgeKCProvider, Sidebar, ToastProvider, useShortcut, useToast } from '../src';

afterEach(cleanup);

function Command({ run }: { run: () => void }) {
  useShortcut({ id: 'test.run', keys: 'Mod+Shift+T', run });
  return null;
}

function ShowToast() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.info('Saved')}>
      Show
    </button>
  );
}

describe('T8.6 — provider shortcut engine', () => {
  it('registers a hook shortcut and runs it on the keyboard', () => {
    const run = vi.fn();
    render(
      <ForgeKCProvider>
        <Command run={run} />
      </ForgeKCProvider>
    );
    fireEvent.keyDown(window, { key: 'T', ctrlKey: true, shiftKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('unregisters when the consumer unmounts', () => {
    const run = vi.fn();
    const view = render(
      <ForgeKCProvider>
        <Command run={run} />
      </ForgeKCProvider>
    );
    view.rerender(<ForgeKCProvider>{null}</ForgeKCProvider>);
    fireEvent.keyDown(window, { key: 'T', ctrlKey: true, shiftKey: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('applies config overrides', () => {
    const run = vi.fn();
    render(
      <ForgeKCProvider config={{ shortcuts: { overrides: { 'test.run': ['Mod+U'] } } }}>
        <Command run={run} />
      </ForgeKCProvider>
    );
    fireEvent.keyDown(window, { key: 'T', ctrlKey: true, shiftKey: true });
    expect(run).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'u', ctrlKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('honors config.disabled', () => {
    const run = vi.fn();
    render(
      <ForgeKCProvider config={{ shortcuts: { disabled: ['test.run'] } }}>
        <Command run={run} />
      </ForgeKCProvider>
    );
    fireEvent.keyDown(window, { key: 'T', ctrlKey: true, shiftKey: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('toggles the Sidebar through the engine', () => {
    render(
      <ForgeKCProvider>
        <Sidebar items={[{ id: 'home', label: 'Home', href: '/', icon: <span>H</span> }]} />
      </ForgeKCProvider>
    );
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(window, { key: '\\', ctrlKey: true });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('focuses the toast region through the engine', () => {
    render(
      <ForgeKCProvider>
        <ToastProvider>
          <ShowToast />
        </ToastProvider>
      </ForgeKCProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    fireEvent.keyDown(document.body, { key: 'F8' });
    expect(document.activeElement).toBe(screen.getByRole('region', { name: /notifications/i }));
  });
});
