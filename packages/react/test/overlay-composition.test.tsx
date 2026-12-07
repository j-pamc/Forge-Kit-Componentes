/**
 * OV1 — components inside Dialog/Drawer work: layers, hover, click and focus.
 *
 * Modal `<dialog>` uses the browser top layer; jsdom has no showModal, so the tests install a
 * minimal implementation that mirrors the observable contract (the open attribute). The
 * important assertion is where the popup lives in the DOM: inside the dialog, not in <body>.
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import {
  Button,
  Dialog,
  Menu as DropdownMenu,
  ForgeKCProvider,
  Popover,
  Select,
  type MenuItem
} from '../src';

type DialogPrototype = HTMLDialogElement & {
  showModal?: () => void;
  close?: () => void;
};

beforeEach(() => {
  const proto = window.HTMLDialogElement.prototype as DialogPrototype;
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (typeof proto.close !== 'function') {
    proto.close = function close(this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  }
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const dialogElement = () => document.querySelector('dialog') as HTMLDialogElement;
const isOpen = () => dialogElement().hasAttribute('open');

/** Controlled modal dialog so Escape/close updates the real open attribute. */
function Modal({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen} title="Composition">
      {children}
    </Dialog>
  );
}

const escape = () => fireEvent.keyDown(window, { key: 'Escape' });

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' }
];

describe('Select inside a Dialog', () => {
  it('portals the listbox into the dialog; hover and click fire; selection keeps the dialog', () => {
    const onChange = vi.fn();
    render(
      <Modal>
        <Select label="Plan" options={OPTIONS} onChange={onChange} />
      </Modal>
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'Plan' }));
    const list = screen.getByRole('listbox');
    const dialog = dialogElement();
    expect(dialog.contains(list)).toBe(true);
    expect(document.body.contains(list)).toBe(true);
    expect(list.closest('dialog')).toBe(dialog);

    const option = screen.getByRole('option', { name: 'Alpha' });
    const hovered = vi.fn();
    option.addEventListener('pointerover', hovered);
    fireEvent.pointerOver(option);
    expect(hovered).toHaveBeenCalledTimes(1);

    // Pointer presses reach the layer stack before the option's click handler.
    fireEvent.pointerDown(option);
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith('a');
    expect(isOpen()).toBe(true);
  });

  it('Escape closes the listbox first and the dialog on the next press', () => {
    render(
      <Modal>
        <Select label="Plan" options={OPTIONS} />
      </Modal>
    );
    const trigger = screen.getByRole('combobox', { name: 'Plan' });

    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeTruthy();

    escape();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(trigger);

    escape();
    expect(isOpen()).toBe(false);
  });
});

describe('DropdownMenu inside a Dialog', () => {
  it('portals the menu into the dialog; selecting an item keeps the dialog; Escape peels one layer', () => {
    const onSelect = vi.fn();
    const items: MenuItem[] = [{ id: 'edit', label: 'Edit', onSelect }];

    render(
      <Modal>
        <DropdownMenu items={items} trigger={<button type="button">Actions</button>} />
      </Modal>
    );

    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');
    expect(dialogElement().contains(menu)).toBe(true);

    const item = screen.getByRole('menuitem', { name: 'Edit' });
    const hovered = vi.fn();
    item.addEventListener('pointerover', hovered);
    fireEvent.pointerOver(item);
    expect(hovered).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(item);
    fireEvent.click(item);
    expect(onSelect).toHaveBeenCalledWith('edit');
    expect(isOpen()).toBe(true);

    fireEvent.click(trigger);
    expect(screen.getByRole('menu')).toBeTruthy();
    escape();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(trigger);

    escape();
    expect(isOpen()).toBe(false);
  });
});

describe('Popover inside a Dialog', () => {
  it('portals the panel into the dialog; inside clicks do not close the dialog; Escape restores the trigger', () => {
    render(
      <Modal>
        <Popover title="Details" trigger={<button type="button">More</button>}>
          <button type="button">Inside</button>
        </Popover>
      </Modal>
    );

    const trigger = screen.getByRole('button', { name: 'More' });
    fireEvent.click(trigger);
    const panel = screen.getByRole('dialog', { name: 'Details' });
    expect(dialogElement().contains(panel)).toBe(true);

    const inside = screen.getByRole('button', { name: 'Inside' });
    fireEvent.pointerDown(inside);
    fireEvent.click(inside);
    expect(isOpen()).toBe(true);

    escape();
    expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull();
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(trigger);

    escape();
    expect(isOpen()).toBe(false);
  });
});

describe('delegated Tooltip inside a Dialog', () => {
  it('shows inside the dialog top layer; Escape hides the tooltip, then closes the dialog', () => {
    vi.useFakeTimers();
    render(
      <ForgeKCProvider>
        <Modal>
          <Button tooltip="Save changes">Save</Button>
        </Modal>
      </ForgeKCProvider>
    );

    const trigger = screen.getByRole('button', { name: 'Save' });
    expect(trigger.getAttribute('data-fkc-tooltip')).toBe('Save changes');

    fireEvent.pointerOver(trigger, { pointerType: 'mouse' });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe('Save changes');
    expect(dialogElement().contains(tooltip)).toBe(true);

    escape();
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(isOpen()).toBe(true);

    escape();
    expect(isOpen()).toBe(false);
  });
});

describe('Dialog inside Dialog', () => {
  function Nested() {
    const [outer, setOuter] = useState(true);
    const [inner, setInner] = useState(true);
    return (
      <>
        <Dialog open={outer} onOpenChange={setOuter} title="Outer">
          <p>outer body</p>
          <Dialog open={inner} onOpenChange={setInner} title="Inner">
            <p>inner body</p>
          </Dialog>
        </Dialog>
      </>
    );
  }

  it('Escape closes the inner dialog first, then the outer one', () => {
    render(<Nested />);
    const dialogs = Array.from(
      document.querySelectorAll('dialog[open]')
    ) as HTMLDialogElement[];
    expect(dialogs).toHaveLength(2);
    const [outer, inner] = dialogs as [HTMLDialogElement, HTMLDialogElement];
    expect(outer.hasAttribute('open')).toBe(true);
    expect(inner.hasAttribute('open')).toBe(true);
    expect(outer.contains(inner)).toBe(true); // innermost surface owns the top layer

    escape();
    expect(inner.hasAttribute('open')).toBe(false);
    expect(outer.hasAttribute('open')).toBe(true);

    escape();
    expect(outer.hasAttribute('open')).toBe(false);
  });

  it('a Select inside the inner dialog portals into that dialog', () => {
    function NestedWithSelect() {
      const [outer] = useState(true);
      return (
        <Dialog open={outer} title="Outer">
          <Dialog open title="Inner">
            <Select label="Plan" options={OPTIONS} />
          </Dialog>
        </Dialog>
      );
    }
    render(<NestedWithSelect />);
    const dialogs = Array.from(
      document.querySelectorAll('dialog[open]')
    ) as HTMLDialogElement[];
    const inner = dialogs[1]!;

    fireEvent.click(screen.getByRole('combobox', { name: 'Plan' }));
    const list = screen.getByRole('listbox');
    expect(inner.contains(list)).toBe(true);
    expect(inner.hasAttribute('open')).toBe(true);
  });
});
