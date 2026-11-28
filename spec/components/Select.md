# Spec: Select

- Tier: A (Núcleo) · Primitives: P2 LayerStack, P6 Typeahead, P7 Positioner, Portal (A40) · configKey: `components.defaults.Select`
- Spec source: W3C ARIA APG — *Select-Only Combobox* pattern; WHATWG HTML (`button`, `select` for the native path); file 05 A7
- Status: approved for implementation (2026-11-08)
- Contrato: `packages/react/src/Select/component.json`

## 1. Purpose

The single choice-list component. It picks one value from a fixed list; `multiple` picks several
values and shows them as chips (with `+N` overflow, clear-all, select-all and a maximum); and
`editable` (with `onSearch` and `creatable`) is the free-text field with suggestions, local or
loaded as the user types.

**Which one to use.** Select with no extra prop replaces the old Select. `Select multiple`
replaces MultiSelect; `Select editable` replaces Combobox (add `creatable` to keep free text).
All modes share the popup list (`OptionListbox`), the positioning, the windowing of long lists,
the `ListOption` model (`description`, `icon`, `group`, `keywords`), `renderOption`/`renderValue`,
check marks and grouped options. MultiSelect and Combobox remain exported as deprecated thin
wrappers for one major version (decision 2026-11-27, T1021).

## When to use

Use Select with `multiple` when the user picks values from a known list, such as team members. Add `creatable` for the occasional new value.

| Question | Select `multiple` | TagsInput |
| --- | --- | --- |
| Free text? | No — picks from the options | Yes — the typed text becomes a tag |
| List of options? | Yes — a known list of options | Optional suggestions only |
| Validation per tag? | No — the options are already known | Yes — `validate` checks each tag |

See [TagsInput](./TagsInput.md) when the user types free text — emails, keywords or labels — and anything typed becomes a tag.

## 2. Structure DOM

```html
<div class="fkc-select" data-fkc-size="md" data-fkc-invalid data-fkc-disabled data-fkc-readonly data-fkc-open>
  <label class="fkc-select__label" id="…">Plan</label>            <!-- optional -->
  <span class="fkc-select__wrap">                                  <!-- internal layout -->
    <button type="button" class="fkc-select__trigger" role="combobox"
            aria-haspopup="listbox" aria-expanded="true" aria-controls="list-id"
            aria-activedescendant="opt-2" aria-busy (while loading) aria-labelledby(when no label prop: id chain)>
      <span class="fkc-select__value-icon" aria-hidden="true">…</span> <!-- selected option icon -->
      <span class="fkc-select__value">Pro</span>                  <!-- or placeholder -->
      <span class="fkc-select__caret" aria-hidden="true"></span>
    </button>
    <button class="fkc-select__clear" aria-label="Clear">×</button> <!-- clearable && value -->
  </span>
  <span class="fkc-select__hint" id="…">…</span>                  <!-- optional -->
  <span class="fkc-select__error" id="…">…</span>                 <!-- optional -->
  <!-- portal: -->
  <div class="fkc-select__list" role="listbox" id="list-id" data-fkc-state="loading|empty|closing?" aria-label?
       data-fkc-placement="bottom-start" style="position:fixed (Positioner)">
    <div class="fkc-select__search-wrap">                          <!-- searchable (default > 10 options) -->
      <input class="fkc-select__search" type="search" aria-label="Search…">
    </div>
    <div role="group" aria-label="Billing">                        <!-- optional groups -->
      <div class="fkc-select__group-label" aria-hidden="true">Billing</div>
      <div class="fkc-select__option" role="option" id="opt-i" aria-selected data-fkc-state="active|disabled">
        <span class="fkc-select__option-icon" aria-hidden="true">…</span>
        <span class="fkc-select__option-content">
          <span class="fkc-select__option-label">Pro</span>
          <span class="fkc-select__option-description">…</span>
        </span>
        <span class="fkc-select__option-check" aria-hidden="true">✓</span> <!-- selected -->
      </div>
    </div>
    <div class="fkc-select__empty">No options</div>               <!-- only when empty and not loading -->
    <div class="fkc-select__no-results">No results</div>          <!-- search with no match -->
  </div>
</div>
```

Parts: `root`, `label`, `wrap`, `trigger`, `field`, `value`, `value-icon`, `caret`, `clear`, `list`, `search-wrap`, `search`, `option`, `option-icon`, `option-content`, `option-label`, `option-description`, `option-check`, `group`, `group-label`, `hint`, `error`, `empty`, `no-results`, `loading`, `mark`, `selectall`, `live`, `more`, `chip`, `chip-label`, `chip-remove`.
Attributes: `data-fkc-size`, `data-fkc-full`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`, `data-fkc-open`, `data-fkc-multiple`, `data-fkc-editable`, `data-fkc-placement`, `data-fkc-state` (`loading`/`empty`/`closing` on the list, `active`/`disabled`/`mixed` on options and the select-all row).

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| options | `ListOption<string>[]` (`value`, `label`, `description?`, `icon?`, `group?`, `disabled?`, `keywords?`) | — | flat model; groups derived via `groupBy` or `option.group` |
| value / defaultValue | `string` (single) · `string[]` (`multiple`) | — | overloaded by the `multiple` prop; unselected = `undefined` / `[]` |
| onChange | `(value: string \| undefined) => void` · `(value: string[]) => void` | — | **value, not event** (file 04) |
| multiple | boolean | false | chips in the trigger with `+N` overflow and clear-all; selects several values; selecting keeps the list open |
| editable | boolean | false | the trigger becomes a text input (Combobox mode); local filter or `onSearch` |
| creatable | boolean | false | Enter with no active option keeps the free text (editable) or adds the free value (multiple/searchable) |
| onCreate | `(value: string) => void` | — | receives the free value accepted when `creatable` is on |
| closeOnSelect | boolean | `true` single / `false` multiple | closes the popup after a selection; multiple keeps it open by default |
| onSearch | `(query) => SelectOption[] \| Promise<SelectOption[]>` | — | remote source for `editable`; debounced and stale-cancelled |
| minChars / debounce | `number` / `number` | 0 / 300 | remote search gate and debounce |
| highlightMatch | boolean | true | wraps the matching substring in `.fkc-select__mark` |
| onSelect | `(option) => void` | — | fires when an option is picked in editable/multiple mode |
| maxSelections | number | — | multiple: further options become disabled |
| max | number | — | alias of `maxSelections` (`max={3}`) |
| selectAll | boolean | false | multiple: first row selects/clears every enabled option (`aria-checked="mixed"`) |
| maxVisibleChips | number | 3 | multiple: chips before the `+N` overflow chip |
| searchValue / defaultSearchValue / onSearchValueChange | string | — | the search text of `editable` + `multiple` (where `value` holds the selected values) |
| placeholder / clearable / loading | string / boolean / boolean | `'Select…'` / false / false | `loading` sets `aria-busy` on the trigger |
| emptyText | string | — | overrides the empty (`select.noOptions`) and no-results (`select.noResults`/`select.noMatches`) texts in every mode |
| groupBy | `(o: SelectOption) => string \| undefined` | — | groups in first-appearance order; `option.group` is used when `groupBy` is absent |
| renderOption | `(option, { selected, active, disabled }) => ReactNode` | — | full control of the row content (the row keeps role/state/click) |
| renderValue | `(option \| undefined) => ReactNode` | — | full control of the trigger value |
| searchable | boolean | `options.length > 10` | search field above the options; filters label, description and keywords (accent-insensitive) |
| className / style / id / data-* | — | — | applied to the root; the trigger keeps its generated id and ARIA wiring |
| native | boolean | false | renders a real `<select>` (mobile-friendly), no popup |
| label / hint / error | string | — | same pattern as Input (file 05 A2 precedent) |
| size | sm \| md \| lg | md | |
| disabled, required, name | — | — | |
| readOnly | boolean | false | value visible/focusable/copyable but never changes: no list opens, `onChange` never fires; `aria-readonly="true"` on the control + `data-fkc-readonly` on the root |
| open / defaultOpen / onOpenChange | boolean / boolean / `(open) => void` | — | Controls whether the list is open, or only its first state |
| texts | `{ placeholder?, clear?, noOptions?, noResults?, search? }` | context `select.*` over defaults | keys in messages.en.json |

Not in v1 (documented): `virtual` (list virtualization lands with P10/T7.7); full ARIA listbox movement of focus (we use **aria-activedescendant with focus kept on the trigger**, per APG select-only).

## 4. Behaviour (testable rules)

1. **Open:** click on trigger toggles; `Alt+ArrowDown`/`Alt+ArrowUp` open; with focus closed, `ArrowDown`/`ArrowUp` open. **`Enter`/`Space` are handled in keydown in both states with `preventDefault`** (closed → open; open → select per rule 5) — deterministic in every environment and immune to the native click double-toggle race (spec amendment during test design, 2026-11-08).
2. **While open, focus stays on the trigger** (APG select-only): `aria-activedescendant` points at the active option; the active option renders `data-fkc-state="active"` and is scrolled into view (`scrollIntoView({ block: 'nearest' })`, guarded).
3. **Navigation:** `ArrowDown`/`ArrowUp` move the active option **wrapping and skipping disabled**; `Home`/`End` jump to first/last enabled; no enabled option → active stays `-1` (no activedescendant).
4. **Typeahead (P6):** printable character (no modifiers) searches the visible option labels; match moves the active option. Alt+Arrows keep their own meaning and never start a search.
5. **Select:** `Enter` or `Space` **while open** selects the active option (`preventDefault` first so the button click does not toggle-close without selecting), calls `onChange(value)`, closes, focus remains on the trigger. Clicking an option does the same.
6. **Close:** `Escape` (via LayerStack) closes and returns focus to the trigger; outside click closes (LayerStack `contains` = root ∪ list); `Tab`/blur closes **without** selecting.
7. **Initial active** when opening: the selected option if present and enabled, else the first enabled option.
8. **Display:** selected option's label in `.fkc-select__value`; when `value` is unset or not found → placeholder. `clearable` + value → clear button; clicking calls `onChange(undefined)` and closes.
9. **Groups:** `groupBy` labels each `role="group"` with `aria-label`; options keep their render order across groups.
10. **Loading:** trigger gets `aria-busy`, list renders with `data-fkc-state="loading"` and **no** "No options" message while loading.
11. **Empty:** not loading and no options → `.fkc-select__empty` with the `select.noOptions` text.
12. **Native path:** `native` renders `<select>` (label `for` association works — native is labelable), same hint/error/size/disabled contract, no portal/keyboard layer.
13. **Controlled:** `open`/`value` follow props; `onOpenChange` fires on every transition.
14. **Read-only:** `readOnly` keeps the control focusable and shows the value, but click/`ArrowDown`/`ArrowUp`/`Enter`/`Space` never open the list and no option can be chosen, so `onChange` never fires. The control carries `aria-readonly="true"` and the root `data-fkc-readonly`.
15. A non-native Select submits its value through hidden input(s) named by `name` — one per value in multiple mode (editable or not), so values are never comma-joined; a single editable Select keeps `name` on its text input. Hidden inputs are disabled when the Select is disabled.
16. **Rich rows:** an option may carry `icon`, `description`, `group` and `keywords`; the default row shows the icon, label + muted second-line description and a check icon on the selected option. `renderOption` replaces the row content and receives `{ selected, active, disabled }`.
17. **Groups:** `groupBy` wins, otherwise `option.group` groups; the group name is a visible muted header with a separator and the wrapper keeps `role="group"`/`aria-label`.
18. **Search:** when `searchable` (default when more than 10 options), click, `Enter` or `ArrowDown` opens the popup immediately with the **full list** and the focus in the search input; typing filters by label, description and keywords, accent- and case-insensitively, and shows the `select.noResults` text when nothing matches. Re-opening starts from an empty query. Closed typeahead keeps working.
19. **Trigger value:** the selected option's icon is shown before its label; `renderValue` has full control. `className`, `style`, `id` and other rest attributes land on the root, while the trigger keeps its ARIA wiring.
20. **Motion:** the list uses the shared entry animation from the trigger side (`data-fkc-placement`) and animates out (`data-fkc-state="closing"`) before it unmounts.
21. **Selection closing:** `closeOnSelect` defaults to `true` in single mode and `false` in multiple mode. With `false` the popup and focus stay in place after a pick; `Escape` or an outside click still closes. `creatable` accepts the typed free value on `Enter` when no option is active and reports it through `onCreate`.

## 5. A11y

- Name: `label` (via `aria-labelledby` on the trigger) or consumer's `aria-label`/FormField clone; hint/error wired with `aria-describedby`; `aria-invalid` + `data-fkc-invalid` on error.
- `role="combobox"` + `aria-expanded` + `aria-controls`/`aria-activedescendant` only while open (no dangling ids).
- Options expose `aria-selected`; disabled options `aria-disabled`.
- Targets ≥ 24 px (`--fkc-hit-min`); contrast via tokens (T2.8).

## 6. Required tests

Render+label/hint/error aria; open by click / Alt+arrow / ArrowDown (no double toggle on Enter closed); active initialisation (selected → else first enabled); nav wrap + disabled skip + Home/End; typeahead jump (also while closed); Enter/Space select (value not event, closes, no toggle race); Escape via stack returns focus; outside click closes; option click selects; clear (onChange undefined); placeholder fallback; groups via `groupBy` and `option.group`; loading (aria-busy, no empty msg); empty message via context texts; native path; controlled open/value/onOpenChange; disabled. Rich option model: selected check mark, description, icon in the row and trigger, `renderOption`, `renderValue`, search filtering (label/description/keywords, accents) and no-results, rest/id/className/style on the root, animated placement/closing state.

- Multiple: chips before the input; `+N` overflow; clear-all; toggle keeps the list open; select-all and mixed state; `maxSelections`/`max`; hidden input per value; polite live region; check marks on selected rows; `renderOption`/`renderValue`; controlled `open`/`defaultOpen`/`onOpenChange`; Backspace removes the last chip; `closeOnSelect={true}` closes.
- Editable: input trigger; local filter and highlight; `minChars`; exact-match initial active; Enter select + `onSelect`; `creatable` + `onCreate`; Escape close-then-clear; debounced `onSearch` with stale cancellation, loading and search error; controlled text and open; no-matches text.
- Searchable: click/Enter/ArrowDown opens the full list with the search input focused; typing filters; no match shows `noResults` or `emptyText`; reopening resets the query.
- Props: per-option `disabled`; `clearable`; `loading`; option groups; `emptyText`; `renderValue`; `name` with one hidden input per value.

## 7. Multiple mode (merged MultiSelect)

```tsx
<Select
  label="Assignees"
  multiple
  name="assignees"
  selectAll
  maxSelections={4}
  maxVisibleChips={2}
  options={people}
  value={selected}
  onChange={setSelected}
/>
```

- `value`/`defaultValue` are `string[]`; `onChange` receives the full array.
- The trigger is a text input with `role="combobox"`; chips render before it (`fkc-chip`) with a
  named remove button per value, a `+N` overflow chip (`.fkc-select__more`) and a clear-all
  control (`.fkc-select__clear`, `select.clearAll`). Backspace on an empty input removes the last
  chip; typing filters locally; Enter or a click toggles a row, keeps the list open and keeps the
  toggled row active (`closeOnSelect={false}` is the default here).
- `max` (or its alias `maxSelections`) disables the remaining options at the limit; `selectAll`
  adds a first row that selects or clears every enabled option and exposes `aria-checked="mixed"`.
- One hidden input per value carries `name` for forms (also when `editable` is on); `creatable`
  accepts the typed free value on Enter through `onCreate`; every selection/removal is announced
  in a polite live region (`select.selected`, `select.removed`, `select.selectedCount`).
- `aria-multiselectable="true"` on the listbox; every option keeps `aria-selected` and the check
  mark. `renderOption` controls the row and `renderValue` controls each chip.
- `open`/`defaultOpen`/`onOpenChange` work exactly as in single mode (T1213).

## 8. Editable mode (merged Combobox)

```tsx
<Select
  label="Assignee"
  editable
  creatable
  options={people}
  onSearch={(query) => peopleApi.search(query)}
  onSelect={(option) => setAssignee(option)}
/>
```

- The trigger is a text input with `role="combobox"`, `aria-autocomplete="list"` and
  `aria-busy`; focus stays in the input and `aria-activedescendant` points at the active row.
- Without `onSearch`, typing filters local options by label (case-insensitive substring) and
  wraps the first match in `.fkc-select__mark` when `highlightMatch` is on; `minChars` gates the
  popup and `renderOption` replaces the row content.
- With `onSearch`, only its results are shown; the query is debounced (`debounce`), stale
  responses are discarded and a rejection shows `select.searchError` in a `role="alert"` while a
  pending request shows `select.loading` in `.fkc-select__loading`.
- Enter on the active option emits the option label through `onChange`, calls `onSelect`, closes
  and keeps focus. `creatable` keeps free text on Enter when nothing matches.
- Escape closes the list first; a second Escape clears the text. `open`/`defaultOpen`/
  `onOpenChange` work as in every other mode. `editable` + `multiple` renders chips and uses
  `searchValue`/`onSearchValueChange` for the search text while `value` holds the values.

## 9. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/combobox/",
    "https://html.spec.whatwg.org/multipage/input.html#the-select-element"
  ],
  "assistedBy": null
}
```
