# Spec: SkipLink

- Tier: A (Núcleo)
- Spec source: WCAG 2.4.1
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/SkipLink.tsx`

## 1. Purpose

The first focusable control: jumps to the main landmark.

## 2. Props

`href?: string` (`#main`) · `label?: string` (context `appShell.skipToContent`, else "Skip to content") · `className?`.

## 3. Behaviour (testable rules)

1. Renders `a.fkc-skip-link`; it is visible only while focused.
2. Text precedence: `label` → context text `appShell.skipToContent` → default.
3. An empty `label` falls back to the default text, so the link is never unnamed.

## 4. A11y

- Place it first in the DOM; the target must exist and be focusable (`tabindex="-1"` on `main`).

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
