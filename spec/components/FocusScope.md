# Spec: FocusScope

- Tier: A (Núcleo)
- Spec source: primitive P3
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/FocusScope.tsx`

## 1. Purpose

Initial focus, focus return and an optional light trap for custom surfaces.

## 2. Props

`autoFocus?` (true) · `restoreFocus?` (true) · `trap?` (false) · `initialFocus?` (element or selector; default first tabbable) · any `div` attribute.

## 3. Behaviour (testable rules)

1. On mount, with `autoFocus`, focus moves into the scope (to `initialFocus` or the first tabbable element).
2. On unmount, with `restoreFocus`, focus returns to the element that had it before.
3. With `trap`, Tab and Shift+Tab cycle inside the scope.
4. The trap can be switched on and off while mounted. Focus is returned on unmount only when it entered the scope (`autoFocus` on, or focus already inside); the fallback `tabindex="-1"` that the scope adds to an empty container is removed again on destroy. A consumer `className` merges with `fkc-focus-scope`.

## 4. A11y

- Use for surfaces that are not a native `<dialog>`; modal dialogs already have these behaviors.
- A trap must always leave a way out (Escape or a visible close control).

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
