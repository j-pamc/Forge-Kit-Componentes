# Spec: NumberInput

- Tier: A (Núcleo) · configKey: `components.defaults.NumberInput`
- Spec source: WAI-ARIA spinbutton; file 05 A42
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/NumberInput/component.json`

## 1. Purpose

A numeric field with step buttons, keyboard stepping and locale-aware formatting.

## 2. Structure DOM

```html
<div class="fkc-number-input" data-fkc-size="md">
  <label class="fkc-number-input__label" for="qty-field">Quantity</label>
  <div class="fkc-number-input__control">
    <input
      id="qty-field"
      class="fkc-number-input__field"
      type="text"
      inputmode="decimal"
      role="spinbutton"
      aria-valuenow="1"
      aria-valuemin="0"
      aria-valuemax="99"
    />
    <button type="button" class="fkc-number-input__decrement" aria-label="Decrement" tabindex="-1">−</button>
    <button type="button" class="fkc-number-input__increment" aria-label="Increment" tabindex="-1">+</button>
  </div>
  <span class="fkc-number-input__hint" id="qty-hint"></span>
  <span class="fkc-number-input__error" id="qty-error"></span>
</div>
```

Parts: `root`, `label`, `control`, `field`, `increment`, `decrement`, `hint`, `error`. Attributes: `data-fkc-size`, `data-fkc-full`, `data-fkc-invalid`, `data-fkc-disabled`.

## 3. Props

`value?: number | null` · `defaultValue?: number | null` · `onChange?: (value: number | null) => void` · `min?: number` · `max?: number` · `step?: number` (default 1) · `precision?: number` · `label?: string` · `hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `disabled?: boolean` · `readOnly?: boolean` · `required?: boolean` · `name?: string` · `locale?: string` · `format?: Intl.NumberFormatOptions` · `showButtons?: boolean` (default true) · `size?: 'sm' | 'md' | 'lg'` (md) · `fullWidth?: boolean` (default false; fills the container inline size) · `texts?: { increment?; decrement? }`.

The `texts` keys carry English defaults (`Increment`, `Decrement`) and accept a `ForgeKCProvider` override under the `numberInput.*` namespace. `locale` defaults to the provider locale.

## 4. Behaviour (testable rules)

1. The field is a text input with `inputMode="decimal"` and `role="spinbutton"` plus `aria-valuenow`, `aria-valuemin` and `aria-valuemax`; the increment and decrement buttons have accessible names from `texts` and `tabIndex={-1}` so the field stays one tab stop.
2. ArrowUp/ArrowDown change the value by `step`, PageUp/PageDown by ten steps, and Home/End jump to `min`/`max` when defined; the result is rounded to `precision` and clamped to `min` and `max`.
3. Typing is free text; on blur the text is parsed with the locale decimal separator and reformatted with `Intl.NumberFormat`; unparsable text becomes `null` and the field is invalid.
4. `onChange` receives a number or `null`, never a string; the displayed text uses `locale` and `format` (for example currency).
5. Text typed back into a formatted field keeps working: currency symbols and units around the number are ignored when it is parsed, while words (`12abc`) stay invalid.

## 5. A11y

The input exposes the spinbutton role and the current value and range, so assistive technology announces the numeric state. The label is linked with `for`/`id`, and the hint and error use `aria-describedby` with `aria-invalid` on the field. The step buttons are real buttons with accessible names but are removed from the tab order, so the whole control remains one tab stop; keyboard stepping works from the field. Invalid text never removes focus and is announced through the usual error convention.

## 6. Required tests

Spinbutton role, `inputMode`, aria values and linked label; button accessible names, type and `tabIndex`; ArrowUp/ArrowDown, PageUp/PageDown, Home/End, clamping and precision; locale decimal parsing and reformatting on blur; unparsable text becomes `null` with `aria-invalid`; `onChange` receives only number or `null`; locale and `format` display; texts override and locale pack; hint/error wiring; disabled/readOnly; required and name.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/",
    "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/"
  ],
  "assistedBy": null
}
```
