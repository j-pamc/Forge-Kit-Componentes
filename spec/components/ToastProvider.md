# Spec: ToastProvider

- Tier: A (Núcleo)
- Spec source: spec/components/Toast.md
- Status: documented from the implementation (2026-11-12); the code and its tests are authoritative
- Component: `packages/react/src/Toast.tsx`

## 1. Purpose

Hosts the toast region and the timing rules behind `useToast()`.

## 2. Props

`position?` (`bottom-right`) · `maxVisible?` (3) · `gap?` (8 px) · `regionLabel?` (default "Notifications") · `children`. API: `useToast()` → `show`, `success`, `error`, `warning`, `info`, `loading`, `promise`, `dismiss`.

## 3. Behaviour (testable rules)

1. Toasts render in a `role="region"` labelled by `regionLabel`; an error toast uses `role="alert"`, the others `role="status"`.
2. Auto-close after 5 s, or 12 s when the toast has an action.
3. Escape inside the region dismisses toasts.
4. Outside a provider, `useToast()` returns an inert API (no errors, no toasts).
5. Texts (Close, Retry, Undo) come from context texts with built-in defaults.
6. A promise that settles after the provider unmounted shows no toast.

## 4. A11y

- Never the only way to learn an outcome that needs action: persist important errors in the page.
- Timers pause while the toast is focused or hovered.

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
