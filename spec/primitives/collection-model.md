# Spec: CollectionModel (P8)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (pure data, no DOM)
- Spec source: APG Listbox (selection and focus separation), APG Grid/Tree (the consumers to come)
- Status: approved for implementation (2026-11-08)
- First consumer: W7 DataTable (T7.4 selection); Select/Combobox keep their local state until a migration is justified

## 1. Purpose

The selection and virtual-focus brain of any collection: a list of items with ids, optional groups and disabled flags; a **single/multiple/range** selection with an anchor; and an **active id** (virtual focus for `aria-activedescendant` surfaces) that moves independently of DOM focus.

## 2. API

```ts
interface CollectionItem { id: string; disabled?: boolean; group?: string }
type SelectionMode = 'single' | 'multiple' | 'range';

interface CollectionOptions {
  mode?: SelectionMode;                       // default 'single'
  selected?: string[];                        // initial selection
  active?: string | null;                     // initial virtual focus
}

interface CollectionModel {
  items(): CollectionItem[];                  // live list (setItems replaces it)
  setItems(items: CollectionItem[]): void;
  groups(): { id: string; items: CollectionItem[] }[];  // in document order, ungrouped last

  activeId(): string | null;
  setActive(id: string | null): boolean;      // false when unknown/disabled
  moveActive(delta: 1 | -1, options?: { wrap?: boolean }): boolean; // skips disabled
  focusFirst(): boolean;                      // first enabled
  focusLast(): boolean;

  selected(): string[];
  isSelected(id: string): boolean;
  select(id: string, options?: { toggle?: boolean; range?: boolean }): boolean;
  setRange(fromId: string, toId: string): number;  // enabled ids selected, in order
  clear(): void;

  subscribe(listener: () => void): () => void;    // any change (items/active/selection)
  snapshot(): { items: CollectionItem[]; active: string | null; selected: string[] };
}

createCollection(options?: CollectionOptions): CollectionModel
```

## 3. Behaviour (testable rules)

1. **Unknown ids are rejected, never invented:** `setActive`/`select` on an unknown id returns `false` and changes nothing.
2. **Virtual focus skips disabled** (`moveActive`, `focusFirst/Last`); with `wrap: false` movement stops at the ends (returns `false` when it cannot move); `setActive` refuses a disabled id.
3. **Selection modes:**
   - `single` — `select(id)` replaces the selection (the anchor follows);
   - `multiple` — `select(id)` replaces, `select(id, { toggle: true })` adds/removes (the anchor follows);
   - `range` — `select(id, { range: true })` selects every **enabled** item between the anchor and `id` (inclusive, document order, anchor included even if it is now disabled); without an anchor a range select behaves like a single select. `setRange(from, to)` is the explicit form and returns how many ids it selected.
4. **Disabled items are never selected** by any path (clear is the only way they leave — they were never in).
5. **`clear()`** empties the selection (not the items, not the active id).
6. **Notifications:** every successful mutation notifies subscribers once (failed mutations notify zero times); `subscribe` returns an unsubscribe that is idempotent; the model never calls a listener with arguments (read via `snapshot()`).
7. **Order:** `selected()` and `setRange` results follow **document order**, not click order.
8. **Groups** are a view: `groups()` buckets by `item.group` (ungrouped items keep their relative order at the end); changing groups never changes selection.

## 4. A11y

- The model is the source for `aria-activedescendant` (active id) and `aria-selected` (selection) in the DOM components — it never touches the DOM itself (L2 rule).

## 5. Required tests

setItems + live list + groups (order, ungrouped last); active set/refuse disabled/unknown; moveActive skip + wrap + no-wrap ends; focusFirst/Last; single/multiple toggle/range anchor semantics and inclusive order; disabled never selected; clear; subscribe fires once per success, zero on failure, unsubscribe idempotent; snapshot shape; document-order guarantees.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG listbox/grid selection and focus descriptions",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/listbox/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/grid/"
  ],
  "assistedBy": null
}
```
