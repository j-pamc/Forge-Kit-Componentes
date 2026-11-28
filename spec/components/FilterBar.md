# Spec: FilterBar

- Tier: B (Composição) — configKey: `components.defaults.FilterBar`
- Spec source: W3C ARIA APG dialog/listbox patterns; WCAG 2.2: 1.3.1, 2.4.3, 4.1.2
- Status: approved for implementation (2026-11-26)
- Contract: `packages/react/src/FilterBar/component.json`

## 1. Purpose

The filter bar shared by every data component (DataTable, TreeTable, Kanban, Gantt, lists and
galleries). It is always visible above the data, so filters are never hidden behind a toggle.

## 2. Structure DOM

```html
<div class="fkc-filter-bar" data-fkc-active="true" role="group" aria-label="Fields">
  <div class="fkc-filter-bar__search"><!-- Input size=sm, search icon --></div>
  <div class="fkc-filter-bar__quick-filters">
    <span class="fkc-filter-bar__quick-filter"><!-- Chip --></span>
  </div>
  <div class="fkc-filter-bar__chips">
    <span class="fkc-filter-bar__chip" data-fkc-active="true">
      <button class="fkc-filter-bar__chip-edit" type="button">
        <span class="fkc-filter-bar__chip-label">Status: Done</span>
        <span>is not</span>
        <!-- chevron icon -->
      </button>
      <!-- Popover: operator Select + value control -->
      <button class="fkc-filter-bar__chip-remove" type="button" aria-label="Remove Status: Done">
        <!-- x icon -->
      </button>
    </span>
  </div>
  <div class="fkc-filter-bar__actions">
    <button class="fkc-filter-bar__clear" type="button">Clear all</button>
    <span class="fkc-filter-bar__count" aria-live="polite">24 results</span>
  </div>
</div>
```

Parts: `root`, `search`, `chips`, `chip`, `chip-edit`, `chip-label`, `chip-remove`, `actions`,
`field-menu`, `field-search`, `field-menu-list`, `field-menu-item`, `field-menu-empty`, `editor`,
`value`, `quick-filters`, `quick-filter`, `panel-form`, `panel-head`, `toggle`, `panel`, `grid`,
`field`, `panel-actions`, `active-count`, `count`, `clear`. Attributes: `data-fkc-active`,
`data-fkc-variant` (`chips` | `panel`).

The `panel` variant replaces the chips row with a form: the search stays above, a
`Filters ({count})` toggle collapses the fields, and Apply/Reset commit the whole state.

## 3. Props

`fields: FilterField[]` (required) — `value?: FilterState` — `defaultValue?: FilterState` —
`onChange?: (state: FilterState) => void` — `variant?: 'chips' | 'panel'` (default `chips`) —
`applyOnChange?: boolean` (panel only) — `presets?: { name: string; state: FilterState }[]` —
`defaultCollapsed?: boolean` (panel only) —
`quickFilters?: { label: string; state: FilterState }[]` —
`count?: number` — `texts?: FilterBarTexts` — `className?` — `aria-label?`.

Both variants accept the same `fields`/`value`/`onChange` API and `FilterState`; consumers switch
presentation with one prop. `presets` is a saved-filters menu in the chips variant and is also
available in the panel.

`FilterField` comes from `@forgekc/behaviors`: `id`, `label`, `type` (`text | number | date |
select | boolean`), `options?` and `get?`. `FilterState` is `{ search?: string; filters: FilterValue[] }`.

## 4. Behaviour (testable rules)

1. The search field is always visible, uses `Input size="sm"` with the search icon and the
   `filterBar.search` placeholder, and debounces `onChange` by 200 ms. Escape and the clear button
   empty it immediately through the Input contract.
2. Active filters render as chips. A chip shows `Field: value` (for example `Status: Done`) and a
   chevron. Clicking the chip opens a Popover that edits the operator and the value; the Popover is
   a sibling surface, so the chip never nests a button inside another button. The × control removes
   the chip immediately and is named `Remove <chip label>`.
3. The operator options follow the field type: text (`contains`, `is`, `is-not`, `starts-with`,
   `empty`, `not-empty`), number/date (`is`, `is-not`, `gt`, `gte`, `lt`, `lte`, `between`, `empty`,
   `not-empty`), select (`is`, `is-not`, `in`, `empty`, `not-empty`) and boolean (`is`, `is-not`).
   The value control is Select for a single select value, MultiSelect for `in`, NumberInput for
   number, DatePicker for date, Switch for boolean and Input for text. `empty`/`not-empty` hide the
   value control. `between` shows two controls.
4. The "+ Filter" ghost button opens a field menu containing only fields that are not already used.
   Choosing a field adds its default filter and opens its editor. When no field is left the trigger
   is disabled and the menu shows `filterBar.noFields`.
5. `Clear all` is a link button shown only when the search or at least one filter is active. It
   clears both and reports the empty state.
6. `count` drives a reserved `aria-live="polite"` slot (`24 results`); omitting it leaves the slot
   out without shifting the rest of the bar.
7. `quickFilters` render as toggle chips before the active filters. Selecting one replaces the whole
   state with its stored `state`; deselecting it returns the empty state.
8. `value`/`defaultValue`/`onChange` follow the controlled/uncontrolled contract. A controlled bar
   never edits the state by itself, but still reports every requested next state. A controlled
   search that changes from outside replaces the local draft.
9. The bar wraps on narrow widths: search, quick filters, chips and actions are independent flex
   rows with `flex-wrap`. Chips animate in with scale and opacity using the duration/easing tokens;
   the animation is reduced to 1 ms by the tokens under `prefers-reduced-motion`.
10. `useFilteredData(rows, fields, state)` is the memoised React binding of `applyFilters` for
    consumers that keep rows locally.
11. A chip shows `Field: value` (`Status: Done`), followed by a separate operator badge whenever
    the operator is not `is` (for example `is not`), then the chevron. The "+ Filter" menu lists
    unused fields with an icon and a `Search fields` box, plus an active count and `Clear all`.
12. Selecting a `presets` entry replaces the whole state and reports it through `onChange`.
13. `variant="panel"` renders one labelled control per field in a grid (one column on mobile,
    two from 40rem and four from 64rem), with the search above and a collapsible
    `Filters ({count})` toggle (`aria-expanded`/`aria-controls`). Changes are held until Apply;
    Reset clears search and filters. With `applyOnChange` each change commits immediately.
14. External state changes refresh the panel form defaults; its own commits keep focus and typing.

## 5. Filter semantics

- Search matches every `text` and `select` field, case and accent insensitive (`Café` matches
  `cafe`); numbers, dates and booleans are not searched.
- `is`/`is-not` compare numbers numerically, dates by ISO day, booleans by value and text/select
  case/accent insensitively. A select also matches its option label.
- `contains`/`starts-with` are case and accent insensitive. `gt`/`gte`/`lt`/`lte` compare numbers
  numerically and dates as ISO days. `between` is inclusive. `in` accepts an array and matches any
  member. `empty`/`not-empty` treat `null`, `undefined`, an empty string and an empty array as empty.
- All filters are combined with AND. Unknown fields are ignored. With no search and no filters the
  original array is returned untouched.
- `describeFilter(field, filter, locale?)` produces `Status is Done`, localising the operator and
  value from the language part of `locale` (en, pt, es, fr).

## 6. A11y

The search field has an accessible name. Chips are real buttons with names that include the chip
label; the remove control is a separate button. The editor is an ARIA dialog (Popover) with a
Select/MultiSelect, NumberInput, DatePicker, Switch or Input, each with a visible label. Focus
returns to the chip when the Popover closes (Popover contract). The result count is announced
politely from an `aria-live="polite"` slot in both variants. The field-menu search
and the saved-filters trigger have accessible names; the panel toggle exposes `aria-expanded` and
`aria-controls`, and every panel control is named after its field via a real `<label>`.

## 7. Required tests

`applyFilters` for each operator and for search (case/accent insensitive, text/select only);
`describeFilter` for normal, between, in, empty and boolean values; FilterBar adds a chip from the
field menu, edits its operator and value, removes it and calls `onChange` each time; the search
debounces by 200 ms; quick filters, clear all and the count slot; chips presets; and
`useFilteredData` memoisation. For the panel: one control per field, Apply commits, Reset clears,
`applyOnChange`, external state and collapse.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-26",
  "declaration": "No third-party source code consulted or copied; implemented from the ARIA APG dialog and listbox patterns",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/listbox/"
  ],
  "assistedBy": null
}
```
