# Spec: Switch

- Tier: A (Core) · configKey: `components.defaults.Switch`
- Spec source: APG *Switch pattern* (`role="switch"`, `aria-checked`)
- Status: approved for implementation (2026-11-07)
- Contract: `packages/react/src/Switch/component.json`

## 1. Purpose

Toggle with **immediate effect** (no waiting for submit). In forms with submit, prefer Checkbox.

## 2. DOM structure

```html
<span class="fkc-switch" data-fkc-disabled data-fkc-invalid data-fkc-loading data-fkc-size="md">
  <button class="fkc-switch__field" role="switch" aria-checked="true" aria-busy id="…">
    <span class="fkc-switch__thumb" aria-hidden="true">
      <span class="fkc-switch__spinner"></span>
    </span>
  </button>
  <label class="fkc-switch__label" for="…">Notifications</label>
  <span class="fkc-switch__state" aria-hidden="true">On</span>
</span>
```

Parts: `root`, `field`, `thumb`, `spinner`, `label`, `state`.
Attributes: `data-fkc-disabled`, `data-fkc-invalid`, `data-fkc-loading`, `data-fkc-size`. The ref points at the switch `<button>`.

## 3. Props

`checked?`, `defaultChecked?`, `onChange(checked: boolean)` (value, not event), `label`, `onLabel?`, `offLabel?`, `disabled`, `loading?`, `texts?`, `name?` (hidden input for forms), `id?`, `hint?`, `error?`, `errorMessage?`, `size?`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the control with `aria-describedby` |
| error | boolean \| string | — | Marks the control invalid; a string is also used as the message when `errorMessage` is absent |
| errorMessage | string | — | Visible error message; takes precedence over the `error` string |
| loading | boolean | `false` | Spinner in the thumb + `aria-busy`; clicks are ignored while true |
| size | `'sm' \| 'md' \| 'lg'` | `md` | Sets `data-fkc-size` on the root; sizing comes from the component CSS tokens |

## 4. Behavior and keyboard

1. `button role="switch"` — **aria-checked** is the state; Enter/Space trigger (native to the button).
2. Click toggles and calls `onChange` immediately (controlled: the parent decides).
3. `onLabel`/`offLabel`: visible text of the current state, `aria-hidden` (the state is already in aria-checked — no duplication for assistive technology).
4. **The label describes the effect, not the state** ("Notifications", not "On") — the app's responsibility; documented.
5. `disabled` → `disabled` on the button + `data-fkc-disabled`.
6. A disabled switch does not submit its hidden input; a checked disabled switch keeps the on colour at half strength.
7. `error`/`errorMessage` → `aria-invalid` on the button and `data-fkc-invalid` on the root, with the CSS error edge.
8. A consumer `aria-describedby` stays on the button and is merged with the hint and error ids.
9. `loading` renders a spinner inside the thumb, sets `aria-busy` on the button and `data-fkc-loading` on the root, announces the `switch.loading` text, and ignores clicks until it ends.

## 5. A11y

- Accessible name via `<label for>` (button is labelable).
- State exposed via `aria-checked`; never color alone (thumb moves + state text).
- On/off pair contrast validated in T2.8; target ≥ 24px.

## 6. Required tests

`role=switch` + `aria-checked`, `onChange(boolean)`, controlled, accessible name from the label, visible `onLabel/offLabel` with `aria-hidden`, Enter/Space (native), disabled, hidden input name, ref on the button, merged consumer `aria-describedby`, `error`/`data-fkc-invalid`, and `loading` (spinner, `aria-busy`, no toggle).

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/switch/"],
  "assistedBy": null
}
```
