/**
 * Spec tests — Dialog in alertdialog mode (spec/components/Dialog.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { useRef, useState } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { Dialog, ForgeKCProvider, type DialogProps } from '../src';

// The former AlertDialog wrapper is gone: these cases now drive Dialog with role="alertdialog".
const AlertDialog = (props: DialogProps) => <Dialog role="alertdialog" size="sm" {...props} />;

afterEach(cleanup);

// AlertDialog is a wrapper around Dialog since T1016; the styles moved to dialog.css.
const css = () =>
  readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'dialog.css'),
    'utf8'
  );

const rule = (selector: string) => {
  const source = css();
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
};

describe('AlertDialog — naming (spec rule 1)', () => {
  it('the title names the dialog when aria-label is absent', () => {
    const { container } = render(<AlertDialog open title="Delete?" message="Sure?" />);
    const dialog = container.querySelector('dialog')!;
    const title = container.querySelector('.fkc-alert-dialog__title')!;
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(dialog.hasAttribute('aria-label')).toBe(false);
  });

  it('aria-label names the dialog instead of the always-present heading', () => {
    const { container } = render(
      <AlertDialog open title="Delete?" aria-label="Delete invoice" message="Sure?" />
    );
    const dialog = container.querySelector('dialog')!;
    expect(dialog.getAttribute('aria-label')).toBe('Delete invoice');
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false);
  });
});

describe('AlertDialog — focus on re-render (spec rule 8)', () => {
  function RerenderHarness({ message }: { message: string }) {
    const targetRef = useRef<HTMLButtonElement>(null);
    return (
      <>
        <button type="button">outside</button>
        <AlertDialog
          open
          message={
            <>
              <span>{message}</span>
              <button ref={targetRef} type="button">
                target
              </button>
            </>
          }
          initialFocus={{ current: targetRef.current }}
        />
      </>
    );
  }

  it('does not pull focus back to initialFocus when the dialog re-renders', () => {
    const { rerender } = render(<RerenderHarness message="Sure?" />);
    const outside = screen.getByRole('button', { name: 'outside' });
    outside.focus();

    rerender(<RerenderHarness message="Still sure?" />);

    expect(document.activeElement).toBe(outside);
  });
});

describe('AlertDialog — focus when the opener is gone (spec rule 9)', () => {
  function RemovedOpenerHarness() {
    const [open, setOpen] = useState(false);
    const [showOpener, setShowOpener] = useState(true);
    return (
      <>
        {showOpener ? (
          <button type="button" onClick={() => setOpen(true)}>
            open
          </button>
        ) : null}
        <button type="button" onClick={() => setShowOpener(false)}>
          remove opener
        </button>
        <AlertDialog open={open} onOpenChange={setOpen} message="Sure?" />
      </>
    );
  }

  it('focuses the document body when the opener is no longer connected', () => {
    render(<RemovedOpenerHarness />);
    const opener = screen.getByRole('button', { name: 'open' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog.hasAttribute('open')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'remove opener' }));
    expect(screen.queryByRole('button', { name: 'open' })).toBeNull();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(dialog.hasAttribute('open')).toBe(false);

    expect(document.activeElement).toBe(document.body);
  });
});

describe('AlertDialog — confirm waits for a promise (spec rule 3)', () => {
  it('closes after the promise fulfils', async () => {
    let settle!: () => void;
    const pending = new Promise<void>((resolve) => {
      settle = resolve;
    });
    const onOpenChange = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={() => pending}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onOpenChange).not.toHaveBeenCalled();

    settle();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('marks the confirm busy and disables the other actions while the promise is pending', async () => {
    let settle!: () => void;
    const pending = new Promise<void>((resolve) => {
      settle = resolve;
    });
    const onConfirm = vi.fn(() => pending);
    const onOpenChange = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const confirm = screen.getByRole('button', { name: 'Delete' });
    const cancel = screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement;
    fireEvent.click(confirm);

    await waitFor(() => expect(confirm.getAttribute('aria-busy')).toBe('true'));
    expect(confirm.hasAttribute('data-fkc-loading')).toBe(true);
    expect(cancel.disabled).toBe(true);

    // A second confirm click is ignored, and Escape cannot cancel a busy dialog.
    fireEvent.click(confirm);
    fireEvent.keyDown(container.querySelector('dialog')!, { key: 'Escape' });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog').hasAttribute('open')).toBe(true);

    settle();
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('stays open and shows the rejection message', async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error('failed')));
    const onOpenChange = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={onConfirm}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('failed'));

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete' }).hasAttribute('data-fkc-loading')).toBe(
      false
    );
  });

  it('falls back to the alertDialog.error text when the rejection has no message', async () => {
    render(
      <ForgeKCProvider texts={{ 'alertDialog.error': 'Falhou. Tente outra vez.' }}>
        <AlertDialog
          open
          message="Sure?"
          confirmLabel="Delete"
          onConfirm={() => Promise.reject('nope')}
        />
      </ForgeKCProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe('Falhou. Tente outra vez.')
    );
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });
});

describe('AlertDialog — stylesheet guarantees', () => {
  it('fullscreen fills the viewport', () => {
    const block = rule('.fkc-alert-dialog[data-fkc-size="fullscreen"][open]');
    expect(block).toContain('inline-size: 100%;');
    expect(block).toContain('block-size: 100dvh;');
    expect(block).toContain('max-block-size: 100dvh;');
    expect(block).toContain('border-radius: 0;');
  });

  it('the body scrolls and wraps long unbroken text inside the capped dialog', () => {
    const body = rule('.fkc-alert-dialog__body');
    expect(body).toContain('flex: 1 1 auto;');
    expect(body).toContain('min-block-size: 0;');
    expect(body).toContain('overflow-y: auto;');
    expect(body).toContain('overflow-wrap: anywhere;');
  });

  it('footer actions wrap instead of squeezing long translated labels', () => {
    expect(rule('.fkc-alert-dialog__footer')).toContain('flex-wrap: wrap;');
  });

  it('the border uses the stroke token, never a literal size', () => {
    const root = rule('.fkc-alert-dialog[open]');
    expect(root).toContain('border: var(--fkc-stroke-1) solid var(--fkc-color-border);');
    expect(root).not.toContain('1px');
  });

  it('the error line uses the danger text token at the small size', () => {
    const error = rule('.fkc-alert-dialog__error');
    expect(error).toContain('color: var(--fkc-color-danger-text);');
    expect(error).toContain('font-size: var(--fkc-text-sm);');
  });

  it('high contrast keeps the dialog boundary (actions come from Button)', () => {
    const source = css();
    const start = source.indexOf('@media (forced-colors: active)');
    expect(start).toBeGreaterThanOrEqual(0);
    const forced = source.slice(start);
    expect(forced).toContain('border-color: CanvasText;');
  });
});

describe('AlertDialog — customization contract', () => {
  it('fills tone from components.defaults.AlertDialog', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Dialog: { tone: 'danger' } } } }}>
        <AlertDialog open title="Confirm" message="Delete this file?" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-alert-dialog')!.getAttribute('data-fkc-tone')).toBe('danger');
  });

  it('puts classNames.title on the title part', () => {
    render(<AlertDialog open title="Delete?" message="Delete this file?" classNames={{ title: 'app-title' }} />);
    expect((document.querySelector('.fkc-alert-dialog__title') as HTMLElement).className).toContain('app-title');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and role', () => {
    render(<AlertDialog open message="Delete?" unstyled className="app-alert-dialog" />);
    const root = document.querySelector('[role="alertdialog"]') as HTMLElement;
    expect(root.className).toBe('app-alert-dialog');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(document.querySelector('.fkc-dialog')).toBeNull();
  });

  it('puts style on the root', () => {
    render(<AlertDialog open message="Delete?" style={{ marginTop: 4 }} />);
    expect((document.querySelector('.fkc-alert-dialog') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color and background into the component tokens', () => {
    render(<AlertDialog open message="Delete?" color="#fff" background="#111" />);
    const root = document.querySelector('.fkc-dialog') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-dialog-fg')).toBe('#fff');
    expect(root.style.getPropertyValue('--fkc-dialog-bg')).toBe('#111');
  });
});
