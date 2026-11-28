# Spec: VisuallyHidden

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/VisuallyHidden.tsx`

## 1. Purpose

Content for assistive technology only.

## 2. Props

`as?: ElementType` (span) · any HTML attribute.

## 3. Behaviour (testable rules)

1. Applies `fkc-visually-hidden`: clipped to one pixel and out of the layout, but still focusable and readable by screen readers.
2. The clipped box has `pointer-events: none`, so it cannot swallow a click.

## 4. A11y

- Use for extra names and instructions; never for content that should be hidden from everyone (use `hidden` or `aria-hidden`).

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
