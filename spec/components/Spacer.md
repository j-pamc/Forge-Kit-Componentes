# Spec: Spacer

- Tier: A (Núcleo)
- Spec source: spec/components/Divider.md section 4.5
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Spacer.tsx`

## 1. Purpose

Empty room between siblings in a flex or grid layout.

## 2. Props

`size?: 'sm' | 'md' | 'lg'` (md) · `className?`.

## 3. Behaviour (testable rules)

1. Renders `div.fkc-spacer[aria-hidden="true"]` with `data-fkc-size`.
2. A Spacer is `aria-hidden` (covered by a test).

## 4. A11y

- Hidden from assistive technology; never use it to convey structure.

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
