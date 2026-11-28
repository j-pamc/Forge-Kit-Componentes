# Spec: OTPInput

- Tier: A (Núcleo) · configKey: `components.defaults.OTPInput`
- Spec source: WHATWG HTML `autocomplete="one-time-code"`; WAI-ARIA `group`
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/OTPInput/component.json`

## 1. Purpose

A one-time-code field made of N single-character boxes with paste, auto-advance and a single accessible group.

## 2. Structure DOM

```html
<div class="fkc-otpinput" role="group" aria-label="Verification code" data-fkc-size="md">
  <span class="fkc-otpinput__label">Verification code</span>
  <div class="fkc-otpinput__boxes">
    <input class="fkc-otpinput__box" maxlength="1" inputmode="numeric" autocomplete="one-time-code" aria-label="Digit 1 of 6" />
    <input class="fkc-otpinput__box" maxlength="1" inputmode="numeric" autocomplete="off" aria-label="Digit 2 of 6" />
  </div>
  <span class="fkc-otpinput__error">Wrong code</span>
  <input type="hidden" name="code" value="123456" />
</div>
```

Parts: `root`, `label`, `boxes`, `box`, `error`. Attributes: `data-fkc-size`, `data-fkc-full`, `data-fkc-invalid`, `data-fkc-disabled`.

## 3. Props

`length?: number` (6) · `value?: string` · `defaultValue?: string` · `onChange?: (value: string) => void` · `onComplete?: (value: string) => void` · `type?: 'numeric' | 'alphanumeric'` (numeric) · `mask?: boolean` (false) · `label?: string` · `error?: boolean | string` · `errorMessage?: string` · `hint?: string` · `required?: boolean` · `fullWidth?: boolean` (false) · `disabled?: boolean` · `name?: string` · `autoFocus?: boolean` · `size?: 'sm' | 'md' | 'lg'` (md) · `texts?: { digit?: string; group?: string }`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the boxes with `aria-describedby` |
| required | boolean | — | Sets `aria-required` on the group and adds the shared required marker to the label |
| fullWidth | boolean | false | Fills the inline size of the container (`data-fkc-full` on the root lifts the field max width) |

## 4. Behaviour (testable rules)

1. Root is `role="group"` with `aria-label` from `label`; each box is an `input` with `maxLength` 1, `inputMode` numeric or text, `autoComplete="one-time-code"` on the first box, and an accessible name like `Digit 1 of 6` built from `texts.digit`.
2. Typing a valid character fills the box and moves focus to the next; Backspace on an empty box moves to the previous and clears it; ArrowLeft/ArrowRight move between boxes (mirrored under `dir="rtl"`); Home/End go to the first/last box.
3. Pasting a code fills the boxes from the focused one on, ignoring characters not allowed by `type`; `onChange` gets the joined value; `onComplete` runs once when all boxes are filled.
4. A hidden input with the given `name` carries the joined value for forms.
5. IME composition must not advance focus.
6. `onComplete` is not called for a code already complete at mount, only when a change completes it; a disabled field does not submit its code.

## 5. A11y

A single group exposes the accessible name; every box has its own position label (`Digit n of N`), so screen-reader users know where they are. Invalid state is exposed with `aria-invalid` and the error message is linked through `aria-describedby`; disabled is exposed on the group and on every box. Masked boxes still keep the position labels.

## 6. Required tests

Group name and role; box count, `maxLength`, `inputMode`, autocomplete and accessible names; typing and auto-advance; invalid characters; Backspace; arrows in LTR and RTL; Home/End; IME composition; paste filtering and `onChange`; `onComplete` once; hidden form input; sizes, mask, error and disabled.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/input.html",
    "https://www.w3.org/TR/wai-aria-1.2/#group"
  ],
  "assistedBy": null
}
```
