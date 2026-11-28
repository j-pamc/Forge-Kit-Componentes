/**
 * Spec tests — LayerStack (spec/primitives/layer-stack.md; P2)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// @ts-expect-error — module has no types until build
import { layerStack } from '../src/index.ts';

const key = (k = 'Escape') => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));

// dispatch from the element: the real target bubbles up to the window capture listener
const pointerDown = (target: Element) => {
  target.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
};

describe('LayerStack (P2)', () => {
  let addSpy: ReturnType<typeof vi.spyOn>;
  let removeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addSpy = vi.spyOn(window, 'addEventListener');
    removeSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    // close everything that is left
    while (layerStack.size() > 0) layerStack.closeTop('api');
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  const layer = (contains: (t: Node) => boolean, over: Record<string, unknown> = {}) => {
    const onClose = vi.fn();
    const close = layerStack.open({ contains, onClose, ...over } as any);
    return { onClose, close };
  };

  it('LIFO: the last one opened is the first one closed (Escape closes only the top)', () => {
    const a = layer(() => false);
    const b = layer(() => false);
    expect(layerStack.size()).toBe(2);

    key();
    expect(b.onClose).toHaveBeenCalledWith('escape');
    expect(a.onClose).not.toHaveBeenCalled();

    key();
    expect(a.onClose).toHaveBeenCalledWith('escape');
    expect(layerStack.size()).toBe(0);
  });

  it('installs a single Escape listener while there are layers; removes it at the end', () => {
    const escAdds = () =>
      addSpy.mock.calls.filter(([type, , opts]: any[]) => type === 'keydown').length;
    const escRemoves = () =>
      removeSpy.mock.calls.filter(([type]: any[]) => type === 'keydown').length;

    const a = layer(() => false);
    expect(escAdds()).toBe(1);

    const b = layer(() => false);
    expect(escAdds()).toBe(1); // no duplicate

    key();
    expect(layerStack.size()).toBe(1);
    expect(escRemoves()).toBe(0); // layers still present

    key();
    expect(layerStack.size()).toBe(0);
    expect(escRemoves()).toBe(1); // stack empty → listener removed
    a.close();
    b.close();
  });

  it('Escape does not close a layer with dismissibleByEscape=false', () => {
    const a = layer(() => false, { dismissibleByEscape: false });
    key();
    expect(a.onClose).not.toHaveBeenCalled();
    expect(layerStack.size()).toBe(1);
    a.close();
  });

  it('outside click closes the top when the target does not belong to the layer', () => {
    const inside = document.createElement('div');
    const outside = document.createElement('div');
    document.body.append(inside, outside);

    const a = layer((t) => inside.contains(t as Node));

    pointerDown(inside);
    expect(a.onClose).not.toHaveBeenCalled();

    pointerDown(outside);
    expect(a.onClose).toHaveBeenCalledWith('outside');

    inside.remove();
    outside.remove();
  });

  it('closeOnOutside=false does not close on outside click (tooltip over popover)', () => {
    const outside = document.createElement('div');
    document.body.append(outside);
    const a = layer(() => false, { closeOnOutside: false });

    pointerDown(outside);
    expect(a.onClose).not.toHaveBeenCalled();
    expect(layerStack.size()).toBe(1);
    a.close();
    outside.remove();
  });

  it('api close does not fire onClose (the consumer already handled it)', () => {
    const a = layer(() => false);
    a.close();
    expect(a.onClose).not.toHaveBeenCalled();
    expect(layerStack.size()).toBe(0);
  });

  it('closeTop returns true/false and top()/size() reflect the stack', () => {
    expect(layerStack.size()).toBe(0);
    expect(layerStack.closeTop('api')).toBe(false);
    const a = layer(() => false);
    expect(layerStack.top()).toBeTruthy();
    expect(layerStack.closeTop('api')).toBe(true);
    expect(layerStack.top()).toBeUndefined();
    a.close();
  });

  it('subscribe notifies opens and closes', () => {
    const listener = vi.fn();
    const unsub = layerStack.subscribe(listener);
    const a = layer(() => false);
    expect(listener).toHaveBeenCalled(); // open
    const callsAfterOpen = listener.mock.calls.length;
    a.close();
    expect(listener.mock.calls.length).toBeGreaterThan(callsAfterOpen); // close
    unsub();
    const callsAfterUnsub = listener.mock.calls.length;
    const b = layer(() => false);
    expect(listener.mock.calls.length).toBe(callsAfterUnsub); // no longer listening
    b.close();
  });

  it('a different key than Escape does not close', () => {
    const a = layer(() => false);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(a.onClose).not.toHaveBeenCalled();
    a.close();
  });
});
