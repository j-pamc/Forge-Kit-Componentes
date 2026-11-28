# Spec: ConfirmProvider

- Tier: A (Núcleo)
- Spec source: spec/components/Dialog.md rules 3 and 9
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/confirm.tsx`

## 1. Purpose

Hosts the AlertDialog behind `useConfirm()`.

## 2. Props

`children`. API: `useConfirm()(options) → Promise<boolean>` with `{ title?, message, confirmLabel?, cancelLabel?, tone? }`.

## 3. Behaviour (testable rules)

1. The promise settles exactly once: confirm → `true`; cancel, Escape or dismissal → `false`.
2. `tone` defaults to `danger`.
3. Without a provider, `useConfirm()` logs an error outside production and resolves `false`.
4. Concurrent calls are queued first-in-first-out: while a prompt is open, later calls wait and each one is shown after the previous promise settles.
5. Unmounting the provider settles the open confirmation and any queued ones with `false`.

## 4. A11y

- Same as AlertDialog: initial focus on cancel, focus returned to the opener.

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
