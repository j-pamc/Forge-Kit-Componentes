# Spec: Portal

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Portal.tsx`

## 1. Purpose

Renders children into `document.body` (or a given container), safely during SSR.

## 2. Props

`container?: Element | null` (default `document.body`; pass an open `<dialog>` so content is not inert) · `children`.

## 3. Behaviour (testable rules)

1. On the server and on the first client pass it renders only a hidden anchor span; children mount after the first effect.
2. If the origin has a `dir` different from `<html>`, children are wrapped in `<div dir style="display: contents">` so RTL survives the move to the end of `<body>`.
3. Inside a modal `<dialog>`, pass the dialog as `container`; elements outside it are inert.
4. A container that is not connected to the document is ignored: the content goes to `document.body` instead of vanishing.

## 4. A11y

- Portaled content keeps its own ARIA relationships by id; do not rely on DOM nesting for reading order.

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
