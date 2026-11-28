/**
 * Spec tests — Portal (spec/components/Portal.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import { Dialog, Portal } from '../src';

afterEach(cleanup);

describe('Portal', () => {
  it('renders into document.body by default', () => {
    render(
      <Portal>
        <p>Floating</p>
      </Portal>
    );
    expect(screen.getByText('Floating').parentElement).toBe(document.body);
  });

  it('renders into a connected container', () => {
    const host = document.createElement('section');
    document.body.appendChild(host);
    render(
      <Portal container={host}>
        <p>Inside</p>
      </Portal>
    );
    expect(screen.getByText('Inside').parentElement).toBe(host);
    host.remove();
  });

  it('falls back to document.body when the container is detached from the document', () => {
    const detached = document.createElement('section');
    render(
      <Portal container={detached}>
        <p>Rescued</p>
      </Portal>
    );
    expect(detached.contains(screen.getByText('Rescued'))).toBe(false);
    expect(screen.getByText('Rescued').parentElement).toBe(document.body);
  });

  it('resolves the nearest open dialog ancestor automatically (OV1)', () => {
    render(
      <dialog open>
        <Portal>
          <p>Nested</p>
        </Portal>
      </dialog>
    );
    expect(screen.getByText('Nested').closest('dialog')).toBe(
      document.querySelector('dialog')
    );
  });

  it('uses the innermost open modal dialog when the anchor is outside one (OV1)', () => {
    render(
      <>
        <Dialog open title="Host">
          body
        </Dialog>
        <Portal>
          <p>Floating</p>
        </Portal>
      </>
    );
    const host = document.querySelector('dialog[open]')!;
    expect(host.contains(screen.getByText('Floating'))).toBe(true);
  });

  it('re-resolves when the enclosing dialog opens and closes (OV1)', async () => {
    const { container } = render(
      <dialog>
        <Portal>
          <p>Nested</p>
        </Portal>
      </dialog>
    );
    const dialog = container.querySelector('dialog')!;
    expect(screen.getByText('Nested').parentElement).toBe(document.body);

    await act(async () => {
      dialog.setAttribute('open', '');
    });
    await waitFor(() => expect(dialog.contains(screen.getByText('Nested'))).toBe(true));

    await act(async () => {
      dialog.removeAttribute('open');
    });
    await waitFor(() => expect(screen.getByText('Nested').parentElement).toBe(document.body));
  });

  it('an explicit container still wins inside a dialog', () => {
    const host = document.createElement('section');
    document.body.appendChild(host);
    render(
      <dialog open>
        <Portal container={host}>
          <p>Explicit</p>
        </Portal>
      </dialog>
    );
    expect(screen.getByText('Explicit').parentElement).toBe(host);
    host.remove();
  });
});
