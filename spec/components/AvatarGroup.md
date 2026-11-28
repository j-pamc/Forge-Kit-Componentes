# Spec: AvatarGroup

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Avatar.tsx`

## 1. Purpose

A row of overlapping avatars that collapses the rest into a "+N" chip.

## 2. Props

`max?: number` (3) · `texts?: { more? }` (context `avatar.more`, else "{count} more") · `children` (Avatars) · `ref` · span attributes.

## 3. Behaviour (testable rules)

1. Shows the first `max` children and, when there are more, a chip "+N" with `role="img"` and an accessible name from the `more` text with `{count}` replaced by the hidden amount.
2. `max` is clamped before slicing: a negative or non-finite value counts as 0 and a fractional value is truncated; `max={0}` shows no avatar and the chip reports the whole count.
3. If the `more` text has no `{count}` placeholder, the hidden amount is appended in parentheses, so the number is never lost.
4. The group overlaps its children: each child except the last carries a negative logical inline-end margin, mirrored in RTL, and the row wraps instead of overflowing a narrow parent.
5. The chip takes its box and font from the group's `--fkc-avatar-size` and `--fkc-avatar-font-size`, so an app can align it with `sm` or `lg` avatars by setting those variables on the group.

## 4. A11y

- The chip is announced as "N more"; each Avatar keeps its own name (`alt` or `name`).
- The chip shows a focus ring with `.fkc-avatar-group__overflow:focus-visible` and keeps a `CanvasText` border in forced colors, because its dashed outline carries the "hidden members" meaning.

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
