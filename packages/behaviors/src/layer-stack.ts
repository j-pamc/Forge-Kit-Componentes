/**
 * LayerStack — P2 primitive (spec/primitives/layer-stack.md)
 * Coordinates the overlay stack: Escape closes the top; outside click closes the top.
 * A single pair of global listeners while the stack is not empty.
 */

export type CloseReason = 'escape' | 'outside' | 'api';

export interface LayerOptions {
  id?: string;
  onClose: (reason: CloseReason) => void;
  /** Does the click target belong to this layer? */
  contains: (target: Node) => boolean;
  dismissibleByEscape?: boolean;
  closeOnOutside?: boolean;
}

interface Layer extends LayerOptions {
  id: string;
}

export interface LayerStackApi {
  /** Opens a layer; returns the close function (does not fire onClose). */
  open(options: LayerOptions): () => void;
  closeTop(reason: CloseReason): boolean;
  top(): Layer | undefined;
  size(): number;
  subscribe(listener: () => void): () => void;
}

const stack: Layer[] = [];
const listeners = new Set<() => void>();
let seq = 0;
let attached = false;

const notify = () => {
  for (const listener of [...listeners]) listener();
};

const topLayer = (): Layer | undefined => stack[stack.length - 1];

function closeTop(reason: CloseReason): boolean {
  const layer = stack.pop();
  if (!layer) return false;
  sync();
  notify();
  layer.onClose(reason);
  return true;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  const top = topLayer();
  if (!top || top.dismissibleByEscape === false) return;
  closeTop('escape');
}

function onPointerdown(event: Event) {
  const top = topLayer();
  if (!top || top.closeOnOutside === false) return;
  const target = event.target as Node | null;
  if (!target || top.contains(target)) return;
  closeTop('outside');
}

function sync() {
  const active = stack.length > 0;
  if (active && !attached) {
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('pointerdown', onPointerdown, { capture: true });
    attached = true;
  } else if (!active && attached) {
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('pointerdown', onPointerdown, { capture: true });
    attached = false;
  }
}

export const layerStack: LayerStackApi = {
  open(options) {
    const layer: Layer = { ...options, id: options.id ?? `layer-${++seq}` };
    stack.push(layer);
    sync();
    notify();

    let closed = false;
    return () => {
      if (closed) return;
      closed = true;
      const index = stack.indexOf(layer);
      if (index >= 0) {
        stack.splice(index, 1);
        sync();
        notify();
      }
    };
  },
  closeTop,
  top: topLayer,
  size: () => stack.length,
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};
