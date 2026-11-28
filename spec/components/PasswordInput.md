# Spec: PasswordInput

- Tier: A (Núcleo) · configKey: `components.defaults.PasswordInput`
- Spec source: WHATWG HTML password input; WAI-ARIA `meter`
- Status: approved for implementation (2026-11-13) · **deprecated in favour of `Input` (2026-11-26)**
- Contract: `packages/react/src/PasswordInput/component.json`

## 1. Purpose

A password field with a show/hide toggle and an optional strength meter that explains how strong the password is and why. `PasswordInput` is now a thin `@deprecated` wrapper around `<Input type="password" strength …>`: it forwards native attributes and the ref to the same `<input>`, keeps the `fkc-password-input` class on the root for styling compatibility, and uses the `fkc-input__*` part classes. New code should use `Input` directly (whose `strength` also accepts a custom scoring function).

## 2. Props

`value?: string` · `defaultValue?: string` · `onChange?: (value: string) => void` · `label?: string` · `hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `disabled?: boolean` · `required?: boolean` · `fullWidth?: boolean` (default `false`) · `readOnly?: boolean` (default `false`) · `name?: string` · `autoComplete?: string` (default `new-password`) · `size?: 'sm' | 'md' | 'lg'` (default `md`) · `strength?: boolean` (default `false`) · `minStrength?: 0 | 1 | 2 | 3 | 4` (default `0`) · `texts?: { show?: string; hide?: string; strength?: string[] }` (five labels from `Very weak` to `Strong`).

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| fullWidth | boolean | false | Fills the inline size of the container (`data-fkc-full` on the root lifts the field max width) |
| readOnly | boolean | false | The value can be read, focused and copied but not changed; native `readOnly` on the input and `data-fkc-readonly` on the root |
| className, style | string, CSSProperties | — | Applied to the root; every other native input attribute goes to the `<input>` (see `Input`) |

## 3. Behaviour (testable rules)

1. Renders a label, an input of type `password` and a real button that toggles the type to `text`; the button exposes `aria-pressed` and an accessible name from `texts` (`show`/`hide`) and stays in the tab order.
2. The score from 0 to 4 is computed locally by the pure exported `passwordStrength(value)`: length (8 and 12), character classes (lower, upper, digit, symbol) and a short built-in list of very common passwords that score low. No network and no dependency.
3. With `strength`, a meter (`role="meter"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext`) and its label appear under the field and update while typing; the label is announced politely (`aria-live="polite"`) without taking focus.
4. `minStrength` marks the field invalid (`aria-invalid`) when the score is below it and shows the strength message through the existing error/errorMessage convention.
5. The value is never logged or copied to a data attribute.
6. The reveal button does not take focus from the field on press; a revealed password opts out of spellcheck, autocorrect and autocapitalisation; disabling the field hides it again.

## 4. A11y

The label is linked with `htmlFor`/`id`; hint and error are linked with `aria-describedby`. The reveal control is a native button with `aria-pressed` and a name that changes from show to hide. The strength meter is a named `meter` with a text alternative and a polite live label, so the score changes are announced without moving focus.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/input.html",
    "https://www.w3.org/TR/wai-aria-1.2/#meter",
    "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html"
  ],
  "assistedBy": null
}
```
