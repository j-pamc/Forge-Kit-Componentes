/**
 * Spec tests — DragSession (spec/primitives/drag-session.md; P11)
 */
import { describe, it, expect, vi } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { createDragSession, autoScrollDelta } from '../src/index.ts';

const TARGETS = ['todo', 'doing', 'done'];
const targetAt = (point: { x: number }) => (point.x < 100 ? 'todo' : point.x < 200 ? 'doing' : 'done');

const setup = (extra: Record<string, unknown> = {}) => {
  const onDrop = vi.fn();
  const onCancel = vi.fn();
  const announce = vi.fn();
  const session = createDragSession<string, string>({
    targets: () => TARGETS,
    targetAt,
    onDrop,
    onCancel,
    announce,
    ...extra
  });
  return { session, onDrop, onCancel, announce };
};

describe('pointer press and threshold (rules 1-2)', () => {
  it('stays pending under the threshold and drops nothing on release (a click)', () => {
    const { session, onDrop, announce } = setup();
    session.pointerDown('a', { x: 10, y: 10 });
    expect(session.state).toBe('pending');
    session.pointerMove({ x: 12, y: 10 });
    expect(session.state).toBe('pending');
    session.pointerUp({ x: 12, y: 10 });
    expect(session.state).toBe('idle');
    expect(onDrop).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
  });

  it('starts dragging at the threshold and announces the pickup once', () => {
    const { session, announce } = setup({ threshold: 4 });
    session.pointerDown('a', { x: 10, y: 10 });
    session.pointerMove({ x: 14, y: 10 });
    expect(session.state).toBe('dragging');
    expect(session.item).toBe('a');
    session.pointerMove({ x: 20, y: 10 });
    expect(announce.mock.calls.filter(([event]) => event.type === 'pickup')).toHaveLength(1);
  });
});

describe('target tracking and drop (rules 3-5)', () => {
  it('announces each new target with a 1-based position', () => {
    const { session, announce } = setup();
    session.pointerDown('a', { x: 10, y: 10 });
    session.pointerMove({ x: 150, y: 10 });
    expect(session.target).toBe('doing');
    expect(announce).toHaveBeenCalledWith({ type: 'over', item: 'a', target: 'doing', position: 2, total: 3 });
    session.pointerMove({ x: 160, y: 10 });
    expect(announce.mock.calls.filter(([event]) => event.type === 'over')).toHaveLength(1);
  });

  it('drops on release over a target and returns to idle', () => {
    const { session, onDrop, announce } = setup();
    session.pointerDown('a', { x: 10, y: 10 });
    session.pointerMove({ x: 150, y: 10 });
    session.pointerUp({ x: 250, y: 10 });
    expect(onDrop).toHaveBeenCalledWith('a', 'done');
    expect(announce).toHaveBeenLastCalledWith({ type: 'drop', item: 'a', target: 'done' });
    expect(session.state).toBe('idle');
    expect(session.item).toBeNull();
    expect(session.target).toBeNull();
  });

  it('cancels when released over nothing', () => {
    const none = setup({ targetAt: () => null });
    none.session.pointerDown('a', { x: 0, y: 0 });
    none.session.pointerMove({ x: 50, y: 0 });
    none.session.pointerUp({ x: 50, y: 0 });
    expect(none.onDrop).not.toHaveBeenCalled();
    expect(none.onCancel).toHaveBeenCalledWith('a');
    expect(none.announce).toHaveBeenLastCalledWith({ type: 'cancel', item: 'a' });
  });

  it('never targets a column that refuses the item', () => {
    const { session, onDrop, onCancel, announce } = setup({ canDrop: (_item: string, target: string) => target !== 'done' });
    session.pointerDown('a', { x: 10, y: 10 });
    session.pointerMove({ x: 250, y: 10 });
    expect(session.target).toBeNull();
    expect(announce.mock.calls.some(([event]) => event.type === 'over')).toBe(false);
    session.pointerUp({ x: 250, y: 10 });
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledWith('a');
  });

  it('pointerCancel cancels a drag and is silent while pending', () => {
    const dragging = setup();
    dragging.session.pointerDown('a', { x: 0, y: 0 });
    dragging.session.pointerMove({ x: 150, y: 0 });
    dragging.session.pointerCancel();
    expect(dragging.onCancel).toHaveBeenCalledWith('a');
    expect(dragging.session.state).toBe('idle');

    const pending = setup();
    pending.session.pointerDown('a', { x: 0, y: 0 });
    pending.session.pointerCancel();
    expect(pending.onCancel).not.toHaveBeenCalled();
    expect(pending.announce).not.toHaveBeenCalled();
    expect(pending.session.state).toBe('idle');
  });
});

describe('keyboard (rules 6-8)', () => {
  it('picks up with Enter or Space', () => {
    for (const key of ['Enter', ' ']) {
      const { session, announce } = setup();
      session.keyboard('a', key);
      expect(session.state).toBe('dragging');
      expect(session.target).toBeNull();
      expect(announce).toHaveBeenCalledWith({ type: 'pickup', item: 'a' });
    }
  });

  it('moves between targets and stays at the ends', () => {
    const { session, announce } = setup();
    session.keyboard('a', 'Enter');
    session.keyboard('a', 'ArrowDown');
    expect(session.target).toBe('todo');
    session.keyboard('a', 'ArrowRight');
    expect(session.target).toBe('doing');
    session.keyboard('a', 'ArrowDown');
    session.keyboard('a', 'ArrowDown');
    expect(session.target).toBe('done');
    session.keyboard('a', 'ArrowUp');
    expect(session.target).toBe('doing');
    session.keyboard('a', 'ArrowLeft');
    session.keyboard('a', 'ArrowLeft');
    expect(session.target).toBe('todo');
    expect(announce).toHaveBeenCalledWith({ type: 'over', item: 'a', target: 'doing', position: 2, total: 3 });
  });

  it('selects the last target when moving back from nothing', () => {
    const { session } = setup();
    session.keyboard('a', 'Enter');
    session.keyboard('a', 'ArrowUp');
    expect(session.target).toBe('done');
  });

  it('skips targets that refuse the item', () => {
    const { session } = setup({ canDrop: (_item: string, target: string) => target !== 'doing' });
    session.keyboard('a', 'Enter');
    session.keyboard('a', 'ArrowDown');
    session.keyboard('a', 'ArrowDown');
    expect(session.target).toBe('done');
  });

  it('drops with Enter or Space on a target, refuses without one, cancels with Escape', () => {
    const { session, onDrop, onCancel, announce } = setup();
    session.keyboard('a', 'Enter');
    session.keyboard('a', 'Enter');
    expect(announce).toHaveBeenLastCalledWith({ type: 'refused', item: 'a', target: null });
    expect(session.state).toBe('dragging');
    session.keyboard('a', 'ArrowDown');
    session.keyboard('a', ' ');
    expect(onDrop).toHaveBeenCalledWith('a', 'todo');
    expect(session.state).toBe('idle');

    session.keyboard('b', 'Enter');
    session.keyboard('b', 'Escape');
    expect(onCancel).toHaveBeenCalledWith('b');
    expect(announce).toHaveBeenLastCalledWith({ type: 'cancel', item: 'b' });
    expect(session.state).toBe('idle');
  });
});

describe('one session and destroy (rule 9)', () => {
  it('ignores calls that do not apply', () => {
    const { session, announce } = setup();
    session.pointerMove({ x: 150, y: 0 });
    session.pointerUp({ x: 150, y: 0 });
    session.keyboard('a', 'ArrowDown');
    session.keyboard('a', 'Escape');
    expect(announce).not.toHaveBeenCalled();
    session.pointerDown('a', { x: 0, y: 0 });
    session.pointerMove({ x: 150, y: 0 });
    session.pointerDown('b', { x: 0, y: 0 });
    expect(session.item).toBe('a');
  });

  it('destroy cancels an active drag and silences the session', () => {
    const { session, onCancel, onDrop } = setup();
    session.pointerDown('a', { x: 0, y: 0 });
    session.pointerMove({ x: 150, y: 0 });
    session.destroy();
    expect(onCancel).toHaveBeenCalledWith('a');
    session.pointerDown('b', { x: 0, y: 0 });
    session.pointerMove({ x: 150, y: 0 });
    session.pointerUp({ x: 150, y: 0 });
    expect(onDrop).not.toHaveBeenCalled();
    expect(session.state).toBe('idle');
  });
});

describe('autoScrollDelta (rule 10)', () => {
  const rect = { left: 0, top: 0, right: 400, bottom: 300 };

  it('is zero away from the edges, never -0', () => {
    const delta = autoScrollDelta(rect, { x: 200, y: 150 });
    expect(delta.dx).toBe(0);
    expect(delta.dy).toBe(0);
  });

  it('grows linearly towards the border and caps at maxSpeed', () => {
    expect(autoScrollDelta(rect, { x: 0, y: 150 })).toEqual({ dx: -20, dy: 0 });
    expect(autoScrollDelta(rect, { x: 20, y: 150 })).toEqual({ dx: -10, dy: 0 });
    expect(autoScrollDelta(rect, { x: 400, y: 300 })).toEqual({ dx: 20, dy: 20 });
    expect(autoScrollDelta(rect, { x: -50, y: 150 })).toEqual({ dx: -20, dy: 0 });
    expect(autoScrollDelta(rect, { x: 200, y: 10 }).dy).toBe(-15);
  });

  it('takes edge and maxSpeed from the options', () => {
    expect(autoScrollDelta(rect, { x: 10, y: 150 }, { edge: 20, maxSpeed: 40 })).toEqual({ dx: -20, dy: 0 });
  });
});
