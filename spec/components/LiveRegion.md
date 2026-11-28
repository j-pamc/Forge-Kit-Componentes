# Spec: LiveRegion

- Tier: A (Núcleo)
- Spec source: WAI-ARIA live regions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/LiveRegion.tsx`

## 1. Purpose

Polite or assertive announcements, hidden unless `visible`.

## 2. Props

`politeness?: 'polite' | 'assertive'` (polite) · `message?: ReactNode` · `busy?: boolean` · `visible?: boolean` · `className?` · `children?`.

## 3. Behaviour (testable rules)

1. `polite` uses `role="status"`; `assertive` uses `role="alert"`; both set `aria-live` and `aria-atomic="true"`.
2. `busy` sets `aria-busy`; `visible` sets `data-fkc-visible` (otherwise the region is visually hidden).
3. Renders `message`, falling back to `children`.
4. A visible region wraps long unbroken messages inside a narrow container.

## 4. A11y

- Mount the region before changing its content so the announcement is not missed.
- Prefer `polite`; `assertive` interrupts the user.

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
