# Spec: Combobox (deprecated — moved to Select with `editable`)

> **Deprecated (2026-11-27, T1021).** Combobox moved to **Select with `editable`** (add
> `creatable` for free text) — see `spec/components/Select.md`, section 8. The exported
> component is now a thin wrapper that renders Select with mapped props and keeps the legacy
> `fkc-combobox*` classes as aliases for one major version.

- Tier: A (Núcleo) · Primitives: P2 LayerStack, P7 Positioner, Portal (A40) · configKey: `components.defaults.Combobox`
- Spec source: W3C ARIA APG — *Combobox with List Auto-Complete* pattern; WHATWG HTML (input); file 05 A8
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Combobox/component.json`

## 1. Purpose

Text field with a filtered suggestion list — local options or remote search (`onSearch`), for cases where Select's closed list is not enough (docs: >~15 items or async data).

**Which one to use.** Use `Select editable` (and `creatable` for free text) — Select.md,
section 8. It covers everything this component did — local filter and highlight, `minChars`,
remote `onSearch` with debounce and stale cancellation, loading/search-error states, `onSelect`,
controlled text and open, and multiple mode with chips — while sharing the option model, check
marks and grouped rows with the other Select modes. This page documents the deprecated wrapper
for migration; the behaviour below is implemented by Select.

## 2. Structure DOM

```html
<div class="fkc-combobox" data-fkc-size data-fkc-invalid data-fkc-disabled data-fkc-readonly data-fkc-open>
  <label class="fkc-combobox__label" for="…">Search</label>       <!-- optional -->
  <span class="fkc-combobox__wrap">
    <input class="fkc-combobox__field" role="combobox" aria-autocomplete="list"
           aria-expanded aria-controls aria-activedescendant aria-busy? aria-invalid aria-readonly?>
    <button class="fkc-combobox__clear" aria-label="Clear">×</button> <!-- clearable && value -->
  </span>
  <span class="fkc-combobox__hint">…</span> <span class="fkc-combobox__error">…</span>
  <!-- portal: -->
  <div class="fkc-combobox__list" role="listbox" data-fkc-state="loading|…">
    <div class="fkc-combobox__option" role="option" aria-selected data-fkc-state="active|disabled">
      <span class="fkc-combobox__mark">Ma</span>tch       <!-- highlightMatch -->
    </div>
    <div class="fkc-combobox__loading" role="status">Loading…</div>  <!-- while busy -->
    <div class="fkc-combobox__empty">No matches</div>                <!-- idle + empty -->
  </div>
</div>
```

Parts: `root`, `label`, `wrap`, `field`, `clear`, `chip`, `chip-label`, `chip-remove`, `list`, `option`, `mark`, `loading`, `hint`, `error`, `empty`.
Attributes: `data-fkc-size`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`, `data-fkc-open`, `data-fkc-state` (list `loading`; option `active`/`disabled`).

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| options | `SelectOption[]` | `[]` | local source (ignored when `onSearch` is given) |
| onSearch | `(q) => SelectOption[] \| Promise<SelectOption[]>` | — | remote source; debounced and **stale-cancelled** |
| value / defaultValue / onChange | string / string / `(text) => void` | — | the INPUT text (file 04: value semantics) |
| onSelect | `(option: SelectOption) => void` | — | fires on a pick; text becomes `option.label` (also emitted via `onChange(label)` so controlled text follows) |
| minChars | number | 0 | popup/search only when `text.length >= minChars` |
| debounce | number (ms) | 300 | remote search debounce (same cancellation rule as Input validate) |
| allowCustomValue | boolean | false | Enter with no match closes and keeps the free text (no onSelect) |
| highlightMatch | boolean | true | wraps the matching substring in `.fkc-combobox__mark` |
| renderOption | `(o) => ReactNode` | — | replaces the default option content (no highlight) |
| loading | boolean | false | merged with the internal pending state of `onSearch` |
| emptyMessage | string | — | overrides the `combobox.empty` text |
| clearable | boolean | false | clear button with the `combobox.clear` text; in multiple mode it clears all values |
| multiple | boolean | false | cumulative with search: the list stays open, picks toggle, selected values render as chips |
| values / defaultValues / onValuesChange | `string[]` / `string[]` / `(values) => void` | `[]` | selected values in multiple mode (the text value/onChange remain the search text) |
| label / hint / error / size / disabled / name / placeholder / required | — | as Input | `rest` (id, aria-*) is forwarded to the **input** (labelable control) for FormField clones |
| readOnly | boolean | false | the value can be read, focused and copied but not changed: the list never opens (click, `ArrowDown`, `Enter`, `Space` do nothing), no change handler fires, the clear button and chip removal are hidden/disabled; the input is `readOnly` with `aria-readonly="true"` and the root carries `data-fkc-readonly` |
| open / defaultOpen / onOpenChange | — | file 04 contract | |
| texts | `{ empty?, loading?, clear?, remove? }` | context `combobox.*` over defaults | `remove` names the chip remove button | |

Not in v1 (documented): `virtual` (list virtualization with P10, same deferral as Select); grouped options (flat list only — use Select for grouped).

## 4. Behaviour (testable rules)

1. **Source:** `onSearch` provided → the list comes only from its results (debounced by `debounce`, sequence-guarded: a stale promise result is discarded); otherwise local filter = case-insensitive **substring** over `label` (empty text → all options).
2. **Opening:** `ArrowDown` on the field opens when `text.length >= minChars`; **typing also opens the list** once `text.length >= minChars` (standard autocomplete; re-filters while open — spec amendment during test design, 2026-11-08); clicking outside or `Escape` closes (LayerStack), blur/`Tab` closes without selecting.
3. **Initial active:** option whose label equals the text (case-insensitive) if present and enabled, else the first enabled option.
4. **Navigation (field keeps focus, aria-activedescendant):** `ArrowDown`/`ArrowUp` move with wrap and disabled skip; `Home`/`End` are left to the text cursor (not handled).
5. **Enter:** open + active → select (preventDefault): `onChange(option.label)`, `onSelect(option)`, close, focus stays in the field. Open + no active + `allowCustomValue` → close keeping text. Open + no active + no `allowCustomValue` → no-op. Closed → not handled.
6. **Escape:** open → not handled by the field (LayerStack closes it); closed + text → clears the text (`onChange('')`, preventDefault) — the documented "closes then clears" sequence.
7. **Busy:** while an `onSearch` promise is pending, or `loading` prop: field `aria-busy`, list `data-fkc-state="loading"` with the `combobox.loading` text in `.fkc-combobox__loading` (role=status), and **no** empty message.
8b. **Search failed:** an `onSearch` promise that rejects (and no options to show) renders `.fkc-combobox__empty[data-fkc-state="error"]` (role=alert) with `combobox.searchError`, never the empty message; a new query clears it.
8. **Empty:** idle, not busy, zero matches → `.fkc-combobox__empty` with `combobox.empty` (or `emptyMessage`/context override).
9. **Clear:** shown when `clearable` and text non-empty; clears text, closes, focus stays in field.
10. **Highlight:** first case-insensitive occurrence wrapped in `<mark class="fkc-combobox__mark">`; disabled by `highlightMatch=false` or replaced by `renderOption`.
11. **Controlled:** `value` and `open` follow props; `onOpenChange` reports every transition.
12. **Deterministic:** same options + keystrokes → same active option.

13. **Multiple (cumulative with search):** with `multiple`, a pick toggles the value and keeps the list open (except when the cleared text no longer meets `minChars`, rule 16); `values`/`defaultValues` hold the selection and `onValuesChange` emits the full array; chips render in the wrap with a remove button per value (`combobox.remove` + label); a chip uses the label of a known option (local or from any earlier remote result) and falls back to the raw value; Backspace on an empty text removes the last chip; `clearable` clears all values. `aria-selected` reflects the chosen options and the listbox is `aria-multiselectable`.
14. **Chosen versus active:** in single mode `aria-selected="true"` marks the option whose label equals the text (the chosen value), and no option is selected while the text does not name one; the keyboard highlight is carried only by `data-fkc-state="active"`, so moving it never reports a selection change.
15. **Consumer handlers:** an `onKeyDown` or `onBlur` arriving through `rest` runs in addition to the internal keyboard/blur handling; neither replaces the other.
16. **Multiple pick and clearing:** a pick clears the search text; when the cleared text is below `minChars` the list closes instead of reopening on an empty query.

## 5. A11y

- The **input** carries `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`/`aria-activedescendant` only while open (no dangling ids).
- Name/description: label via `for`/`id` (input is labelable); FormField clones forward `id`/`aria-describedby`/`aria-invalid` to the input.
- Options: `aria-selected` reports the chosen value(s) and never the keyboard highlight (rule 14), `aria-disabled`; the active option is scrolled into view (`block: 'nearest'`).
- Loading announced by `role="status"`; targets ≥ 24 px; contrast via tokens (T2.8).
- Multiple mode: `aria-multiselectable="true"` on the listbox, `aria-selected` on the chosen options, and the chip remove button is named with `combobox.remove` plus the label; the input stays the single focus target.

## 6. Required tests

Render + label/hint/error + FormField clone wiring; local filter + highlight (+ disabled flag); minChars gate; open by ArrowDown; initial active (exact match vs first enabled); nav wrap/skip; Enter select (onChange+onSelect, closes, focus kept); allowCustomValue paths (match/no-match); Escape two-step (close then clear); outside click; remote debounce + stale cancellation (fake timers, manual promise resolution); busy state (prop and pending); empty with context override; clear button; renderOption; controlled value/open/onOpenChange; disabled.

- Multiple: toggle keeps the list open, emits the full values array, renders a chip, removes it, and Backspace on an empty input removes the last chip.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"],
  "assistedBy": null
}
```
