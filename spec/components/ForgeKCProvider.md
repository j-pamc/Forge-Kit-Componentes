# Spec: ForgeKCProvider

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/context.tsx`

## 1. Purpose

Root provider: theme mode, config, texts and the shortcut engine.

## 2. Props

`mode?: 'light' | 'dark' | 'system'` (system) · `config?: Record<string, unknown>` · `texts?: Record<string, string>` (by `namespace.key`) · `children`.

## 3. Behaviour (testable rules)

1. After mount it writes `data-mode` on `<html>` (the resolved light or dark; `system` follows `prefers-color-scheme`) and the `fkc-mode` cookie (path `/`, one year, `samesite=lax`).
2. It creates the shortcut engine from `config.shortcuts` (profile, conflict strategy, sequence timeout, disabled, overrides) and attaches it to `window`.
3. Components read texts through `useForgeKC()`; a text prop wins over a context text, which wins over the built-in default.
4. It never navigates: the app stays a single page (ADR-0004).
5. With `mode="system"` the provider follows `prefers-color-scheme` while mounted (the listener is removed on unmount), and `manageTheme` is part of the context value.

## 4. A11y

- Because the attribute is written after mount, pair it with `ThemeScript` to avoid a flash of the wrong theme.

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
