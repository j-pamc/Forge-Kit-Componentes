# Spec: Stack

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Stack.tsx`

## 1. Purpose

One-dimensional flow with token spacing.

## 2. Props

`as?: ElementType` (div) · `direction?: 'row' | 'column'` (column) · `gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'` (md) · `align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline'` · `justify?: 'start' | 'center' | 'end' | 'between' | 'around'` · `wrap?: boolean` (false) · any HTML attribute.

## 3. Behaviour (testable rules)

1. Maps each prop to `data-fkc-direction`, `data-fkc-gap`, `data-fkc-align`, `data-fkc-justify` and `data-fkc-wrap`; spacing comes from `--fkc-space-*` tokens.
2. Other attributes are passed to the rendered element.
3. Children can shrink: the CSS sets `min-inline-size: 0` so content never forces horizontal scroll.
4. The `gap`, `direction`, `align`, `justify` and `wrap` props win over passed data attributes, and children can shrink below their content (`min-inline-size: 0`).

## 4. A11y

- No role is added; choose `as` (for example `ul`) when the content is a list.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": [],
  "assistedBy": null
}
```
