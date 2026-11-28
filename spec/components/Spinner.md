# Spec: Spinner — @deprecated Use `Progress shape="spinner"` (spec/components/Progress.md).

- Tier: A (Núcleo) · configKey: `components.defaults.Spinner`
- Spec source: ARIA `role="status"`; file 05 A30
- Status: deprecated — moved to `Progress shape="spinner"` (2026-11-27)
- Contract: `packages/react/src/Spinner/component.json`

## 1. Purpose

Indeterminate busy indicator with an announced status.

## 2. Structure DOM

```html
<span class="fkc-spinner" data-fkc-size="md" role="status" aria-label="Loading…">
  <span class="fkc-spinner__circle" aria-hidden="true"></span>
</span>
```

Parts: `root`, `circle`. Attributes: `data-fkc-size`.

## 3. Props

`size?: 'sm' | 'md' | 'lg'` (md) · `label?: string` (accessible name; defaults to the `spinner.label` text) · `texts?: { label? }`.

## 4. Behaviour (testable rules)

1. `role="status"` always; accessible name = `label` → context `spinner.label` → default `Loading…` (in that precedence).
2. The visual circle is `aria-hidden` (motion comes from CSS; `prefers-reduced-motion` collapses durations globally — file 02).
3. `size` maps to `data-fkc-size` with tokens (`--fkc-spinner-size-*`).
4. Pure presentational: no state, no handlers.
5. The status root carries `aria-busy="true"`, the ring width is a stroke token, and the rotation stops under reduced motion.

## 5. A11y

Announced once via the status role; never the only information (consumers pair it with text or aria-busy, like Button).

## 6. Required tests

role status; name precedence (label > context > default); size attribute; parts/classes; disabled n/a.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/TR/wai-aria-1.2/#status"],
  "assistedBy": null
}
```
