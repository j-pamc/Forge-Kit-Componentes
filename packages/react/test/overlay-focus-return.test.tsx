/**
 * Focus goes back to the opener when an overlay closes, however it leaves the page:
 * the Drawer exit (state committed before unmount) and a Dialog unmounted while open.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, render, cleanup, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { Dialog, Drawer } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function open(button: HTMLElement) {
  button.focus();
  fireEvent.pointerDown(button);
  fireEvent.click(button);
}

describe('overlay focus return', () => {
  it('Drawer: after the exit finishes the opener has focus again', async () => {
    vi.useFakeTimers();
    function Harness() {
      const [isOpen, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open filters
          </button>
          <Drawer open={isOpen} onOpenChange={setOpen} title="Filters">
            <input aria-label="Owner" />
          </Drawer>
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Open filters' });
    open(opener);
    screen.getByRole('textbox', { name: 'Owner' }).focus();

    fireEvent.click(document.querySelector('.fkc-drawer__close')!);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(document.activeElement).toBe(opener);
  });

  it('Dialog rendered conditionally: unmounting it while open gives focus back', () => {
    function Harness() {
      const [isOpen, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Edit
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Outside close
          </button>
          {isOpen ? (
            <Dialog open onOpenChange={setOpen} title="Edit project">
              <input aria-label="Name" />
            </Dialog>
          ) : null}
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Edit' });
    open(opener);
    screen.getByRole('textbox', { name: 'Name' }).focus();

    // Closing from outside the dialog unmounts it with the native frame still open.
    act(() => {
      (screen.getByRole('button', { name: 'Outside close', hidden: true }) as HTMLButtonElement).click();
    });

    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
