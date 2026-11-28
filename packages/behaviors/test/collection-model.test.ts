/**
 * Spec tests — CollectionModel P8 (spec/primitives/collection-model.md)
 */
import { describe, it, expect, vi } from 'vitest';
import { createCollection, type CollectionItem } from '../src';

const items = (disabled: string[] = []): CollectionItem[] =>
  ['a', 'b', 'c', 'd'].map((id) => ({ id, ...(disabled.includes(id) ? { disabled: true } : {}) }));

describe('CollectionModel — items and groups (spec rules 1, 8)', () => {
  it('setItems replaces the live list; unknown ids are rejected', () => {
    const model = createCollection();
    expect(model.items()).toEqual([]);
    model.setItems(items());
    expect(model.items().map((i) => i.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(model.setActive('zzz')).toBe(false);
    expect(model.select('zzz')).toBe(false);
    expect(model.activeId()).toBeNull();
    expect(model.selected()).toEqual([]);
  });

  it('groups() buckets by item group keeping ungrouped items last, in order', () => {
    const model = createCollection();
    model.setItems([
      { id: 'u1' },
      { id: 'g1', group: 'Team A' },
      { id: 'u2' },
      { id: 'g2', group: 'Team A' },
      { id: 'g3', group: 'Team B' }
    ]);
    expect(model.groups().map((g) => g.id)).toEqual(['Team A', 'Team B', 'ungrouped']);
    expect(model.groups()[0]!.items.map((i) => i.id)).toEqual(['g1', 'g2']);
    expect(model.groups()[1]!.items.map((i) => i.id)).toEqual(['g3']);
    expect(model.groups()[2]!.items.map((i) => i.id)).toEqual(['u1', 'u2']);
    // groups are a view only: selection is untouched
    model.select('g2');
    expect(model.selected()).toEqual(['g2']);
    expect(model.groups()[0]!.items.map((i) => i.id)).toEqual(['g1', 'g2']);
  });
});

describe('CollectionModel — virtual focus (spec rule 2)', () => {
  it('setActive refuses disabled and unknown ids', () => {
    const model = createCollection();
    model.setItems(items(['c']));
    expect(model.setActive('b')).toBe(true);
    expect(model.activeId()).toBe('b');
    expect(model.setActive('c')).toBe(false);
    expect(model.activeId()).toBe('b');
  });

  it('moveActive skips disabled and wraps by default', () => {
    const model = createCollection();
    model.setItems(items(['c']));
    model.setActive('b');
    expect(model.moveActive(1)).toBe(true); // skips c
    expect(model.activeId()).toBe('d');
    expect(model.moveActive(1)).toBe(true); // wraps to a
    expect(model.activeId()).toBe('a');
    expect(model.moveActive(-1)).toBe(true); // wraps back to d
    expect(model.activeId()).toBe('d');
  });

  it('moveActive with wrap:false stops at the ends', () => {
    const model = createCollection();
    model.setItems(items());
    model.setActive('a');
    expect(model.moveActive(-1, { wrap: false })).toBe(false);
    expect(model.activeId()).toBe('a');
    model.setActive('d');
    expect(model.moveActive(1, { wrap: false })).toBe(false);
    expect(model.activeId()).toBe('d');
  });

  it('focusFirst/focusLast land on the first/last enabled item', () => {
    const model = createCollection();
    model.setItems(['x', 'a', 'b', 'y'].map((id) => ({ id, ...(id === 'x' || id === 'y' ? { disabled: true } : {}) })));
    expect(model.focusFirst()).toBe(true);
    expect(model.activeId()).toBe('a');
    expect(model.focusLast()).toBe(true);
    expect(model.activeId()).toBe('b');
  });
});

describe('CollectionModel — selection modes (spec rules 3, 4, 7)', () => {
  it('single mode replaces the selection and moves the anchor', () => {
    const model = createCollection({ mode: 'single' });
    model.setItems(items());
    expect(model.select('a')).toBe(true);
    expect(model.select('c')).toBe(true);
    expect(model.selected()).toEqual(['c']);
    // range without an anchor behaves like a single select
    expect(model.select('b', { range: true })).toBe(true);
    expect(model.selected()).toEqual(['b']);
  });

  it('multiple mode toggles with { toggle: true }', () => {
    const model = createCollection({ mode: 'multiple' });
    model.setItems(items());
    model.select('a');
    model.select('c', { toggle: true });
    expect(model.selected()).toEqual(['a', 'c']);
    model.select('a', { toggle: true });
    expect(model.selected()).toEqual(['c']);
    // plain select replaces
    model.select('d');
    expect(model.selected()).toEqual(['d']);
  });

  it('range mode selects the enabled span between anchor and id, in document order', () => {
    const model = createCollection({ mode: 'range' });
    model.setItems(items(['c']));
    model.select('a'); // anchor = a
    model.select('d', { range: true });
    expect(model.selected()).toEqual(['a', 'b', 'd']); // c disabled → never selected

    // backwards range still returns document order
    const other = createCollection({ mode: 'range' });
    other.setItems(items());
    other.select('d'); // anchor = d
    other.select('a', { range: true });
    expect(other.selected()).toEqual(['a', 'b', 'c', 'd']);

    // explicit setRange reports how many it selected
    const third = createCollection({ mode: 'range' });
    third.setItems(items(['b']));
    expect(third.setRange('a', 'd')).toBe(3); // a, c, d (b disabled)
    expect(third.selected()).toEqual(['a', 'c', 'd']);
  });

  it('clear() empties the selection but keeps items and the active id', () => {
    const model = createCollection({ mode: 'multiple' });
    model.setItems(items());
    model.select('a', { toggle: true });
    model.select('b', { toggle: true });
    model.setActive('c');
    model.clear();
    expect(model.selected()).toEqual([]);
    expect(model.items()).toHaveLength(4);
    expect(model.activeId()).toBe('c');
  });
});

describe('CollectionModel — notifications (spec rule 6)', () => {
  it('notifies once per successful mutation and never on failure', () => {
    const model = createCollection({ mode: 'multiple' });
    model.setItems(items(['c']));
    const listener = vi.fn();
    const unsubscribe = model.subscribe(listener);

    model.select('a');
    expect(listener).toHaveBeenCalledTimes(1);
    model.setActive('nope'); // failure → silent
    expect(listener).toHaveBeenCalledTimes(1);
    model.moveActive(1); // a → b (success)
    expect(listener).toHaveBeenCalledTimes(2);
    model.setItems(items()); // replacement counts as one change
    expect(listener).toHaveBeenCalledTimes(3);
    model.clear(); // already empty selection → still a mutation? spec: every successful mutation
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    unsubscribe(); // idempotent
    model.select('a');
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('snapshot() returns the current items, active and selection', () => {
    const model = createCollection({ mode: 'single', selected: ['b'], active: 'c' });
    model.setItems(items());
    expect(model.snapshot()).toEqual({
      items: items(),
      active: 'c',
      selected: ['b']
    });
  });
});
