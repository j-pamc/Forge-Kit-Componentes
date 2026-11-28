# Spec: GridItem

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/GridItem.tsx`

## 1. Purpose

A grid child whose column span responds to the Grid container width.

## 2. Props

`as?: ElementType` (div) · `span?: number` (1) · `spanSm?` · `spanMd?` · `spanLg?` (optional overrides) · any HTML attribute.

## 3. Behaviour (testable rules)

1. Sets `--fkc-grid-span` and, when given, `--fkc-grid-span-sm|md|lg`; every value is clamped to at least 1.
2. The CSS applies the larger spans as the Grid container grows.
3. `span`, `spanSm`, `spanMd` and `spanLg` are rounded to whole numbers between 1 and 12, so a fraction never collapses the item and a large span never creates implicit tracks.

## 4. A11y

- Layout only; does not change the accessibility tree.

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
