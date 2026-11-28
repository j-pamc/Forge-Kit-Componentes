# Spec: Heading

- Tier: A (Núcleo)
- Spec source: HTML headings; WCAG 1.3.1
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Heading.tsx`

## 1. Purpose

A semantic heading whose visual size is independent of its level.

## 2. Props

`level: 1 | 2 | 3 | 4 | 5 | 6` (required) · `size?: 'sm' | 'md' | 'lg' | 'xl'` (visual only) · `className?` · `children?`.

## 3. Behaviour (testable rules)

1. Renders `h1`…`h6` according to `level`; the level is never derived from `size`.
2. `size` maps to `data-fkc-size`; without it the CSS default for that element applies.
3. Pure presentational: no state, no handlers.
4. `level` outside 1-6 (an untyped caller) is clamped to the nearest real heading level, and wrapped lines are balanced (`text-wrap: balance`).

## 4. A11y

- Pick `level` from the document outline, not from the look; skipping levels is reported by Lighthouse (heading-order).
- One `h1` per page.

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
