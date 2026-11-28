# Spec: Progress

- Tier: A (Núcleo) · configKey: `components.defaults.Progress`
- Spec source: ARIA `role="progressbar"` (aria-valuenow/min/max); file 05 A31
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Progress/component.json`

## 1. Purpose

Determinate or indeterminate completion indicator, bar, ring (`circle`) or spinner. The `spinner`
mode absorbs the former `Spinner` component (T1013): an indeterminate ring with its own sizes and
a `status` label.

## 2. Structure DOM

```html
<div class="fkc-progress" data-fkc-shape="bar|circle" data-fkc-variant="primary" data-fkc-state="indeterminate">
  <div class="fkc-progress__track" aria-hidden="true">
    <div class="fkc-progress__fill" style="width: 40%"></div>   <!-- bar -->
  </div>
  <span class="fkc-progress__value">40%</span>                  <!-- showValue -->
</div>
```

For `shape="circle"` the track/fill become an inline SVG (two circles; fill uses `stroke-dasharray`), keeping the same part class names (`fkc-progress__track`, `fkc-progress__fill`).
Parts: `root`, `track`, `fill`, `value`. Attributes: `data-fkc-shape`, `data-fkc-variant`, `data-fkc-state` (`indeterminate`).

## 3. Props

`value?: number` (0) · `max?: number` (100) · `shape?: 'bar' | 'circle' | 'ring' | 'spinner'` (bar; `ring` is an alias of `circle`, `spinner` is the merged Spinner) · `size?: 'sm' | 'md' | 'lg'` (md, spinner only) · `orientation?: 'horizontal' | 'vertical'` (horizontal, bar only) · `indeterminate?: boolean` (false) · `showValue?: boolean` (false) · `variant?: 'primary' | 'success' | 'danger'` (primary) · `label?: string` (accessible name, default `Progress`? — no: use `aria-label` only when provided; otherwise the consumer names it; **test covers provided label**; for `spinner` it overrides the status label) · `texts?: { value?, label? }` for the `{percent}%` template and the `spinner` status label.

## 4. Behaviour (testable rules)

1. `role="progressbar"`; **determinate:** `aria-valuenow` = clamped `value` (0..max), `aria-valuemin="0"`, `aria-valuemax={max}`; **indeterminate:** `aria-valuenow` **omitted**, `data-fkc-state="indeterminate"`.
2. Clamping: `value < 0` → 0; `value > max` → `max` (both in aria and fill width).
3. Fill width = `(clamped / max) * 100%` (bar, inline style); circle uses `stroke-dasharray` proportional (assert the computed percent is exposed as `data-fkc-percent` for testability in both shapes).
4. `showValue` renders `.fkc-progress__value` with `{percent}%` (round to integer); hidden otherwise.
5. `variant`/`shape` map to their data attributes (style contract).
6. A non-finite `value` (NaN, Infinity) reads as 0 instead of writing `aria-valuenow="NaN"`.

## 5. A11y

- Accessible name via `aria-label` (when provided); value semantics per APG; indeterminate never fakes a number (WCAG honesty).
- Percent text visible only when asked (`showValue`), otherwise the value lives in ARIA.

## 6. Required tests

Determinate ARIA trio + percent data attribute + fill width; clamping low/high; indeterminate omits aria-valuenow + state attr; showValue text (template from context); shape circle renders svg with parts; variants/shapes attributes; label via aria-label.

## 7. Merged mode: spinner (from Spinner)

`shape="spinner"` renders the former Spinner: an indeterminate ring, `role="status"`,
`aria-busy="true"`, no value attributes, and the name from `label` → `texts.label` → context
`spinner.label` → `Loading…`. `size` picks the diameter (`sm` → 16, `md` → 20, `lg` → 32) through
`--fkc-spinner-size`, which now has a root default (T1264). The ring is `aria-hidden`, stops under
reduced motion, and carries `fkc-progress__circle` plus the legacy `fkc-spinner__circle` alias.

```html
<div class="fkc-progress fkc-spinner" data-fkc-shape="spinner" data-fkc-size="lg"
     role="status" aria-busy="true" aria-label="Saving…">
  <span class="fkc-progress__circle fkc-spinner__circle" aria-hidden="true"></span>
</div>
```

## 8. Ring alias

`shape="ring"` is the same SVG indicator as `shape="circle"`, kept as the preferred name for the
round progress shape. Both values emit their own `data-fkc-shape` and share the track/fill parts.

```html
<div class="fkc-progress" data-fkc-shape="ring" role="progressbar"
     aria-valuenow="25" aria-valuemin="0" aria-valuemax="100" data-fkc-percent="25">
  <svg class="fkc-progress__track" viewBox="0 0 42 42" aria-hidden="true">…</svg>
</div>
```

## 9. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/TR/wai-aria-1.2/#progressbar"],
  "assistedBy": null
}
```
