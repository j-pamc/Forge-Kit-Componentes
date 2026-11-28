# Spec: Label

- Tier: A (Núcleo)
- Spec source: Design tokens (typography)
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Label.tsx`

## 1. Purpose

A text style for field captions outside a form control.

## 2. Props

`size?: 'sm' | 'md'` (md) · `className?` · `children?`.

## 3. Behaviour (testable rules)

1. Renders a `span.fkc-label` with `data-fkc-size`.
2. It is not an HTML `label`: it never associates with a control.
3. Long identifiers wrap inside a narrow container (`overflow-wrap: anywhere`).

## 4. A11y

- Use `FormField` or the component `label` prop to name controls; `Label` is visual only.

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
