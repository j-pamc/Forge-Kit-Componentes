/**
 * CollectionModel — P8 primitive (spec/primitives/collection-model.md)
 * Items, groups, disabled flags, single/multiple/range selection with an
 * anchor, and virtual focus (aria-activedescendant source) — pure data, no DOM.
 */

export interface CollectionItem {
  id: string;
  disabled?: boolean;
  group?: string;
}

export type SelectionMode = 'single' | 'multiple' | 'range';

export interface CollectionOptions {
  mode?: SelectionMode;
  selected?: string[];
  active?: string | null;
}

export interface CollectionSnapshot {
  items: CollectionItem[];
  active: string | null;
  selected: string[];
}

export interface CollectionModel {
  items(): CollectionItem[];
  setItems(items: CollectionItem[]): void;
  groups(): { id: string; items: CollectionItem[] }[];

  activeId(): string | null;
  setActive(id: string | null): boolean;
  moveActive(delta: 1 | -1, options?: { wrap?: boolean }): boolean;
  focusFirst(): boolean;
  focusLast(): boolean;

  selected(): string[];
  isSelected(id: string): boolean;
  select(id: string, options?: { toggle?: boolean; range?: boolean }): boolean;
  setRange(fromId: string, toId: string): number;
  clear(): void;

  subscribe(listener: () => void): () => void;
  snapshot(): CollectionSnapshot;
}

const UNGROUPED = 'ungrouped';

export function createCollection(options: CollectionOptions = {}): CollectionModel {
  const mode: SelectionMode = options.mode ?? 'single';
  let items: CollectionItem[] = [];
  let active: string | null = options.active ?? null;
  let selection: string[] = [...(options.selected ?? [])];
  let anchor: string | null = options.selected?.[0] ?? null;
  const listeners = new Set<() => void>();

  const indexOf = (id: string): number => items.findIndex((item) => item.id === id);
  const known = (id: string): boolean => indexOf(id) >= 0;
  const disabledAt = (index: number): boolean => items[index]!.disabled === true;

  const notify = () => {
    for (const listener of [...listeners]) listener();
  };

  /** Document order, unknown ids keep their insertion order at the end (rule 7). */
  const byDocumentOrder = (ids: string[]): string[] => {
    const order = new Map(items.map((item, index) => [item.id, index]));
    return [...ids].sort(
      (a, b) => (order.get(a) ?? Number.MAX_SAFE_INTEGER) - (order.get(b) ?? Number.MAX_SAFE_INTEGER)
    );
  };

  const setActiveId = (id: string | null): boolean => {
    if (active === id) return false;
    active = id;
    notify();
    return true;
  };

  const focusFirst = (): boolean => {
    const index = items.findIndex((item) => !item.disabled);
    if (index < 0) return false;
    return setActiveId(items[index]!.id);
  };

  const focusLast = (): boolean => {
    for (let index = items.length - 1; index >= 0; index--) {
      if (!disabledAt(index)) return setActiveId(items[index]!.id);
    }
    return false;
  };

  const singleSelect = (id: string): boolean => {
    selection = [id];
    anchor = id;
    notify();
    return true;
  };

  const rangeSelect = (fromId: string, toId: string): boolean => {
    const from = indexOf(fromId);
    const to = indexOf(toId);
    if (from < 0 || to < 0) return false;
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    // enabled inside the span; the anchor is the one allowed exception (rule 3)
    const ids = items
      .slice(lo, hi + 1)
      .filter((item) => !item.disabled || item.id === anchor)
      .map((item) => item.id);
    selection = ids;
    notify();
    return true;
  };

  return {
    items: () => items,

    setItems(next) {
      items = [...next];
      notify();
    },

    groups() {
      const buckets = new Map<string, CollectionItem[]>();
      const ungrouped: CollectionItem[] = [];
      for (const item of items) {
        if (item.group) {
          const bucket = buckets.get(item.group);
          if (bucket) bucket.push(item);
          else buckets.set(item.group, [item]);
        } else {
          ungrouped.push(item);
        }
      }
      const result = [...buckets.entries()].map(([id, bucketItems]) => ({
        id,
        items: bucketItems
      }));
      if (ungrouped.length > 0) result.push({ id: UNGROUPED, items: ungrouped });
      return result;
    },

    activeId: () => active,

    setActive(id) {
      if (id === null) return setActiveId(null);
      const index = indexOf(id);
      if (index < 0 || disabledAt(index)) return false;
      return setActiveId(id);
    },

    moveActive(delta, moveOptions = {}) {
      const wrap = moveOptions.wrap ?? true;
      if (items.length === 0) return false;
      if (active === null || !known(active)) {
        return delta > 0 ? focusFirst() : focusLast();
      }
      const from = indexOf(active);
      for (let step = 1; step <= items.length; step++) {
        let next = from + delta * step;
        if (wrap) next = ((next % items.length) + items.length) % items.length;
        else if (next < 0 || next >= items.length) return false;
        if (!disabledAt(next)) return setActiveId(items[next]!.id);
      }
      return false; // everything else is disabled
    },

    focusFirst,
    focusLast,

    selected: () => byDocumentOrder(selection),

    isSelected: (id) => selection.includes(id),

    select(id, selectOptions = {}) {
      const index = indexOf(id);
      if (index < 0 || disabledAt(index)) return false;

      const wantsRange = selectOptions.range ?? false;
      if (mode === 'range' && wantsRange) {
        if (anchor === null || !known(anchor)) return singleSelect(id);
        return rangeSelect(anchor, id);
      }

      const wantsToggle = selectOptions.toggle ?? false;
      if (mode === 'multiple' && wantsToggle) {
        selection = selection.includes(id)
          ? selection.filter((current) => current !== id)
          : [...selection, id];
        anchor = id;
        notify();
        return true;
      }

      return singleSelect(id);
    },

    setRange(fromId, toId) {
      const from = indexOf(fromId);
      const to = indexOf(toId);
      if (from < 0 || to < 0) return 0;
      const lo = Math.min(from, to);
      const hi = Math.max(from, to);
      const ids = items
        .slice(lo, hi + 1)
        .filter((item) => !item.disabled)
        .map((item) => item.id);
      selection = ids;
      notify();
      return ids.length;
    },

    clear() {
      selection = [];
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    snapshot() {
      return { items: [...items], active, selected: byDocumentOrder(selection) };
    }
  };
}
