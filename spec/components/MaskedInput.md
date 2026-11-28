# Spec: MaskedInput

- Tier: A (Core) · configKey: `components.defaults.MaskedInput`
- Spec source: WHATWG HTML (`input`, `label`, `aria-describedby`); WAI-ARIA APG textbox; WCAG 2.2 3.3.1/4.1.2
- Status: approved for implementation (2026-11-14) · **deprecated in favour of `Input` (2026-11-27)**
- Contract: `packages/react/src/MaskedInput/component.json`

## 1. Purpose

A text field that formats what the user types with a mask such as a phone number or a date. `MaskedInput` is now a thin `@deprecated` wrapper around `<Input mask="…" />`: it forwards native attributes and the ref to the same `<input>`, keeps the `fkc-masked-input` class on the root for styling compatibility, and uses the `fkc-input__*` part classes. New code should use `Input` directly.

## 2. Props

`mask` (required) · `value` / `defaultValue` · `onChange(masked, raw)` · `label`, `hint`, `error`, `errorMessage` · `required`, `disabled`, `name`, `placeholder` · `unmask` (default `false`) · `fullWidth` (default `false`) · `readOnly` (default `false`) · `size` (default `md`).

## 3. Behaviour (testable rules)

1. Typing inserts only characters allowed by the mask at the next free position and adds the literal characters automatically; the displayed text is always a prefix of the mask pattern.
2. Pasting filters the pasted text through the mask; Backspace removes the previous allowed character and any literal before it; the caret stays after the last typed character.
3. `onChange` gets the masked text and the raw characters; the field is invalid when `required` and incomplete.
4. IME composition is not interrupted (the draft stays visible until `compositionend`) and the mask does not break autofill (the native input event is formatted, never blocked).
5. A disabled field does not submit its raw value and is not marked invalid for being required and empty.

## 4. A11y

- Accessible name comes from the associated `<label>`; `hint` and `error` ids are linked with `aria-describedby`.
- `aria-invalid` plus `data-fkc-invalid` when `error` is set or the required mask is incomplete.
- The hidden form input is not focusable and does not replace the visible field's name for assistive technology.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/input.html",
    "https://www.w3.org/WAI/ARIA/apg/patterns/textbox/"
  ],
  "assistedBy": null
}
```
