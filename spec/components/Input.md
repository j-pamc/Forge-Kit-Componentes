# Spec: Input

- Tier: A (Core) · Primitives: PressAndFocus · configKey: `components.defaults.Input`
- Spec source: WHATWG HTML (`input`, `label`, `aria-describedby`); WCAG 1.3.1/3.3.1/4.1.2
- Status: approved for implementation (2026-11-07)
- Contract: `packages/react/src/Input/component.json`

## 1. Purpose

Single-line text with label, hint, error, validation, and extras (clear, count, show password).

## 2. DOM structure

```html
<div class="fkc-input [className]" style="…" data-fkc-size="md" [data-fkc-float] [data-fkc-strength] [data-fkc-invalid] [data-fkc-disabled]>
  <span class="fkc-input__label-row">                        <!-- outside the wrap unless floatLabel -->
    <label class="fkc-input__label" for="…">…</label>
    <span class="fkc-form-field__required">*</span><span class="fkc-visually-hidden"> required</span>  <!-- required -->
  </span>
  <span class="fkc-input__wrap">
    <span class="fkc-input__addon fkc-input__addon--before">https://</span>  <!-- addonBefore -->
    <span class="fkc-input__prefix">…</span>
    <span class="fkc-input__content">                          <!-- floatLabel only: label starts after prefix -->
      <span class="fkc-input__label-row fkc-input__float-label [fkc-input__label--float]">…</span>
      <input class="fkc-input__field" id="…" aria-describedby="…" aria-invalid pattern="…">
    </span>
    <span class="fkc-input__suffix">…</span>
    <span class="fkc-input__count" [data-fkc-count-state="warning|danger"]>3/10</span>  <!-- showCount -->
    <button class="fkc-input__clear" aria-label="…">×</button>  <!-- clearable with value only -->
    <button class="fkc-input__toggle" aria-pressed>…</button>   <!-- password only -->
    <span class="fkc-input__addon fkc-input__addon--after">.com</span>  <!-- addonAfter -->
  </span>
  <span class="fkc-input__feedback">                           <!-- strength only -->
    <span class="fkc-input__meter" role="meter" aria-valuenow="0..4" aria-valuetext="…">
      <span class="fkc-input__segment" data-fkc-active>…</span>  <!-- five tracks, up to four filled -->
    </span>
    <span class="fkc-input__strength" aria-live="polite">…</span>
  </span>
  <span class="fkc-input__hint" id="…">…</span>
  <span class="fkc-input__error" id="…">…</span>
  <input class="fkc-input__hidden" type="hidden" name="…" value="…" />  <!-- mask + unmask only -->
</div>
```

Parts: `root`, `wrap`, `label-row`, `label`, `content`, `float-label`, `addon`, `field`, `prefix`, `suffix`, `count`, `clear`, `toggle`, `feedback`, `meter`, `segment`, `strength`, `hint`, `error`, `hidden`.
Attributes: `data-fkc-size`, `data-fkc-full`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`, `data-fkc-float`, `data-fkc-strength`, `data-fkc-addon-before`, `data-fkc-addon-after`, `data-fkc-multiline`, `data-fkc-mask`, `data-fkc-state`, `data-fkc-count`.

`className` and `style` belong to the root; every other native attribute (`pattern`, `min`, `max`, `step`, `inputMode`, …) is typed through `InputHTMLAttributes` and forwarded to the `<input>`; in multiline mode the textarea attributes (`rows`, `cols`, `wrap`, `maxLength`, …) go to the `<textarea>`. The ref also points at the native control.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| type | text \| email \| url \| tel \| password \| search \| number | text | Native |
| value / defaultValue | string | — | Controlled / uncontrolled |
| onChange | (value: string) => void | — | **Receives the value, not the event** |
| label, hint | ReactNode | — | Any node; linked through `htmlFor` / `aria-describedby` |
| error | boolean \| string | — | string is the message |
| required, disabled, readOnly, name, placeholder, autoComplete, maxLength | — | — | Native |
| pattern, min, max, step, inputMode, … | InputHTMLAttributes | — | Native attributes go to the `<input>` (not the root) |
| className, style | string, CSSProperties | — | Applied to the root `.fkc-input` |
| clearable | boolean | false | `clear` button, only with a value; `aria-label` from `input.clear` |
| showCount | boolean | false | `count` part with `{count}/{max}` from `input.count` (no maxLength: `{count}` only); warning at 90%, danger at 100% |
| validate | (v) => string \| undefined \| Promise<…> | — | Returns the message or undefined |
| validateOn | blur \| change \| submit | blur | change = 300ms debounce with stale-result cancellation; submit: integrate with Form (T6.4) |
| size | sm \| md \| lg | md | |
| floatLabel | boolean | false | Label is the placeholder (after any prefix) and floats up on focus/value (scale .85, 160ms) |
| addonBefore, addonAfter | ReactNode | — | Attached, sunken segments with a divider, outside the wrap padding; distinct from `prefix`/`suffix` |
| strength | boolean \| ((value) => 0\|1\|2\|3\|4) | false | Password meter with five tracks (max score 4) and a polite label |
| minStrength | 0\|1\|2\|3\|4 | 0 | Below this score the field is invalid with the strength message |
| mask | string | — | Masks the value: `9` digit, `a` letter, `*` letter or digit, other characters literal |
| unmask | boolean | false | With `name`, submits the raw characters from a hidden input instead of the masked text |
| multiline | boolean | false | Renders a `<textarea>` inside the same frame |
| rows | number | 3 | Textarea rows (multiline only) |
| autoResize | boolean | false | Grows the textarea up to `maxRows` (multiline only) |
| maxRows | number | 12 | Largest height in rows when the textarea grows |
| resize | boolean | false | Allows the user to resize the textarea; false keeps `resize: none` |
| texts | { clear?, showPassword?, hidePassword?, count?, strength?[] } | — | Prop → provider context → registry; the strength labels use `passwordInput.strength*` |

## 4. Behavior

1. **Controlled:** `value` present → no internal state; `defaultValue` → internal state.
2. **Error:** external `error` overrides the `validate` result; always present → `aria-invalid="true"` + `data-fkc-invalid` + `error` part with an id linked via `aria-describedby`.
3. **validate (blur):** runs on blur; the result is applied if the value has not changed (cancellation by sequence).
4. **validate (change):** 300ms debounce; timer cleared on unmount; stale results ignored.
5. **clearable:** button visible only with a non-empty value; click → `onChange('')` and focus returns to the field.
6. **password:** toggle `type` password↔text, `aria-pressed`, texts `input.showPassword`/`input.hidePassword`.
7. **search:** `Escape` with a value → clears (`onChange('')`).
8. **Label:** `<label for>` with its own id (`useId`, SSR-safe). hint/error ids in `aria-describedby` (1.3.1 habit). No label (aria-label only in the app) → not a dev error for now (the app decides), but when `label` comes, it is always associated.
9. Unmounting cancels the pending debounced validation; Escape in a search input clears a stale validation error like the clear button; leaving `type="password"` or disabling hides a revealed value; a read-only field carries `data-fkc-readonly` and a sunken background.
10. **Required:** the label row shows the shared `RequiredMark` (`*` plus the visually hidden form-required text). It sits beside, not inside, the `<label>` so the accessible name stays the label text.
11. **floatLabel:** the label lives inside the field as the placeholder, starts after `prefix`, and gains `fkc-input__label--float` on focus or a non-empty value; CSS moves it with `scale(.85)` and a 160ms transition.
12. **Add-ons:** `addonBefore`/`addonAfter` are attached segments with a sunken background and a divider; `prefix`/`suffix` stay inside the field without a divider.
13. **Counter:** with `showCount` and `maxLength`, `data-fkc-count-state` is `warning` at 90% and `danger` at 100% of the maximum.
14. **Strength:** `strength` shows a `role="meter"` (0–4, five tracks) and an `aria-live="polite"` label from `texts.strength` or the registry; a custom function supplies the score for the current value. Status animation: hover border, animated focus ring and an error message sliding in (opacity/translate, 120ms).
15. **Mask:** typing inserts only characters accepted by the pattern at the next free slot and adds the literals automatically; paste is filtered, Backspace removes the previous allowed character and the caret follows the edited position. IME composition is not interrupted and autofill is formatted without blocking the native event. `onChange` receives the masked text and, in mask mode, the raw characters too. A `required` mask is invalid until every slot is filled.
16. **Unmask:** with `name` and `unmask`, the visible control has no name and a hidden input carries the raw characters (disabled together with the field); without `unmask`, the visible control submits the masked text.
17. **Multiline:** `multiline` renders a `<textarea>` with the same label, hint, error, counter, states and add-ons as the single-line field. `rows`, `autoResize`/`maxRows` and `resize` behave as the old Textarea: the height follows the content up to `maxRows`, then scrolls, and the caller `aria-describedby` is kept next to the generated ids. The counter uses `textarea.count` and marks the root with `data-fkc-state="warning"` at the limit.

## 5. A11y

- Accessible name: associated label; buttons with `aria-label` from the texts.
- `aria-invalid` + error description (3.3.1); is the count announced in `role=status` at the limit? (here: plain text; LiveRegion in components with announcements — see A3).
- Internal button targets ≥ 24px (`--fkc-hit-min`).
- Contrast: `--fkc-input-border-color-invalid` and placeholder validated in T2.8.

## 6. Required tests

Render, controlled/uncontrolled, onChange(value), ReactNode label/hint, native attributes (pattern/min/max/step/inputMode) on the input, root className/style, label+describedby+invalid, required marker, clearable, password toggle, floatLabel class on value/focus, add-ons, counter warning/danger, local and custom strength levels, validate blur/change with cancellation, Escape in search, disabled/readOnly, texts by context.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://html.spec.whatwg.org/multipage/input.html",
    "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html"
  ],
  "assistedBy": null
}
```
