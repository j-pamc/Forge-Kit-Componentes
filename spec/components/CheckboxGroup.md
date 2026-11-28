# Spec: CheckboxGroup

- Tier: A (Núcleo)
- Spec source: HTML `fieldset`; WCAG 1.3.1
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/CheckboxGroup.tsx`

## 1. Purpose

A set of related checkboxes in a fieldset that reports the selected values as an array.

## 2. Props

`options: { value, label, disabled? }[]` (required; `label` accepts a `ReactNode`) · `value?: string[]` / `defaultValue?: string[]` ([]) · `onChange?(values: string[])` · `label?` (legend, `ReactNode`) · `error?` · `errorMessage?` · `hint?` · `required?` · `size?` (`'sm' | 'md' | 'lg'`, `md`) · `disabled?` · `name?` · `orientation?` · other fieldset attributes.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| hint | string | — | Help text linked to the group with `aria-describedby` |
| required | boolean | — | Adds the shared required marker (with its visually hidden word) to the legend; `aria-required` is not allowed on a group, so it is not set |
| size | `'sm' \| 'md' \| 'lg'` | `md` | Sets `data-fkc-size` on the root; sizing comes from the component CSS tokens |

## 3. Behaviour (testable rules)

1. Controlled when `value` is given, otherwise uncontrolled from `defaultValue`.
2. Toggling an option calls `onChange` with the full new array (not the event).
3. `disabled` disables the fieldset and every option; an option can also be disabled alone.
4. `error` sets `aria-invalid` and `data-fkc-invalid` and is referenced by `aria-describedby`.
5. The emitted array follows the order of `options`, not the order of clicks, and drops values that are no longer in `options`.
6. A repeated `option.value` renders once, keeping its first option.
7. A caller `aria-describedby` is merged with the hint and error ids; a caller `aria-invalid` is kept when the group is not invalid.
8. Without `label`, a visually hidden legend names the fieldset, unless the caller supplies `aria-label` or `aria-labelledby`.
9. `label` and each option `label` accept a `ReactNode`, like the Checkbox label.

## 4. A11y

- The legend names the group; without `label` the hidden legend from the messages registry does, so the fieldset always has an accessible name.
- Each option is a native checkbox with its own label.
- The hint and error lines use the shared `fkc-field-hint` and `fkc-field-error` classes; the group has no error part of its own.
- The error text is tied to the fieldset, not only colored, and keeps a border in forced-colors mode.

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
