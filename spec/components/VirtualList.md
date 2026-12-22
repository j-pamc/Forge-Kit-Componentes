# Spec: VirtualList

- Tier: A (Núcleo) · configKey: `components.defaults.VirtualList`
- Spec source: WAI-ARIA listbox and option roles; WCAG 2.2 1.3.1, 2.1.1, 4.1.2
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/VirtualList/component.json`

## 1. Purpose

A long list that renders only the visible rows, with correct scroll height and keyboard navigation.

## 2. Structure DOM

```html
<div class="fkc-virtual-list" role="listbox" tabindex="0" aria-label="List" aria-activedescendant="…-row-3">
  <div class="fkc-virtual-list__spacer" aria-hidden="true"></div>
  <div class="fkc-virtual-list__item" role="option" aria-setsize="1000" aria-posinset="4" data-fkc-active></div>
  <div class="fkc-virtual-list__spacer" aria-hidden="true"></div>
</div>
```

Parts: `root`, `spacer`, `item`. Attributes: `data-fkc-active`.

## 3. Props

`items: unknown[]` (required) · `getKey: (item, index) => string` (required) · `renderItem: (item, index) => ReactNode` (required) · `filterBar?` (`ReactElement<FilterBarProps>`; the consumer passes `<FilterBar fields={…} quickFilters={…} />` and the list clones it with `value`, `onChange` and `count`; the fields are also read from the element because rows are opaque) · `filters?` / `defaultFilters?` / `onFiltersChange?` (controlled and uncontrolled `FilterState`) · `itemHeight?: number` (40 px) · `height?: number` (320 px) · `overscan?: number` (6) · `label?: string` (accessible name; defaults to the `virtualList.label` text) · `onActiveChange?: (index: number) => void`.

## 4. Behaviour (testable rules)

1. The container is `role="listbox"` with an accessible name; only the rows in the window plus `overscan` are in the DOM; two spacer elements keep the scrollbar proportional; every rendered row has `aria-selected`, `aria-setsize` and `aria-posinset`.
2. The window maths come from `useVirtualWindow` with the fixed `itemHeight` and `overscan`.
3. The container is focusable (`tabIndex={0}`); ArrowDown/ArrowUp move the active row and update `aria-activedescendant`; PageUp/PageDown move by a page; Home/End jump to the first and last rows and scroll them into view with `scrollToIndex`.
4. Changing `items` clamps the scroll position; an empty list renders no rows but keeps the label; the component never exceeds its container width.
5. An `itemHeight` of 0 or less is measured as 1 px: no division by zero and rows still render.
6. **Filtering.** Because rows are opaque, filtering uses the `fields` of the composed `filterBar` element; without a bar (or with an empty field list) the items are untouched. `applyFilters` runs before windowing, so `aria-setsize`, the spacers, the active row and `onActiveChange` all use the filtered indexes. `filters` is controlled, `defaultFilters` seeds the uncontrolled state and `onFiltersChange` receives the complete next state.

## 5. Filtering

FilterBar is composed by the consumer, so the component never imports the filter UI:

```tsx
import { FilterBar, VirtualList } from '@forgekc/react';

<VirtualList
  items={people}
  getKey={(person) => person.id}
  renderItem={(person) => person.name}
  filterBar={
    <FilterBar
      fields={[
        { id: 'name', label: 'Name', type: 'text', get: (person) => person.name }
      ]}
      quickFilters={quickFilters}
    />
  }
/>
```

The element is cloned with `value={filters}`, `onChange` (wired to `onFiltersChange`) and `count`. The fields are read from the element because the rows are opaque, so this is the one component where the bar also provides the filtering model.

## 6. A11y

The list keeps one tab stop and exposes the active row through `aria-activedescendant`, so focus never leaves the container. Row positions and the total size are announced even though the other rows are not in the DOM.

## 7. Required tests

Listbox role and accessible name; window plus overscan only; two spacers; `aria-setsize`/`aria-posinset`; scroll moves the window; ArrowDown/ArrowUp/PageUp/PageDown/Home/End and `onActiveChange`; scroll clamping when `items` shrinks; empty list keeps the label; width containment.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"]
}
```
