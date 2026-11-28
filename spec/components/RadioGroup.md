# Spec: RadioGroup

- Tier: A (Core) · configKey: `components.defaults.RadioGroup`
- Spec source: APG *Radio Group pattern*; WHATWG HTML (`input[type=radio]`)
- Status: approved for implementation (2026-11-07)
- Contract: `packages/react/src/RadioGroup/component.json`

## 1. Purpose

A single choice among a few options, with a group label.

## 2. DOM structure

```html
<fieldset class="fkc-radio-group" data-fkc-invalid data-fkc-disabled data-fkc-size="md">
  <legend class="fkc-radio-group__legend">Plan</legend>
  <label class="fkc-radio-group__option">
    <input class="fkc-radio-group__field" type="radio" name="…" value="basic">
    <span class="fkc-radio-group__mark" aria-hidden="true"></span>
    <span class="fkc-radio-group__label">Basic</span>
  </label>
  …
  <span class="fkc-field-hint" id="…">…</span>
  <span class="fkc-field-error" id="…">…</span>
</fieldset>
```

Parts: `root`, `legend`, `option`, `field`, `mark`, `label`, `error`. Attributes: `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-orientation`, `data-fkc-size`.

## 3. Props

`options: { value, label, disabled? }[]` (`label` accepts a `ReactNode`), `value?`, `defaultValue?`, `onChange(value: string)` (**value, not event**), `label` (legend, `ReactNode`), `error`, `errorMessage`, `hint`, `required`, `size`, `disabled`, `name`, `orientation`. The ref points at the root `<fieldset>`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the group with `aria-describedby` |
| required | boolean | — | Sets `aria-required` on the fieldset and adds the shared required marker to the legend |
| size | `'sm' \| 'md' \| 'lg'` | `md` | Sets `data-fkc-size` on the root; sizing comes from the component CSS tokens |

## 4. Behavior and keyboard

1. **Native by principle** (platform first, ADR-0001): `type=radio` inputs with a shared `name` — the browser gives a single Tab stop for the group, arrows move **and** select (including RTL), with no code of ours. No roving focus reimplemented.
2. `checked` controls the selection; clicking an option emits `onChange(value)`.
3. `disabled` on the group (disabled fieldset) disables everything; `disabled` on an option disables only that one.
4. `error` → `aria-invalid` on the fieldset + `data-fkc-invalid` + linked `error` part (the radiogroup announces the group).
5. A caller `aria-describedby` is kept next to the generated ids; an option disabled on its own looks disabled; unchecked options have a hover border; the mark border uses the stroke token.
6. `required` adds the shared `RequiredMark` (visible asterisk plus the hidden "(required)" word) and `aria-required` to the fieldset. The fieldset provides the group semantics natively, so no redundant `role="radiogroup"` is set.
7. `label` and each option `label` accept a `ReactNode`, like the Checkbox label.

## 5. A11y

- `fieldset`/`legend` provide the group name (1.3.1).
- State never color alone: the center mark grows + text weight.
- Checked/white contrast validated in T2.8; target ≥ 24px (2.5.8).

## 6. Required tests

Shared name, controlled/uncontrolled, `onChange(value)`, correct selection, option/group disabled, error/aria, legend (`ReactNode`), `RequiredMark`, no explicit `role`, forwarded ref to the fieldset.

## 7. Standalone `Radio`

`Radio` (`packages/react/src/Radio.tsx`, exported from `@forgekc/react`) is the item visual extracted
from RadioGroup. RadioGroup renders one `Radio` per option and wraps it with its own fieldset,
legend and messages; DataTable single selection renders the same `Radio` so both look alike.

```html
<label class="fkc-radio">
  <input class="fkc-radio__control" type="radio" name="…" value="…">
  <span class="fkc-radio__indicator" aria-hidden="true"></span>
  <span class="fkc-radio__label">Basic</span>
</label>
```

Parts: `root` (the label), `control` (the native input), `indicator`, `label` — all customizable via
`classNames`/`styles`, with `className`/`style` on the root and `unstyled` dropping the `fkc-*`
classes. Props: controlled `checked`, `onChange(checked: boolean)` (**value, not event**), `name`,
`value`, `disabled`, `aria-label` (and the other native input attributes, which stay on the input),
plus an optional visible `label`. The ref points at the `<input>`. Arrow keys remain native browser
behaviour: inputs sharing a `name` form one Tab stop and arrows move and select.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/radio/"],
  "assistedBy": null
}
```
