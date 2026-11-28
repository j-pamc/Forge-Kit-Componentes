# Spec: Slider

- Tier: A (Núcleo) · configKey: `components.defaults.Slider`
- Spec source: WAI-ARIA slider pattern; WCAG 2.1.1 keyboard
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Slider/component.json`

## 1. Purpose

Chooses a number (or a range of two numbers) by dragging a thumb or using the keyboard.

## 2. Structure DOM

```html
<div class="fkc-slider" data-fkc-orientation="horizontal" data-fkc-size="md" data-fkc-input>
  <span class="fkc-slider__label">Volume</span>
  <div class="fkc-slider__track">
    <span class="fkc-slider__fill" aria-hidden="true"></span>
    <span class="fkc-slider__marks">
      <button type="button" class="fkc-slider__mark" aria-label="50">
        <span class="fkc-slider__tick" aria-hidden="true"></span>
        <span class="fkc-slider__mark-label">50</span>
      </button>
    </span>
    <button type="button" class="fkc-slider__thumb" role="slider" aria-valuenow="40"
      aria-valuemin="0" aria-valuemax="100" aria-orientation="horizontal"
      aria-label="Volume"></button>
    <span class="fkc-slider__tooltip" aria-hidden="true">40</span>
  </div>
  <div class="fkc-slider__inputs">
    <input class="fkc-slider__input" role="spinbutton" aria-label="Volume" value="40" />
  </div>
  <span class="fkc-slider__value" aria-live="off">40</span>
  <input type="hidden" name="volume" value="40" />
</div>
```

The tooltip only exists while a pointer drag is active and `showValue` is set.

Parts: `root`, `label`, `track`, `fill`, `marks`, `mark`, `mark-label`, `thumb`, `value`,
`inputs`, `input`, `tooltip`.
Attributes: `data-fkc-orientation`, `data-fkc-size`, `data-fkc-disabled`, `data-fkc-full`,
`data-fkc-input` (present when a numeric field is shown).

## 3. Props

`value?: number | [number, number]` · `defaultValue?: number | [number, number]` ·
`onChange?: (value: number | [number, number]) => void` · `min?: number` (0) ·
`max?: number` (100) · `step?: number` (1) · `values?: number[]` · `label?: string` ·
`disabled?: boolean` · `orientation?: 'horizontal' | 'vertical'` (horizontal) ·
`showValue?: boolean` (false) · `marks?: Array<number | { value: number; label?: string }>` ·
`input?: boolean | 'start' | 'end'` · `size?: 'sm' | 'md' | 'lg'` (md) · `name?: string` ·
`hint?: string` · `error?: boolean | string` · `errorMessage?: string` · `fullWidth?: boolean`
(false).

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the thumbs with `aria-describedby` |
| error | boolean \| string | — | Marks the control invalid; a string is also used as the message when `errorMessage` is absent |
| errorMessage | string | — | Visible error message; takes precedence over the `error` string |
| fullWidth | boolean | false | Fills the inline size of the container (`data-fkc-full` on the root lifts the field max width) |

## 4. Behaviour (testable rules)

1. Each thumb is a focusable element with `role="slider"`, `aria-valuenow`, `aria-valuemin`,
   `aria-valuemax`, `aria-orientation` and `aria-label` from `label`; range thumbs are named
   `Minimum` and `Maximum` from the message registry.
2. `ArrowRight`/`ArrowUp` increase and `ArrowLeft`/`ArrowDown` decrease by `step`
   (horizontal arrows mirrored under `dir=rtl`), `PageUp`/`PageDown` by 10 steps, `Home`/`End`
   jump to `min` and `max`; values are clamped and snapped to `step`; range thumbs never cross.
3. Pointer: `pointerdown` on the track moves the nearest thumb there and starts a drag with
   pointer capture; `pointermove` updates; `pointerup` ends it.
4. A hidden input with `name` carries the value(s) for forms; `showValue` shows the number with
   `aria-live="off"` and, while a thumb is being dragged, a tooltip with that thumb's value.
5. A disabled slider submits nothing (its hidden inputs are disabled); steps written in exponent form (`1e-7`) keep their decimals instead of rounding to whole numbers.
6. Every mark is a button on the track. Clicking it sets the value to the mark (a range moves the
   nearest thumb), and a bare number is both the position and its accessible name.
7. With `values`, the thumb only ever holds one of those values: pointerdown/pointermove, arrows
   (one entry per press), `PageUp`/`PageDown` (ten entries) and `Home`/`End` (first/last entry)
   all snap to the list. Range thumbs stay ordered inside it.
8. `input` renders a `role="spinbutton"` field beside the track: `true` shows two for a range,
   `'start'` only the first and `'end'` only the second. Typing updates the slider on Enter (and
   on blur), arrow keys step it, out-of-range numbers are clamped, and invalid text keeps the
   committed value and sets `aria-invalid`. Slider changes flow back into the field.
9. Marks, the allowed-values list and the numeric fields never bypass `disabled` or the range
   ordering rules.

## 5. A11y

Two thumbs in a range stay ordered and each announces its own value and bound; every control is
reachable and operable with the keyboard; disabled sliders remove the thumbs from the tab order
and ignore pointer input; the value text is visual only and never announced as a live region.

## 6. Required tests

Roles, values and names (single and range); every keyboard key, RTL mirroring, clamping, snapping
and the no-cross rule; pointer down/move/up on the track with capture and nearest thumb; hidden
input name/value(s); `showValue` with `aria-live="off"` and its drag tooltip; disabled state.
Also: mark clicks (labelled and bare values, range nearest thumb), `values` snapping from the
keyboard and pointer, both-way sync for `input` (single and range, `'start'`/`'end'`), clamping
and invalid text in the field.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/slider/"],
  "assistedBy": null
}
```
