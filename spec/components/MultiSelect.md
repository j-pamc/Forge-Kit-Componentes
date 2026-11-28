# Spec: MultiSelect (deprecated — moved to Select with `multiple`)

> **Deprecated (2026-11-27, T1021).** MultiSelect moved to **Select with `multiple`** —
> see `spec/components/Select.md`, section 7. The exported component is now a thin wrapper that
> renders Select with mapped props and keeps the legacy `fkc-multi-select*` classes as aliases
> for one major version.

- Tier: A (Núcleo) · configKey: `components.defaults.MultiSelect`
- Spec source: WAI-ARIA combobox with a multi-select listbox; WCAG 1.3.1
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/MultiSelect/component.json`

## 1. Purpose

Picks several options from a list and keeps the choices visible as removable chips.

**Which one to use.** Use `Select multiple` (Select.md, section 7). It covers everything this
component did — chips, `+N` overflow, clear-all, select-all, `maxSelections`, hidden inputs,
live announcements, grouped options and `renderOption`/`renderValue` — and adds
`open`/`defaultOpen`/`onOpenChange` (T1213). This page documents the deprecated wrapper for
migration; the behaviour below is implemented by Select.

## 2. Structure DOM

```html
<div class="fkc-multi-select" data-fkc-size="md">
  <label class="fkc-multi-select__label" id="…-label" for="…-field">Assignees</label>
  <span class="fkc-multi-select__wrap">
    <span class="fkc-chip" data-fkc-variant="filled">
      <span class="fkc-chip__label">Ada Lovelace</span>
      <button type="button" class="fkc-chip__remove" aria-label="Remove Ada Lovelace">×</button>
    </span>
    <input class="fkc-multi-select__field" role="combobox" aria-expanded="false" />
  </span>
  <span class="fkc-multi-select__hint" id="…-hint">Pick people</span>
  <span class="fkc-multi-select__live fkc-visually-hidden" role="status" aria-live="polite"></span>
</div>
```

The list is portaled to the body (or the closest open dialog) and positioned by the shared positioner.

## 3. Props

`options: Array<{ value: string; label: string; disabled?: boolean }>` (required) · `value?: string[]` · `defaultValue?: string[]` · `onChange?: (value: string[]) => void` · `label?` · `hint?` · `placeholder?` · `error?: boolean | string` · `errorMessage?` · `disabled?` · `required?` · `name?` · `maxSelections?: number` · `selectAll?: boolean` (false) · `size?: 'sm' | 'md' | 'lg'` (md) · `texts?`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| fullWidth | boolean | false | Fills the inline size of the container (`data-fkc-full` on the root lifts the field max width) |
| readOnly | boolean | false | Values can be read, focused and copied; no change handler runs; native `readOnly` and `aria-readonly` on the combobox, `data-fkc-readonly` on the root |

## 4. Behaviour (testable rules)

1. Selected values render as `Chip` components before the text input; the input has `role="combobox"`, `aria-expanded`, `aria-controls` and `aria-activedescendant`; the list is a `listbox` with `aria-multiselectable="true"` and every option has `aria-selected`.
2. Typing filters the options; ArrowDown/ArrowUp move the active option; Enter or a click toggles it and keeps the list open; Escape closes the list; Backspace in the empty input removes the last chip.
3. `maxSelections` disables the remaining options when the limit is reached; `selectAll` adds a first row that selects or clears every enabled option and exposes a mixed state.
4. Lists above 100 options use `useVirtualWindow`; the list renders in the shared `Portal` and uses the Combobox positioner so it is never clipped.
5. `name` renders one hidden input per selected value for forms; every change is announced through a polite live region.
6. The field transition stops under reduced motion and focus keeps an outline in forced-colors mode.

## 5. A11y

The combobox keeps DOM focus while the active option is referenced with `aria-activedescendant`. The listbox is multi-selectable, the select-all row reports `aria-checked="mixed"` when only some enabled options are selected, and selections/removals are announced politely without moving focus. Chips expose a named remove button, and colour is never the only way to read the selected or disabled state.

## 6. Required tests

Chips before the input; combobox/listbox attributes; filtering; ArrowDown/ArrowUp; Enter and click toggle without closing; Escape closes; Backspace removes the last chip; `maxSelections` disables remaining options; select-all first row and mixed state; portal placement; virtualization above 100 options; hidden inputs per value; polite live region; label/hint/error/size/disabled wiring.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"],
  "assistedBy": null
}
```
