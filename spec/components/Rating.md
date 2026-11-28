# Spec: Rating

- Tier: A (Núcleo) · configKey: `components.defaults.Rating`
- Spec source: WAI-ARIA `radiogroup`/`radio`; WCAG 1.4.1 use of color
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/Rating/component.json`

## 1. Purpose

Lets the user pick, or shows, a rating from 1 to N stars.

## 2. Structure DOM

```html
<div class="fkc-rating" role="radiogroup" aria-label="Rate this product" data-fkc-size="md">
  <label class="fkc-rating__item">
    <input class="fkc-rating__input" type="radio" name="rating" value="1" aria-label="1 of 5" />
    <span class="fkc-rating__star" data-fkc-filled="true" aria-hidden="true">…</span>
  </label>
  …
  <input class="fkc-rating__field" type="hidden" name="score" value="3" />
</div>
```

Parts: `root`, `item`, `input`, `star`, `field`. Attributes: `data-fkc-size`, `data-fkc-readonly`, `data-fkc-disabled`, `data-fkc-filled`.

Read-only and disabled ratings render a single root with `role="img"` and no radio inputs.

## 3. Props

`value?: number` · `defaultValue?: number` · `onChange?: (value: number) => void` · `max?: number` (5) · `readOnly?: boolean` · `disabled?: boolean` · `label?: string` · `name?: string` · `size?: 'sm' | 'md' | 'lg'` (md) · `required?: boolean` · `texts?: { value? }` (`rating.value`, default `'{value} of {max}'`).

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text rendered after the control and linked by `aria-describedby` |
| error | `boolean \| string` | — | Marks the rating invalid with `aria-invalid`; a string is also the visible message |
| errorMessage | string | — | Visible error line rendered after the control and linked by `aria-describedby` |

## 4. Behaviour (testable rules)

1. Interactive: a radio group (`role="radiogroup"`, `aria-label` from `label`) of `max` radios, each named with `texts.value`; arrows move and select like native radios; Home/End select the first and last; clicking the current value clears it to 0 only when not `required`.
2. `readOnly` or `disabled`: a single `role="img"` element whose `aria-label` is `texts.value` with the current value; no radios.
3. Filled and empty stars use the built-in stroked icon style with a shape difference (filled vs outline), never colour alone.
4. A hidden input with `name` carries the value for forms.
5. Left and Right arrows follow the reading direction (in right-to-left ArrowRight selects the previous star).

## 5. A11y

The interactive control is a native radio group, so it has roving focus, arrow-key selection and form semantics for free. Home/End are handled explicitly. The read-only surface is announced as one image with its value text. Selection is conveyed by the star fill as well as colour (WCAG 1.4.1).

## 6. Required tests

Radiogroup name and radio count/names; arrow, Home and End selection; clearing the current value and the `required` exception; read-only and disabled image labels without radios; filled/outline shape difference; hidden input name and value; text overrides from prop and provider.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/radio/",
    "https://www.w3.org/TR/wai-aria-1.2/#radiogroup"
  ],
  "assistedBy": null
}
```
