# Spec: SkeletonList

- Tier: A (Núcleo)
- Spec source: spec/components/Skeleton.md
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Skeleton.tsx`

## 1. Purpose

A stack of text skeleton lines.

## 2. Props

`lines?: number` (4).

## 3. Behaviour (testable rules)

1. Renders `lines` text skeletons as a fragment.
2. `lines` is bounded (0 to 50): negative or non-finite counts render nothing.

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
