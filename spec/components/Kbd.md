# Spec: Kbd

- Tier: A (Núcleo)
- Spec source: HTML `kbd`
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Kbd.tsx`

## 1. Purpose

Renders a keyboard shortcut for the current platform.

## 2. Props

`keys: string[]` (required) · `platform?: 'mac' | 'other'` (other) · `className?`.

## 3. Behaviour (testable rules)

1. The key `Mod` becomes `⌘` on `mac` and `Ctrl` elsewhere.
2. Keys are joined with `+`, except on `mac` when `Mod` is present, where they are joined without a separator.
3. `Mod` (also `mod`, `cmd`, `command`) becomes ⌘ on mac and Ctrl elsewhere; on mac it is glued only to the key that follows it (`Shift+⌘K`). Command and ShortcutPanel pass the real platform.

## 4. A11y

- Rendered in a `kbd` element; do not rely on symbols alone for the only description of an action.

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
