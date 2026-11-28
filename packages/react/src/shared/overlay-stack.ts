'use client';

import {
  layerStack,
  type CloseReason,
  type LayerOptions
} from '@forgekc/behaviors';

/**
 * Overlay composition (OV1).
 *
 * A modal `<dialog>` opened with `showModal()` lives in the browser top layer: everything
 * outside it is inert, regardless of z-index. Portal therefore needs to know which dialog is
 * open so a Select/DropdownMenu/Popover/Tooltip can be portalled *inside* the dialog instead of
 * `document.body`. This module is the single registry for that information.
 *
 * The interaction order (Escape closes the top overlay, outside clicks close only the top
 * overlay) stays in `layerStack`; this module only adds dialog awareness on top of it and
 * notifies subscribers when the dialog set changes.
 */

export interface OverlayDialogOptions {
  /** A modal dialog belongs to the browser's top layer; non-modal ones only need DOM resolution. */
  modal?: boolean;
}

interface DialogEntry {
  element: HTMLDialogElement;
  modal: boolean;
  order: number;
}

const dialogs: DialogEntry[] = [];
const listeners = new Set<() => void>();
let dialogSeq = 0;

interface DialogLayer {
  element: HTMLDialogElement;
  close: () => void;
  onClose: (reason: CloseReason) => void;
}

const dialogLayers = new Map<string, DialogLayer>();
let layerSeq = 0;
let escapeAttached = false;

function notify(): void {
  for (const listener of [...listeners]) listener();
}

function isOpenDialog(element: HTMLDialogElement): boolean {
  return element.isConnected && element.hasAttribute('open');
}

/**
 * Registers an open dialog. Returns the unregister function (safe to call more than once).
 * Re-registering the same element replaces its previous entry, so React StrictMode double
 * effects cannot leave a stale dialog in the stack.
 */
export function registerOverlayDialog(
  element: HTMLDialogElement,
  options: OverlayDialogOptions = {}
): () => void {
  const previous = dialogs.findIndex((entry) => entry.element === element);
  if (previous >= 0) dialogs.splice(previous, 1);

  const entry: DialogEntry = {
    element,
    modal: options.modal !== false,
    order: ++dialogSeq
  };
  dialogs.push(entry);
  notify();

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const index = dialogs.indexOf(entry);
    if (index < 0) return;
    dialogs.splice(index, 1);
    notify();
  };
}

/**
 * The dialog a portal belongs to when its anchor is not inside one: the innermost open modal
 * dialog. Nesting is resolved from the DOM as well as the open order, so an inner dialog is
 * always above its parent even when both mounted in the same commit.
 */
export function topOpenDialog(modalOnly = true): HTMLDialogElement | null {
  const open = dialogs
    .filter((entry) => (!modalOnly || entry.modal) && isOpenDialog(entry.element))
    .sort((a, b) => a.order - b.order);
  if (open.length === 0) return null;

  const innermost = open.filter(
    (entry) =>
      !open.some(
        (other) => other !== entry && entry.element.contains(other.element)
      )
  );
  const last = innermost[innermost.length - 1] ?? open[open.length - 1];
  return last ? last.element : null;
}

/** Nearest open dialog ancestor of a node (closed wrappers are skipped). */
export function nearestOpenDialog(node: Node | null | undefined): HTMLDialogElement | null {
  if (!node) return null;
  const element = node instanceof Element ? node : node.parentElement;
  const dialog = element?.closest('dialog[open]');
  return dialog instanceof HTMLDialogElement ? dialog : null;
}

/**
 * Portal container resolution:
 *   1. an explicit, connected container always wins;
 *   2. the nearest open dialog ancestor of the anchor;
 *   3. the innermost open modal dialog (delegated tooltip layer, portals rendered at app root);
 *   4. `document.body`.
 */
export function resolveOverlayContainer(
  anchor: Node | null | undefined,
  explicit?: Element | null
): Element {
  if (explicit?.isConnected) return explicit;
  const nearest = nearestOpenDialog(anchor);
  if (nearest) return nearest;
  const top = topOpenDialog(true);
  if (top) return top;
  return document.body;
}

/** Notified when a dialog opens/closes (or an overlay layer is added/removed). */
export function subscribeOverlays(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Nested dialogs mount child-first, so the layer added last is not necessarily the innermost.
 * When Escape reaches a dialog layer that is not the DOM-innermost open dialog, remove that
 * innermost layer and close it instead; the outer dialog stays in the stack for the next Escape.
 * When the order is already correct the normal layer-stack listener handles the key.
 */
function onOverlayKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  const top = layerStack.top();
  if (!top?.id) return;
  const topDialog = dialogLayers.get(top.id);
  if (!topDialog) return; // a popup/menu/tooltip is on top: the layer stack owns this key
  if (top.dismissibleByEscape === false) return;

  const innermost = topOpenDialog(true);
  if (!innermost || innermost === topDialog.element) return;

  const entry = [...dialogLayers.entries()].find(([, layer]) => layer.element === innermost);
  if (!entry) return;
  const [, layer] = entry;
  layer.close(); // remove without firing the layer's onClose
  layer.onClose('escape');
  event.stopImmediatePropagation(); // never close the outer dialog on the same key press
}

function syncEscapeListener(): void {
  const active = dialogLayers.size > 0;
  if (active && !escapeAttached && typeof window !== 'undefined') {
    window.addEventListener('keydown', onOverlayKeyDown, true);
    escapeAttached = true;
  } else if (!active && escapeAttached) {
    window.removeEventListener('keydown', onOverlayKeyDown, true);
    escapeAttached = false;
  }
}

/**
 * Registers a modal dialog in the layer stack with a dialog-aware id. Returns the close
 * function used by the component effect.
 */
export function openDialogLayer(
  element: HTMLDialogElement,
  options: Omit<LayerOptions, 'id'>
): () => void {
  const id = `fkc-dialog-layer-${++layerSeq}`;
  const removeLayer = layerStack.open({
    ...options,
    id,
    onClose: (reason) => {
      dialogLayers.delete(id);
      syncEscapeListener();
      options.onClose(reason);
    }
  });
  dialogLayers.set(id, { element, close: removeLayer, onClose: options.onClose });
  syncEscapeListener();

  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    removeLayer();
    dialogLayers.delete(id);
    syncEscapeListener();
  };
}

/** Dialog-aware facade over `layerStack`; one module for overlay composition. */
export const overlayStack = {
  registerDialog: registerOverlayDialog,
  openDialog: openDialogLayer
};
