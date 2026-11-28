# Spec: Container

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Container.tsx`

## 1. Purpose

A centered, readable content width with inline padding.

## 2. Props

`as?: ElementType` (div) · `size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'` (lg) · `padding?: 'none' | 'sm' | 'md' | 'lg'` (md) · any HTML attribute.

## 3. Behaviour (testable rules)

1. Maps `size` and `padding` to `data-fkc-size` and `data-fkc-padding`; the widths are tokens, with `max-inline-size` so it never exceeds its parent.
2. `full` removes the width cap. The caps are 40, 48, 64 and 80 rem for `sm`, `md`, `lg` and `xl`; `size` and `padding` always win over a `data-fkc-size` or `data-fkc-padding` passed through the props.
3. The default cap and gutter are owned by the `data-fkc-size` and `data-fkc-padding` rules only (the props always write both attributes); `padding="none"` is a hard zero.
4. A container shrinks inside a narrow parent (`min-inline-size: 0`) and wraps long unbroken content (`overflow-wrap: anywhere`).
5. A container that receives focus (a `tabIndex` or an `onClick` on a focusable root) shows the shared focus ring, and an outline in forced-colors mode.

## 4. A11y

- Layout only. Use `as="main"` or another landmark element when appropriate.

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
