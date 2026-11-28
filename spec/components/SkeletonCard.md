# Spec: SkeletonCard

- Tier: A (Núcleo)
- Spec source: spec/components/Skeleton.md
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Skeleton.tsx`

## 1. Purpose

A card-shaped loading placeholder made of text skeleton lines.

## 2. Props

`lines?: number` (3) · `className?`.

## 3. Behaviour (testable rules)

1. Renders `lines` text skeletons inside `div.fkc-skeleton__card`.
2. A count below 1 renders nothing and a runaway count is capped at 50.

## 4. A11y

- Decorative and `aria-hidden`; announce loading with a status text or `aria-busy` on the owner.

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
