# Spec: SkeletonTableRow

- Tier: A (Núcleo)
- Spec source: spec/components/Skeleton.md
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Skeleton.tsx`

## 1. Purpose

Rectangle skeletons laid out for table rows.

## 2. Props

`rows?: number` (3) · `columns?: number` (4).

## 3. Behaviour (testable rules)

1. Renders `rows × columns` rectangle skeletons as a fragment; the caller provides the surrounding grid or table cells.
2. `rows` is capped at 100 and `columns` at 20; negative or non-finite counts render nothing.

## 4. A11y

- Decorative and `aria-hidden`.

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
