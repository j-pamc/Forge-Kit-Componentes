# Spec: DialogProvider

- Tier: A (Núcleo)
- Spec source: own conventions
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/dialog-host.tsx`

## 1. Purpose

Hosts dialogs opened imperatively with `useDialog().open(...)`.

## 2. Props

`children`. API: `useDialog().open({ title?, size?, dirty?, scrollBehavior?, content, footer? }) → Promise<T | undefined>`; `content` and `footer` may be functions receiving `{ close(result) }`.

## 3. Behaviour (testable rules)

1. Each call stacks a new `Dialog` on top and resolves when it closes: with the value passed to `close(result)`, or `undefined` when dismissed.
2. Closing any entry never affects the others.
3. Without a provider, `useDialog().open` logs an error outside production and resolves `undefined`.

## 4. A11y

- Each entry is a normal modal `Dialog`: native focus trap, Escape through the layer stack, focus returned to the opener.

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
