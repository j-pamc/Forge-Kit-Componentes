# Spec: ThemeScript

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/theme-script.tsx`

## 1. Purpose

An inline script that sets the theme attribute before first paint, with no server needed.

## 2. Props

`cookieName?` (`fkc-mode`) · `attribute?` (`data-mode`) · `defaultMode?: 'system' | 'light' | 'dark'` (system) · `nonce?` (CSP).

## 3. Behaviour (testable rules)

1. Reads the cookie; anything other than `light` or `dark` falls back to `defaultMode`; `system` resolves through `prefers-color-scheme`.
2. Writes one attribute on `<html>` and swallows any error.
3. Options are validated (cookie name, `data-*` attribute, mode) and an invalid one throws, so no unsafe string ever reaches the script.
4. It is a server component and deterministic for the same options.
5. A cookie with malformed percent-encoding falls back to the default mode instead of leaving the attribute unset.

## 4. A11y

- No visible output. It only prevents a flash that would change contrast and color scheme under the user.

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
