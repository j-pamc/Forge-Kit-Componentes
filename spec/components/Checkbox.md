# Spec: Checkbox and CheckboxGroup

- Tier: A (Core) · configKey: `components.defaults.Checkbox`
- Spec source: WHATWG HTML (`input[type=checkbox]`, `indeterminate`); APG Radio/Checkbox semantics
- Status: approved for implementation (2026-11-07)
- Contracts: `packages/react/src/Checkbox/component.json` and `packages/react/src/CheckboxGroup/component.json`

## 1. Purpose

- **Checkbox:** binary toggle; `indeterminate` for the mixed state (partial select-all).
- **CheckboxGroup:** set of options with a single label (legend) and aggregated validation.

## 2. DOM structure

```html
<div class="fkc-checkbox" data-fkc-invalid data-fkc-disabled data-fkc-state="indeterminate" data-fkc-size="md">
  <label class="fkc-checkbox__control">
    <input class="fkc-checkbox__field" type="checkbox">
    <span class="fkc-checkbox__indicator" aria-hidden="true"></span>
    <span class="fkc-checkbox__label">I agree</span>
  </label>
  <span class="fkc-field-hint" id="…">…</span>
  <span class="fkc-field-error" id="…">…</span>
</div>
```

- **The whole label is the click area** (the input is inside the `<label>`).
- CheckboxGroup: `<fieldset class="fkc-checkbox-group"><legend class="fkc-checkbox-group__legend">…</legend> …options… <span class="fkc-checkbox-group__error">…</span></fieldset>`

Checkbox parts: `root`, `control`, `field`, `indicator`, `label`; hint and error lines use the shared `fkc-field-hint` and `fkc-field-error` classes.
CheckboxGroup parts: `root`, `legend`, `error`.
Attributes: `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-state` (`indeterminate`), `data-fkc-size`.

## 3. Props

**Checkbox:** `checked`/`defaultChecked`, `onChange(checked: boolean)` (**value, not event**), `value`, `indeterminate`, `label`, `error`, `errorMessage`, `hint`, `size`, `name`, `required`, `disabled`. Props extend `InputHTMLAttributes<HTMLInputElement>`: `className`, `style` and the remaining DOM props land on the root `<div>`, while `id`, `name`, `value`, `required`, `autoFocus`, `autoComplete`, `inputMode`, `form` and every `aria-*` stay on the native `<input>`.
**CheckboxGroup:** `options: { value, label, disabled? }[]` (`label` accepts a `ReactNode`), `value?: string[]`, `defaultValue?`, `onChange(values: string[])`, `label` (legend, `ReactNode`), `error`, `disabled`, `name`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the control with `aria-describedby` |
| size | `'sm' \| 'md' \| 'lg'` | `md` | Sets `data-fkc-size` on the root; sizing comes from the component CSS tokens |

## 4. Behavior and keyboard

1. `indeterminate` applies the mixed state to the DOM (`input.indeterminate`, a non-serializable attribute) and sets `data-fkc-state="indeterminate"` on the root. The root attribute follows the mixed state the component tracks, so the next change clears it together with the DOM property (a click resolves to normal `checked`); the DOM property is re-applied from that tracked state after every render, so a value cleared outside the component does not leave the box out of sync.
2. Space toggles (native `input type=checkbox` — browser behavior, not reimplemented; covered by E2E).
3. Group: toggling an option emits the **full array** ordered by `options`.
4. `error` → `aria-invalid` on the input (Checkbox) / on the fieldset (Group), `data-fkc-invalid`, and the shared `fkc-field-error` line with an id linked by `aria-describedby`.
5. On the Checkbox, an `aria-describedby` set by the caller is kept and merged with the ids of the hint and error lines, in that order.
6. `disabled` on the Group disables all options (native disabled fieldset).
7. A long unbroken label shrinks and wraps (`min-inline-size: 0` with `overflow-wrap: anywhere`) instead of overflowing a narrow container.
8. Indicator, checkmark and mixed bar strokes use `--fkc-stroke-2`; the checkmark sizes derive from `--fkc-checkbox-size`, so the mark scales with the `sm`, `md` and `lg` box.
9. In forced-colors mode the checked and mixed marks use the system palette (`Highlight` for the box, `HighlightText` for the mark) so the state stays visible.
10. `className`/`style` and the other DOM attributes belong to the root; only the native control attributes (`id`, `name`, `value`, `required`, `autoFocus`, `autoComplete`, `inputMode`, `form`, `aria-*`) are forwarded to the `<input>` the ref points to.

## 5. A11y

- Accessible name from the label; `aria-hidden` indicator (the native box is the source of the state).
- `indeterminate` natively exposed to assistive technology (`aria-checked=mixed` comes from the input).
- Checked/white pair contrast validated in T2.8; target ≥ 24px.

## 6. Required tests

Controlled/uncontrolled, `onChange(boolean)`, indeterminate (DOM + attribute, cleared by a click and re-applied after a re-render), linked label, error/aria, caller `aria-describedby` merged, disabled, root `style`/rest vs native control attributes, group: emitted array, legend (`ReactNode`), fieldset disabled, aggregated error; stylesheet rules read from the CSS source (label wrapping, stroke tokens, scaled checkmark, forced-colors).

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)",
    "https://www.w3.org/WAI/ARIA/apg/patterns/radio/"
  ],
  "assistedBy": null
}
```
