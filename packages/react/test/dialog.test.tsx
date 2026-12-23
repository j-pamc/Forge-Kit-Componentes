/**
 * Spec tests — Dialog and AlertDialog (spec/components/Dialog.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { createRef, useRef, useState } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { DialogProvider, useDialog, ForgeKCProvider, Dialog, Popover, Button, ConfirmProvider, useConfirm, type DialogProps } from '../src';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const isOpen = (element: HTMLElement | null) => Boolean(element && element.hasAttribute('open'));

function DialogHarness({
  dirty = false,
  onOpenChange
}: {
  dirty?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        open
      </button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          onOpenChange?.(next);
        }}
        title="Edit item"
        size="lg"
        scrollBehavior="outside"
        dirty={dirty}
        initialFocus={inputRef}
        footer={<button type="button">Save</button>}
      >
        <input ref={inputRef} aria-label="Name" />
      </Dialog>
    </>
  );
}

describe('Dialog (spec sections 2-4)', () => {
  it('renders a closed native dialog with role, labels and style attributes', () => {
    const { container } = render(<Dialog title="Edit item">Body</Dialog>);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.className).toContain('fkc-dialog');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(isOpen(dialog)).toBe(false);
    const title = container.querySelector('.fkc-dialog__title')!;
    expect(title.textContent).toBe('Edit item');
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(dialog.getAttribute('data-fkc-size')).toBe('md');
    expect(dialog.getAttribute('data-fkc-scroll')).toBe('inside');
    expect(container.querySelector('.fkc-dialog__body')!.textContent).toBe('Body');
    expect(container.querySelector('.fkc-dialog__footer')).toBeNull(); // no footer prop
  });

  it('marks the page outside a modal inert when the native top layer is unavailable', () => {
    const { rerender } = render(
      <div>
        <button>Outside</button>
        <Dialog open title="T">
          B
        </Dialog>
      </div>
    );
    expect(screen.getByRole('button', { name: 'Outside' }).hasAttribute('inert')).toBe(true);

    rerender(
      <div>
        <button>Outside</button>
        <Dialog open modal={false} title="T">
          B
        </Dialog>
      </div>
    );
    expect(screen.getByRole('button', { name: 'Outside' }).hasAttribute('inert')).toBe(false);

    rerender(
      <div>
        <button>Outside</button>
        <Dialog open title="T">
          B
        </Dialog>
      </div>
    );
    expect(screen.getByRole('button', { name: 'Outside' }).hasAttribute('inert')).toBe(true);

    rerender(
      <div>
        <button>Outside</button>
        <Dialog open={false} title="T">
          B
        </Dialog>
      </div>
    );
    expect(screen.getByRole('button', { name: 'Outside' }).hasAttribute('inert')).toBe(false);
  });

  it('forwards the dialog element through ref', () => {
    const ref = createRef<HTMLDialogElement>();
    render(
      <Dialog open title="T" ref={ref}>
        B
      </Dialog>
    );
    expect(ref.current).toBeInstanceOf(HTMLDialogElement);
    expect(ref.current?.className).toContain('fkc-dialog');
  });

  it('keeps consumer aria-describedby and aria-labelledby ids', () => {
    const { container } = render(
      <Dialog
        title="Edit item"
        aria-describedby="external-help"
        aria-labelledby="external-title"
      >
        Body
      </Dialog>
    );
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    const title = container.querySelector('.fkc-dialog__title')!;
    expect(dialog.getAttribute('aria-describedby')).toBe('external-help');
    const labelledBy = dialog.getAttribute('aria-labelledby')!.split(' ');
    expect(labelledBy).toContain('external-title');
    expect(labelledBy).toContain(title.id);
  });

  it('open modalises the element (showModal or the open-attribute fallback)', () => {
    const { container, rerender } = render(<Dialog open title="T">B</Dialog>);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    expect(isOpen(dialog)).toBe(true);
    rerender(<Dialog open={false} title="T">B</Dialog>);
    expect(isOpen(dialog)).toBe(false);
  });

  it('maps size and scrollBehavior to attributes; footer slot renders', () => {
    const { container } = render(
      <Dialog open title="T" size="fullscreen" scrollBehavior="outside" footer={<span>acts</span>}>
        B
      </Dialog>
    );
    const dialog = container.querySelector('dialog')!;
    expect(dialog.getAttribute('data-fkc-size')).toBe('fullscreen');
    expect(dialog.getAttribute('data-fkc-scroll')).toBe('outside');
    expect(container.querySelector('.fkc-dialog__footer')!.textContent).toBe('acts');
  });

  it('close button carries dialog.close and closes through onOpenChange', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog open onOpenChange={onOpenChange} title="T">
        B
      </Dialog>
    );
    const close = container.querySelector('.fkc-dialog__close') as HTMLButtonElement;
    expect(close.getAttribute('aria-label')).toBe('Close');
    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false); // controlled: the parent decides
  });

  it('Escape closes through the layer stack (top layer only)', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog open onOpenChange={onOpenChange} title="T">
        B
      </Dialog>
    );
    fireEvent.keyDown(container.querySelector('dialog')!, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('a Popover opened inside the dialog closes first and portals into the dialog (A14)', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog open onOpenChange={onOpenChange} title="T">
        <Popover trigger={<Button>more</Button>}>panel content</Popover>
      </Dialog>
    );
    const dialog = container.querySelector('dialog')!;
    fireEvent.click(screen.getByRole('button', { name: 'more' }));
    const popover = document.querySelector('.fkc-popover') as HTMLElement;
    expect(popover).toBeTruthy();
    expect(dialog.contains(popover)).toBe(true); // inside the dialog, not in body
    fireEvent.keyDown(popover, { key: 'Escape' });
    expect(document.querySelector('.fkc-popover')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled(); // the dialog stays open
    expect(isOpen(dialog)).toBe(true);
  });

  it('dirty: a close request shows the confirm prompt instead of closing', () => {
    const onOpenChange = vi.fn();
    const { container } = render(<DialogHarness dirty onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    const dialog = container.querySelector('dialog')!;
    expect(isOpen(dialog)).toBe(true);

    fireEvent.click(container.querySelector('.fkc-dialog__close')!);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(isOpen(dialog)).toBe(true);
    expect(dialog.getAttribute('data-fkc-state')).toBe('confirming');
    expect(screen.getByText('Discard changes?')).toBeTruthy();
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    // cancel keeps the dialog open
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(isOpen(dialog)).toBe(true);
    expect(dialog.hasAttribute('data-fkc-state')).toBe(false);

    // asking again and confirming closes it
    fireEvent.click(container.querySelector('.fkc-dialog__close')!);
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(isOpen(dialog)).toBe(false);
  });

  it('dirty: Escape on the prompt cancels the prompt, not the dialog', () => {
    const onOpenChange = vi.fn();
    const { container } = render(<DialogHarness dirty onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    fireEvent.click(container.querySelector('.fkc-dialog__close')!);
    const prompt = screen.getByRole('alertdialog');
    fireEvent.keyDown(prompt, { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(isOpen(container.querySelector('dialog'))).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('initialFocus is focused after opening; returnFocus after closing', () => {
    function FocusHarness() {
      const [open, setOpen] = useState(false);
      const initial = useRef<HTMLInputElement>(null);
      const back = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={back} type="button">
            back
          </button>
          <button type="button" onClick={() => setOpen(true)}>
            open
          </button>
          <Dialog
            open={open}
            onOpenChange={setOpen}
            title="T"
            initialFocus={initial}
            returnFocus={back}
          >
            <input ref={initial} aria-label="field" />
          </Dialog>
        </>
      );
    }
    render(<FocusHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'field' }));
    fireEvent.click(document.querySelector('.fkc-dialog__close')!);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'back' }));
  });

  it('footer actions behave like a toolbar: arrows skip disabled buttons', () => {
    render(
      <Dialog
        open
        title="T"
        footer={
          <>
            <button type="button">First</button>
            <button type="button" disabled>
              Middle
            </button>
            <button type="button">Last</button>
          </>
        }
      >
        B
      </Dialog>
    );
    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });

    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(last); // the disabled Middle is skipped
    fireEvent.keyDown(last, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(first);
  });

  it('Home and End jump to the first and last footer action', () => {
    render(
      <Dialog
        open
        title="T"
        footer={
          <>
            <button type="button">First</button>
            <button type="button">Middle</button>
            <button type="button">Last</button>
          </>
        }
      >
        B
      </Dialog>
    );
    const first = screen.getByRole('button', { name: 'First' });
    const middle = screen.getByRole('button', { name: 'Middle' });
    const last = screen.getByRole('button', { name: 'Last' });

    middle.focus();
    fireEvent.keyDown(middle, { key: 'Home' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'End' });
    expect(document.activeElement).toBe(last);
  });

  it('under dir="rtl" ArrowLeft moves forward through the footer', () => {
    render(
      <div dir="rtl">
        <Dialog
          open
          title="T"
          footer={
            <>
              <button type="button">First</button>
              <button type="button">Last</button>
            </>
          }
        >
          B
        </Dialog>
      </div>
    );
    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });

    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' }); // forward under RTL
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(last, { key: 'ArrowRight' }); // backward under RTL
    expect(document.activeElement).toBe(first);
  });

  it('arrows inside a body text field do not move focus to the footer', () => {
    render(
      <Dialog open title="T" footer={<button type="button">Save</button>}>
        <input aria-label="Name" />
      </Dialog>
    );
    const input = screen.getByRole('textbox', { name: 'Name' });
    const save = screen.getByRole('button', { name: 'Save' });

    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    fireEvent.keyDown(input, { key: 'Home' });
    fireEvent.keyDown(input, { key: 'End' });
    expect(document.activeElement).toBe(input);
    expect(document.activeElement).not.toBe(save);
  });
});

describe('confirm API (spec rules 3 and 9)', () => {
  it('resolves true on confirm and false on cancel/Escape', async () => {
    function Harness() {
      const confirm = useConfirm();
      const [result, setResult] = useState<string>('—');
      return (
        <>
          <button
            type="button"
            onClick={() => confirm({ message: 'Delete everything?' }).then((ok) => setResult(ok ? 'yes' : 'no'))}
          >
            ask
          </button>
          <output>{result}</output>
        </>
      );
    }
    render(
      <ConfirmProvider>
        <Harness />
      </ConfirmProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'ask' }));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText('Delete everything?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(screen.queryByText('yes')).toBeTruthy());
    expect(screen.queryByRole('alertdialog')).toBeNull();

    // second round: Escape cancels
    fireEvent.click(screen.getByRole('button', { name: 'ask' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('no')).toBeTruthy());
  });

  it('without a provider it fails loud in development and resolves false', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Bare() {
      const confirm = useConfirm();
      const [value, setValue] = useState<string>('—');
      return (
        <button type="button" onClick={() => confirm({ message: 'x' }).then((ok) => setValue(ok ? 't' : 'f'))}>
          bare{value}
        </button>
      );
    }
    render(<Bare />);
    fireEvent.click(screen.getByRole('button'));
    const output = spy.mock.calls.flat().join(' ');
    expect(output).toContain('[ForgeKC] useConfirm requires a ConfirmProvider.');
    await waitFor(() => expect(screen.getByRole('button').textContent).toContain('f'));
    spy.mockRestore();
  });
});

const AlertDialog = (props: DialogProps) => <Dialog role="alertdialog" size="sm" {...props} />;

describe('AlertDialog mode (spec sections 3-4)', () => {
  it('renders role=alertdialog with label, description and tone/action attributes', () => {
    const { container } = render(
      <AlertDialog
        open
        title="Delete?"
        message="This cannot be undone."
        confirmLabel="Delete"
        tone="danger"
      />
    );
    const alert = container.querySelector('dialog') as HTMLDialogElement;
    expect(alert.getAttribute('role')).toBe('alertdialog');
    expect(alert.className).toContain('fkc-alert-dialog');
    expect(alert.getAttribute('aria-modal')).toBe('true');
    const title = container.querySelector('.fkc-alert-dialog__title')!;
    const body = container.querySelector('.fkc-alert-dialog__body')!;
    expect(alert.getAttribute('aria-labelledby')).toBe(title.id);
    expect(alert.getAttribute('aria-describedby')).toBe(body.id);
    expect(alert.getAttribute('data-fkc-tone')).toBe('danger');
    expect(isOpen(alert)).toBe(true);
    expect(screen.getByRole('button', { name: 'Delete' }).getAttribute('data-fkc-action')).toBe(
      'confirm'
    );
    expect(screen.getByRole('button', { name: 'Cancel' }).getAttribute('data-fkc-action')).toBe(
      'cancel'
    );
  });

  it('initial focus lands on the safe (cancel) button by default', () => {
    render(
      <AlertDialog open title="Delete?" message="Sure?" onConfirm={() => {}} onCancel={() => {}} />
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('confirm and cancel buttons fire their handlers and close', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        title="Delete?"
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('Escape cancels (APG alertdialog): onCancel + close', () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    const { container } = render(
      <AlertDialog open onOpenChange={onOpenChange} message="Sure?" onCancel={onCancel} />
    );
    fireEvent.keyDown(container.querySelector('dialog')!, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('default title and labels come from the context texts (i18n)', () => {
    render(
      <ForgeKCProvider
        texts={{
          'confirm.title': 'Tem a certeza?',
          'confirm.ok': 'OK',
          'confirm.cancel': 'Cancelar'
        }}
      >
        <AlertDialog open message="Apagar?" />
      </ForgeKCProvider>
    );
    expect(screen.getByText('Tem a certeza?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'OK' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  });
});

describe('Dialog — audit fixes', () => {
  it('a parent that closes the dialog directly does not reopen it with the prompt up', () => {
    const { rerender } = render(
      <Dialog open dirty title="Edit" onOpenChange={() => {}}>
        body
      </Dialog>
    );
    const dialog = () => document.querySelector('dialog') as HTMLElement;
    fireEvent.keyDown(dialog(), { key: 'Escape' });
    rerender(
      <Dialog open={false} dirty title="Edit" onOpenChange={() => {}}>
        body
      </Dialog>
    );
    rerender(
      <Dialog open dirty title="Edit" onOpenChange={() => {}}>
        body
      </Dialog>
    );
    expect(dialog().getAttribute('data-fkc-state')).not.toBe('confirming');
  });

  it('styles: tokens only, reduced motion, wrapping footer, scroll containment, forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'dialog.css'), 'utf8');
    expect(css).not.toMatch(/6px|1px/);
    expect(css).toContain('overscroll-behavior: contain');
    expect(css).toMatch(/\.fkc-dialog__footer \{[^}]*flex-wrap: wrap/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('.fkc-dialog[data-fkc-state="confirming"] .fkc-dialog__footer');
  });
});

describe('DialogProvider — audit fixes', () => {
  function Launcher({ onDone }: { onDone: (value: unknown) => void }) {
    const dialog = useDialog();
    return (
      <button
        onClick={async () => {
          onDone(await dialog.open({ title: 'Pick', content: (api) => <button onClick={() => api.close('x')}>Choose</button> }));
        }}
      >
        launch
      </button>
    );
  }

  it('returns focus to the control that launched the dialog', async () => {
    const onDone = vi.fn();
    render(
      <DialogProvider>
        <Launcher onDone={onDone} />
      </DialogProvider>
    );
    const launch = screen.getByText('launch');
    launch.focus();
    fireEvent.click(launch);
    fireEvent.click(await screen.findByText('Choose'));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith('x'));
    await waitFor(() => expect(document.activeElement).toBe(launch));
  });

  it('settles pending dialogs with undefined when the provider unmounts', async () => {
    const onDone = vi.fn();
    const { unmount } = render(
      <DialogProvider>
        <Launcher onDone={onDone} />
      </DialogProvider>
    );
    fireEvent.click(screen.getByText('launch'));
    await screen.findByText('Choose');
    unmount();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(undefined));
  });
});

describe('Dialog — placement (merged Drawer, T1016)', () => {
  it('maps placement to the drawer classes, side attributes and parts', () => {
    for (const placement of ['start', 'end', 'top', 'bottom'] as const) {
      const { container, unmount } = render(
        <Dialog open title="Filters" placement={placement}>
          body text
        </Dialog>
      );
      const dialog = container.querySelector('dialog') as HTMLElement;
      expect(dialog.className).toContain('fkc-drawer');
      expect(dialog.getAttribute('data-fkc-placement')).toBe(placement);
      expect(dialog.getAttribute('data-fkc-side')).toBe(placement);
      expect(dialog.getAttribute('role')).toBe('dialog');
      expect(container.querySelector('.fkc-drawer__title')!.textContent).toBe('Filters');
      expect(container.querySelector('.fkc-drawer__body')!.textContent).toBe('body text');
      expect(container.querySelector('.fkc-drawer__close')).toBeTruthy();
      unmount();
    }

    const { container } = render(
      <Dialog open title="Edit">
        body
      </Dialog>
    );
    const center = container.querySelector('dialog') as HTMLElement;
    expect(center.getAttribute('data-fkc-placement')).toBe('center');
    expect(center.hasAttribute('data-fkc-side')).toBe(false);
    expect(center.className).not.toContain('fkc-drawer');
  });

  it('keeps the drawer size table and resizable separator inside Dialog', () => {
    const { container } = render(
      <Dialog open title="Filters" placement="start" size="lg" resizable persist="filters" />
    );
    const dialog = container.querySelector('dialog') as HTMLElement;
    const separator = container.querySelector('.fkc-drawer__separator')!;
    expect(separator.getAttribute('role')).toBe('separator');
    expect(separator.getAttribute('aria-orientation')).toBe('vertical');
    expect(separator.getAttribute('aria-valuenow')).toBe('640');
    expect(dialog.style.inlineSize).toBe('640px');

    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator.getAttribute('aria-valuenow')).toBe('656');
    expect(JSON.parse(localStorage.getItem('fkc-drawer-size')!)).toEqual({ filters: 656 });
  });

  it('keeps vertical resizing and swipeToClose on a bottom placement', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        title="Filters"
        placement="bottom"
        resizable
        swipeToClose
      >
        body
      </Dialog>
    );
    const dialog = container.querySelector('dialog') as HTMLElement;
    const separator = container.querySelector('.fkc-drawer__separator')!;
    expect(separator.getAttribute('aria-orientation')).toBe('horizontal');
    fireEvent.keyDown(separator, { key: 'ArrowUp' });
    expect(separator.getAttribute('aria-valuenow')).toBe('496');
    expect(dialog.style.blockSize).toBe('496px');

    fireEvent.pointerDown(dialog, { clientX: 100, clientY: 50 });
    fireEvent.pointerMove(dialog, { clientX: 100, clientY: 110 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Dialog — role alertdialog (merged AlertDialog, T1016)', () => {
  it('renders the message, tone and safe-first actions', () => {
    render(<Dialog open role="alertdialog" message="This cannot be undone." tone="danger" />);
    const alert = screen.getByRole('alertdialog');
    const body = document.querySelector('.fkc-alert-dialog__body')!;
    expect(alert.getAttribute('aria-describedby')).toBe(body.id);
    expect(alert.getAttribute('data-fkc-tone')).toBe('danger');
    expect(screen.getByText('Are you sure?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBe(document.activeElement);
    expect(screen.getByRole('button', { name: 'OK' }).getAttribute('data-fkc-action')).toBe(
      'confirm'
    );
  });

  it('awaits an async confirm, locks the actions and surfaces a rejection', async () => {
    let reject!: (reason?: unknown) => void;
    const pending = new Promise<void>((_resolve, fail) => {
      reject = fail;
    });
    const onOpenChange = vi.fn();
    render(
      <Dialog
        open
        role="alertdialog"
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={() => pending}
        onOpenChange={onOpenChange}
      />
    );

    const confirm = screen.getByRole('button', { name: 'Delete' });
    const cancel = screen.getByRole('button', { name: 'Cancel' }) as HTMLButtonElement;
    fireEvent.click(confirm);
    await waitFor(() => expect(confirm.getAttribute('aria-busy')).toBe('true'));
    expect(cancel.disabled).toBe(true);

    reject(new Error('failed'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('failed'));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(cancel.disabled).toBe(false);
  });

  it('cancels on Escape and uses the texts.error fallback', async () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog
        open
        role="alertdialog"
        message="Sure?"
        confirmLabel="Delete"
        onConfirm={() => Promise.reject('nope')}
        onCancel={onCancel}
        onOpenChange={onOpenChange}
        texts={{ error: 'Try again.' }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Try again.'));
    fireEvent.keyDown(container.querySelector('dialog')!, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('Dialog — customization contract', () => {
  it('applies props from components.defaults.Dialog and lets an explicit prop win', () => {
    const config = { components: { defaults: { Dialog: { size: 'xl' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Dialog title="T">B</Dialog>
      </ForgeKCProvider>
    );
    expect(container.querySelector('dialog')!.getAttribute('data-fkc-size')).toBe('xl');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Dialog title="T" size="sm">
          B
        </Dialog>
      </ForgeKCProvider>
    );
    expect(second.querySelector('dialog')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.<part> on the part and classNames.root on the root', () => {
    const { container } = render(
      <Dialog
        open
        title="T"
        classNames={{ root: 'named-root', title: 'title-class', body: 'body-class' }}
      >
        B
      </Dialog>
    );
    expect(container.querySelector('dialog')!.className).toBe('fkc-dialog named-root');
    expect(container.querySelector('.fkc-dialog__title')!.className).toBe(
      'fkc-dialog__title title-class'
    );
    expect(container.querySelector('.fkc-dialog__body')!.className).toBe(
      'fkc-dialog__body body-class'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data-* and consumer classes', () => {
    const { container } = render(
      <Dialog open unstyled className="app-dialog" title="T">
        B
      </Dialog>
    );
    const dialog = container.querySelector('dialog') as HTMLElement;
    expect(dialog.className).toBe('app-dialog');
    expect(dialog.getAttribute('data-fkc-size')).toBe('md');
    expect(dialog.querySelector('.fkc-dialog__title')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    const { container } = render(
      <Dialog open title="T" style={{ marginTop: 4 }} styles={{ body: { color: 'red' } }}>
        B
      </Dialog>
    );
    expect((container.querySelector('dialog') as HTMLElement).style.marginTop).toBe('4px');
    expect((container.querySelector('.fkc-dialog__body') as HTMLElement).style.color).toBe('red');
  });
});

describe('Dialog — accessible name (T1224)', () => {
  const warning = '[ForgeKC] <Dialog> needs a title, aria-label or aria-labelledby';

  it('logs one development error when none of title, aria-label or aria-labelledby is given', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container, rerender } = render(<Dialog open>body</Dialog>);
      expect(error).toHaveBeenCalledTimes(1);
      expect(error).toHaveBeenCalledWith(warning);
      const dialog = container.querySelector('dialog')!;
      expect(dialog.hasAttribute('aria-label')).toBe(false);
      expect(dialog.hasAttribute('aria-labelledby')).toBe(false);

      rerender(<Dialog open>other body</Dialog>);
      expect(error).toHaveBeenCalledTimes(1); // once per dialog, not on every render
    } finally {
      error.mockRestore();
    }
  });

  it('accepts aria-label and aria-labelledby when there is no title', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const labelled = render(
        <Dialog open aria-label="Settings">
          body
        </Dialog>
      );
      expect(labelled.container.querySelector('dialog')!.getAttribute('aria-label')).toBe(
        'Settings'
      );
      labelled.unmount();

      const byId = render(
        <Dialog open aria-labelledby="settings-label">
          body
        </Dialog>
      );
      expect(byId.container.querySelector('dialog')!.getAttribute('aria-labelledby')).toBe(
        'settings-label'
      );
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('does not error when a title names the dialog', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container } = render(
        <Dialog open title="Settings">
          body
        </Dialog>
      );
      const title = container.querySelector('.fkc-dialog__title')!;
      expect(container.querySelector('dialog')!.getAttribute('aria-labelledby')).toBe(title.id);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it('stays silent in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<Dialog open>body</Dialog>);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});

describe('Dialog — shared CloseButton', () => {
  it('renders the internal close control at md and closes by click and keyboard', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Dialog open onOpenChange={onOpenChange} title="T">
        B
      </Dialog>
    );
    const close = container.querySelector('.fkc-close-button') as HTMLButtonElement;
    expect(close).toBeTruthy();
    expect(close.className).toContain('fkc-dialog__close');
    expect(close.getAttribute('data-fkc-size')).toBe('md');
    expect(close.getAttribute('aria-label')).toBe('Close');

    fireEvent.click(close);
    expect(onOpenChange).toHaveBeenCalledWith(false);

    onOpenChange.mockClear();
    fireEvent.keyDown(container.querySelector('dialog')!, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
