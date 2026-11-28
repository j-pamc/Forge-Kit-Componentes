# Spec: FieldGroup

- Tier: A (Núcleo)
- Spec source: HTML `fieldset`; WCAG 1.3.1
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/FieldGroup.tsx`

## 1. Purpose

Groups related fields under a legend, with an optional group error.

## 2. Props

`label?` (legend) · `error?` · `children?` · other fieldset attributes.

## 3. Behaviour (testable rules)

1. Renders `fieldset.fkc-field-group` with an optional `legend`.
2. `error` sets `aria-invalid` and `data-fkc-invalid` and renders the message referenced by `aria-describedby`.
3. A caller `aria-describedby` and `aria-invalid` are kept when the group has no error; the error message id is appended to the caller ids.

## 4. A11y

- Native fieldset and legend semantics.
- Use for radio sets and for fields that make sense only together (for example an address).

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
