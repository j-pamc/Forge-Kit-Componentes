# Spec: Grid

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Grid.tsx`

## 1. Purpose

A column grid that owns the container-query context for its items.

## 2. Props

`as?: ElementType` (div) · `columns?: number` (12, minimum 1) · `gap?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'` (md) · any HTML attribute.

## 3. Behaviour (testable rules)

1. Sets `--fkc-grid-columns` (clamped to at least 1) and `data-fkc-gap`.
2. Items respond to the grid container width, not the viewport (see GridItem). Responsive `columns` and `gap` follow the nearest layout container around the grid (Container, Stack or an outer Grid), because a container cannot query its own size; a grid with no such ancestor keeps its `base` values.
3. `columns` is a whole number from 1 to 12 (fractions are rounded) and the `gap` prop wins over a passed `data-fkc-gap`; a focused grid or cell shows the focus ring and long words wrap inside a cell.

## 4. A11y

- Layout only; DOM order must match the reading order because the grid does not reorder.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": []
}
```
