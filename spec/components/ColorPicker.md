# Spec: ColorPicker

- Tier: A (Núcleo) · configKey: `components.defaults.ColorPicker`
- Spec source: WCAG 2.2 1.4.1 and 1.4.3; WAI-ARIA slider pattern; Pointer Events
- Status: approved for implementation (2026-11-14); UI redesign CP1 (2026-11-26)
- Contract: `packages/react/src/ColorPicker/component.json`

## 1. Purpose

Chooses a colour with a saturation × brightness plane, hue and alpha strips, a value field and preset swatches, and optionally shows its contrast against a reference colour.

## 2. Structure DOM

Popover mode (default):

```html
<div class="fkc-color-picker" role="group" aria-labelledby="…" data-fkc-variant="popover">
  <span class="fkc-color-picker__label" id="…">Brand color</span>
  <button class="fkc-color-picker__trigger" aria-haspopup="dialog" aria-expanded="false">
    <span class="fkc-color-picker__swatch" aria-hidden="true"></span>
    <span class="fkc-color-picker__trigger-value">#0b5fff</span>
  </button>
  <span class="fkc-field-hint">…</span>
  <input class="fkc-color-picker__hidden" type="hidden" name="brand" value="#0b5fff" />
</div>
```

Clicking the trigger opens the library `Popover` (entry/exit motion included) containing the panel. `variant="inline"` renders the same panel directly in the root.

```html
<div class="fkc-color-picker__panel">
  <div class="fkc-color-picker__area">
    <div role="slider" aria-label="Saturation" aria-valuetext="Saturation 80%, brightness 60%"></div>
    <div role="slider" aria-label="Brightness" aria-valuetext="Saturation 80%, brightness 60%"></div>
    <span class="fkc-color-picker__thumb" aria-hidden="true"></span>
  </div>
  <div class="fkc-color-picker__strip fkc-color-picker__strip--hue" role="slider" aria-label="Hue"></div>
  <div class="fkc-color-picker__strip fkc-color-picker__strip--alpha" role="slider" aria-label="Alpha"></div>
  <div class="fkc-color-picker__row">
    <button class="fkc-color-picker__eyedropper" aria-label="Pick a colour"></button>
    <span class="fkc-color-picker__preview" aria-hidden="true"></span>
    <button class="fkc-color-picker__format" aria-label="Format: HEX">HEX</button>
  </div>
  <div class="fkc-color-picker__fields" role="group" aria-label="Color value" data-fkc-format="hex">
    <span class="fkc-input"><input class="fkc-input__field" aria-label="Hex" /></span>
  </div>
  <div class="fkc-color-picker__swatches">
    <button class="fkc-color-picker__swatch" aria-label="#0b5fff" aria-pressed="true"></button>
  </div>
  <div class="fkc-color-picker__recent">
    <span class="fkc-color-picker__recent-label">Recent colours</span>
    …
  </div>
  <p class="fkc-color-picker__contrast" aria-live="off">
    <span>Contrast</span><span>4.53:1</span><span class="fkc-color-picker__chip">Pass AA</span>
  </p>
</div>
```

Parts: `root`, `label`, `trigger`, `panel`, `area`, `thumb`, `strip`, `eyedropper`, `preview`, `value`, `format`, `swatches`, `swatch`, `recent`, `contrast`, `chip`, `hidden`. The hint and error lines use the shared `fkc-field-hint` and `fkc-field-error` parts.

## 3. Props

`value?: string` · `defaultValue?: string` · `onChange?: (value: string, details: ColorPickerDetails) => void` · `valueFormat?: 'hex' | 'active'` · `variant?: 'popover' | 'inline'` · `format?: 'hex' | 'rgb' | 'hsl'` · `label?: string` · `hint?: string` · `required?: boolean` · `size?: 'sm' | 'md' | 'lg'` · `disabled?: boolean` · `readOnly?: boolean` · `name?: string` · `error?: boolean | string` · `errorMessage?: string` · `swatches?: string[]` · `contrastWith?: string` · `texts?: { … }`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| variant | `'popover' \| 'inline'` | `popover` | Popover uses a field-like trigger and the library popover; inline renders the panel directly |
| format | `'hex' \| 'rgb' \| 'hsl'` | `hex` | Initial format of the fields; the toggle cycles HEX → RGB → HSL and converts the current colour without loss |
| value | string | — | Controlled hex, rgb() or hsl(); an unsupported string is shown as given, without fields |
| onChange | `(value: string, details: ColorPickerDetails) => void` | — | `value` is a lowercase `#rrggbb` (or `#rrggbbaa`) string by default; with `valueFormat="active"` it is the active format's string, as shown. `details` is `{ hex, rgb: { r, g, b, a }, hsl: { h, s, l, a } }` |
| valueFormat | `'hex' \| 'active'` | `hex` | `hex` keeps the hex value in `onChange`; `active` returns the string of the active format (`#4F46E5`, `rgb(…)` or `hsl(…)`) |
| swatches | string[] | chart tokens + black/white | Eight theme chart colours resolved from CSS when available |
| contrastWith | string | — | When absent, the contrast badge is not rendered |
| size | `'sm' \| 'md' \| 'lg'` | `md` | Sets `data-fkc-size` on the root |

Texts come from the `colorPicker.*` registry keys; `texts` overrides them per instance.

### Format examples

The trigger and the hex field always show the value of the active format (the examples below use the lowercase form of the hex value). HSL keeps one decimal for hue, saturation
and lightness (enough to recover every 8-bit channel); alpha is `0–1` in `rgb()`/`hsl()` and an
8-digit suffix in hex, quantised to the same 8-bit value in every format.

| Colour | HEX | RGB | HSL |
| --- | --- | --- | --- |
| Red | `#ff0000` | `rgb(255, 0, 0)` | `hsl(0, 100%, 50%)` |
| Brand blue | `#0b5fff` | `rgb(11, 95, 255)` | `hsl(219.3, 100%, 52.2%)` |
| Indigo | `#4f46e5` | `rgb(79, 70, 229)` | `hsl(243.4, 75.4%, 58.6%)` |
| Brand blue at 50% | `#0b5fff80` | `rgba(11, 95, 255, 0.502)` | `hsla(219.3, 100%, 52.2%, 0.502)` |

A hex → RGB → HSL → hex round trip is stable for every one of those examples and for the whole
8-bit gamut.

## 4. Behaviour (testable rules)

1. The default trigger is a button showing a swatch and the value; clicking it opens the panel in a `Popover` (library entry/exit motion). `variant="inline"` shows the panel without a popover or trigger.
2. The 240px panel contains a 160px saturation × brightness plane with two named `role="slider"` controls. Dragging (with pointer capture) or arrow keys changes saturation (horizontal) and brightness (vertical); arrow keys move 1%, Shift 10%. `aria-valuetext` is `Saturation N%, brightness N%`.
3. Hue (0–360) and alpha (0–100) are horizontal keyboard sliders with round thumbs; alpha below 100% commits an 8-digit hex.
4. The row offers an eyedropper only when `window.EyeDropper` exists, a split preview circle (previous vs current) and a format toggle cycling HEX → RGB → HSL. Below the row the value fields of the active format are shown, built from library `NumberInput` (size `sm`, no spin buttons) or `Input` (size `sm`):
   - HEX: one field with a fixed `#` prefix, 3, 6 or 8 digits, shown in upper case.
   - RGB: `R`, `G`, `B` (0–255 integers) and `A%` (0–100).
   - HSL: `H°` (0–360), `S%`, `L%` (0–100, one decimal) and `A%` (0–100).
   Arrow keys step by 1, Shift with an arrow by 10, Page keys by 10; values clamp to their range on blur. Invalid text keeps the previous value and marks the field invalid. Typed or pasted hex and rgb()/hsl() formulas are accepted; a pasted formula is spread into the fields. The trigger and the hex field always show the active format.
5. Swatches are 20px circles with a selected ring; duplicate entries each render their own button. The last six committed colours are kept in `sessionStorage` and shown in a recent-colours row.
6. With `contrastWith`, the badge shows the WCAG 2.x ratio and a Pass AA / Fails AA chip; without a supported reference it shows `colorPicker.contrastUnavailable`. The badge is not a live region, so dragging never announces every ratio change.
7. A hidden input with `name` carries the committed value; controlled values are shown and submitted as given, including unsupported ones. `disabled` blocks the trigger and every panel control; `readOnly` exposes the state and prevents changes.
8. Thumbs animate over 60ms, except while a pointer drag is active (`data-fkc-dragging`).

## 5. A11y

The group is named by the visible label; the trigger, area sliders, strips, eyedropper, value field, format toggle and swatches are all keyboard-operable with registry labels. The value field exposes `aria-invalid`/`aria-describedby` and `aria-required`; the required marker is shared with FormField. The contrast result is text plus a chip, never colour alone.

## 6. Required tests

Trigger/popover and inline variants; area drag and keyboard steps; hue and alpha keyboard changes; format cycle and typed formats; HEX/RGB/HSL display values and hex → rgb → hsl → hex round trips (opaque and translucent, alpha 0–1 in RGB/HSL); the uncontrolled initial format matching `format`; invalid hex; swatch selection, default swatches and the recent row; eyedropper support and absence; contrast pass/fail/unavailable and optionality; hidden input, controlled and unsupported values; disabled and read-only; required marking; CSS geometry and forced-colors focus.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/slider/",
    "https://www.w3.org/TR/WCAG22/"
  ],
  "assistedBy": null
}
```
