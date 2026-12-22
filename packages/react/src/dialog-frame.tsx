'use client';

import { lastPointerTarget } from './last-pointer';
import { isRtl } from './dir';
import {
  useCallback,
  useEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject
} from 'react';
import { overlayStack } from './shared/overlay-stack';

/** Enabled buttons in a footer, in DOM order (disabled actions are skipped). */
function footerActions(footer: HTMLElement): HTMLElement[] {
  return Array.from(
    footer.querySelectorAll<HTMLElement>(
      'button:not(:disabled):not([aria-disabled="true"]), [role="button"]:not([aria-disabled="true"])'
    )
  );
}

/** True when the key belongs to a text entry control rather than the toolbar. */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['input', 'textarea', 'select'].includes(target.tagName.toLowerCase());
}

/**
 * Toolbar keyboard model for dialog footers: ArrowRight/ArrowLeft move to the
 * next/previous enabled action (mirrored under RTL), Home/End to the first/last.
 * Inert while a text field owns the key; Tab and Escape are left untouched.
 */
export function handleFooterKeyDown(event: KeyboardEvent<HTMLElement>): void {
  if (isTextEntry(event.target)) return;
  const actions = footerActions(event.currentTarget);
  if (actions.length === 0) return;
  const target = event.target instanceof Element ? event.target : null;
  const action = target?.closest<HTMLElement>('button, [role="button"]');
  const index = action ? actions.indexOf(action) : -1;
  if (index < 0) return;

  const rtl = isRtl(event.currentTarget);
  let next: number;
  if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = actions.length - 1;
  else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) next = (index + 1) % actions.length;
  else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft'))
    next = (index - 1 + actions.length) % actions.length;
  else return;

  event.preventDefault();
  actions[next]?.focus();
}

export interface NativeDialogProps extends Omit<HTMLAttributes<HTMLDialogElement>, 'role'> {
  open: boolean;
  /** Close request from Escape (layer stack), the close button or a cancel action. */
  onRequestClose: () => void;
  /** Class base: `fkc-dialog` (AlertDialog and Drawer pass their aliases through className). */
  base: string;
  role: 'dialog' | 'alertdialog';
  /** false = plain non-modal dialog (no showModal, no aria-modal, no stack) — side placements. */
  modal?: boolean;
  titleId?: string;
  initialFocus?: RefObject<HTMLElement | null>;
  returnFocus?: RefObject<HTMLElement | null>;
  /** Composed with the internal ref so callers (Drawer) can measure the real dialog node. */
  rootRef?: Ref<HTMLDialogElement>;
  children?: ReactNode;
}

/**
 * Marks the page around an in-place dialog as inert when the native top layer is unavailable
 * (SSR fallback, very old browsers). `showModal()` already makes the rest inert by itself.
 */
function setPageInert(element: HTMLDialogElement, inert: boolean): void {
  const body = element.ownerDocument.body;
  let node: Element | null = element;
  while (node && node !== body) {
    const parent: Element | null = node.parentElement;
    if (!parent) break;
    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || sibling.contains(element) || element.contains(sibling)) continue;
      if (inert) {
        if (sibling.hasAttribute('inert')) continue;
        sibling.setAttribute('inert', '');
        sibling.setAttribute('data-fkc-inert', '');
      } else if (sibling.hasAttribute('data-fkc-inert')) {
        sibling.removeAttribute('inert');
        sibling.removeAttribute('data-fkc-inert');
      }
    }
    node = parent;
  }
}

/**
 * Native `<dialog>` frame used by Dialog (and therefore AlertDialog/Drawer) (spec rule 1):
 * modalised with showModal() when the environment provides it, with an
 * `open`-attribute fallback for SSR/jsdom; Escape is owned by the layer stack
 * (P2) so a Popover above the dialog closes first (spec rule 2).
 */
export function NativeDialog({
  open,
  onRequestClose,
  base,
  role,
  modal = true,
  titleId,
  initialFocus,
  returnFocus,
  rootRef,
  className,
  children,
  ...rest
}: NativeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const setRef = useCallback(
    (node: HTMLDialogElement | null) => {
      ref.current = node;
      if (typeof rootRef === 'function') rootRef(node);
      else if (rootRef) rootRef.current = node;
    },
    [rootRef]
  );
  const requestRef = useRef(onRequestClose);
  useEffect(() => {
    requestRef.current = onRequestClose;
  });

  const openerRef = useRef<HTMLElement | null>(null);
  const initialFocusRef = useRef(initialFocus);
  const returnFocusRef = useRef(returnFocus);

  // Latest refs without re-running the open/close effect when a caller builds them during render.
  useEffect(() => {
    initialFocusRef.current = initialFocus;
    returnFocusRef.current = returnFocus;
  });

  // Modalise / dismiss (spec rule 1) + focus in/out (spec rule 5).
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open) {
      if (!element.open) {
        // A fresh press wins: Safari focuses the clicked container (or body), not the button.
        const active = document.activeElement;
        openerRef.current =
          lastPointerTarget() ?? (active instanceof HTMLElement && active !== document.body ? active : null);
        if (modal && typeof element.showModal === 'function') element.showModal();
        else element.setAttribute('open', ''); // non-modal or environments without the modal API
      }
      // A mode change while open must update the inert state too, not only on open.
      if (modal && typeof element.showModal !== 'function') setPageInert(element, true);
      else if (!modal) setPageInert(element, false);
      initialFocusRef.current?.current?.focus();
    } else if (element.open) {
      if (typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
      setPageInert(element, false);
      const target = returnFocusRef.current?.current ?? openerRef.current;
      // The opener may have left the document: blur the closing surface so the page keeps a focus owner.
      if (target?.isConnected) target.focus();
      else {
        const active = element.ownerDocument.activeElement;
        if (active instanceof HTMLElement) active.blur();
      }
    }
  }, [open, modal]);

  // Unmounted while still open (a parent rendered it conditionally, or a route changed): close the
  // native dialog and give focus back, as a regular close would.
  useEffect(() => {
    const element = ref.current;
    return () => {
      if (!element?.open) return;
      if (typeof element.close === 'function') element.close();
      else element.removeAttribute('open');
      setPageInert(element, false);
      const target = returnFocusRef.current?.current ?? openerRef.current;
      if (target?.isConnected) target.focus();
    };
  }, []);

  // Open dialogs join the overlay composition registry (OV1): Portals move their content into
  // the dialog that currently owns the browser top layer. Modal dialogs also join the layer
  // stack while open: Escape closes the TOP layer (spec rule 2) — the dialog itself only closes
  // when it is the top layer. Non-modal drawers stay out of the stack (Drawer spec rule 1).
  useEffect(() => {
    if (!open) return;
    const element = ref.current;
    if (!element) return;

    const unregister = overlayStack.registerDialog(element, { modal });
    if (!modal) return unregister;

    const closeLayer = overlayStack.openDialog(element, {
      onClose: (reason) => {
        if (reason === 'escape') requestRef.current();
      },
      contains: (target) => element.contains(target),
      closeOnOutside: false // A12: Escape and the close button only
    });
    return () => {
      closeLayer();
      unregister();
    };
  }, [open, modal]);

  return (
    <dialog
      {...rest}
      ref={setRef}
      className={[base, className].filter(Boolean).join(' ')}
      role={role}
      aria-modal={modal ? 'true' : undefined}
      aria-labelledby={titleId}
      // native Escape would bypass the stack — the stack owns it (rule 2)
      onCancel={(event) => event.preventDefault()}
    >
      {children}
    </dialog>
  );
}

NativeDialog.displayName = 'NativeDialog';
