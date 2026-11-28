# Spec: Toast and its API

- Tier: A (Núcleo) · configKey: `components.defaults.Toast`
- Spec source: APG alert/status live-region practices
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/Toast/component.json`
- Composes: Portal (A40), own icon set, Spinner (loading icon)

## 1. Purpose

Non-blocking feedback: a provider hosts one region; the `useToast()` hook pushes toasts through `success · error · warning · info · loading · promise · dismiss`.

## 2. Structure DOM

```html
<!-- ToastProvider renders one Portal -->
<div class="fkc-toast-region" role="region" aria-label="Notifications" tabindex="-1"
     data-fkc-position="bottom-right" style="gap: 8px">
  <div class="fkc-toast" role="status|alert" data-fkc-variant="success">
    <span class="fkc-toast__icon" aria-hidden="true">…</span>
    <div class="fkc-toast__content">
      <div class="fkc-toast__title">Saved</div>
      <div class="fkc-toast__description">…</div>            <!-- optional -->
      <button class="fkc-toast__action">Undo</button>         <!-- optional -->
    </div>
    <button class="fkc-toast__close" aria-label="Close">×</button>
  </div>
</div>
```

Parts: `root` (`.fkc-toast`), `icon`, `content`, `title`, `description`, `action`, `close`.
Attributes: `data-fkc-variant` (success | error | warning | info | loading), `data-fkc-position`.

## 3. API

```ts
const toast = useToast();
toast.success(input);  // input: ReactNode (title) or ToastOptions
toast.error(input);    // ToastOptions: { id?, title?, description?, action?, duration? }
toast.warning(input);  // action: { onClick, label?, kind?: 'retry' | 'undo' }
toast.info(input);     //   — kind picks toast.retry / toast.undo when label is omitted
toast.loading(input);
toast.promise(p, { loading, success, error });   // keeps the id across states
toast.show({ variant, id, … });                  // same id → the toast updates in place
toast.dismiss(id?);                              // without id → dismiss all
```

**Provider props:** `position?` ('bottom-right' — top/bottom × left/center/right), `maxVisible?` (3), `gap?` (8px), `regionLabel?` (default `Notifications`).

## 4. Behaviour (testable rules)

1. **Auto-close:** `success`, `info` and `warning` close on their own after **5s** minimum, **12s** when they carry an action; `error` and `loading` **persist** until dismissed or updated (A18).
2. **Pause:** timers pause while the pointer is over the region **or** anything inside it has focus, and resume on leave/blur (A18).
3. **Same id updates:** pushing with an existing id replaces the content in place (no duplicate) and restarts its timer (A18).
4. **maxVisible:** the region never shows more than `maxVisible` toasts — the oldest is dropped (and its timer cleared).
5. **Roles:** `error` → `role="alert"`; every other variant → `role="status"` (A18 "role status or alert").
6. **F8** anywhere focuses the region (`tabindex="-1"`); **Escape** with focus inside the region dismisses all toasts (A18).
7. **Hover/focus pause and Escape work on the region**, never on individual toasts (a toast under the pointer must not close mid-read).
8. **`toast.promise`** shows the `loading` toast immediately, then swaps the same id to `success`/`error` and re-resolves/rejects with the original value.
9. **Close button** (`toast.close`) on every toast; the `action` button runs `onClick` and dismisses that toast.
10. **No loose strings** beyond `toast.close`, `toast.retry`, `toast.undo` and the provider's `regionLabel` default.

## 5. A11y

- One live region for the whole app (`role="region"` + name); toasts announce through `status`/`alert` — errors assertive, everything else polite.
- The region is focusable for F8 and takes Escape only while focused, so keyboard users can reach the toasts without hijacking the page.
- Icons are decorative; title/description are the message.

## 6. Required tests

success auto-close at 5s (4999 vs 5000) and 12s with action; error/loading persist; dismiss(id) and dismiss all; same-id update without duplicates; pause on hover and on focus with resume; maxVisible drops the oldest; role mapping (error → alert, others → status); F8 focuses the region; Escape inside the region clears it; promise flow (loading → success / → error with rejection preserved); position and gap attributes; default and custom action labels (`toast.undo`, `toast.retry`).

## Keyboard shortcuts

Configured with the `shortcuts` prop (action to keys, or `false`) or `config.shortcuts.overrides` on the provider. Arrows, Home, End, Enter, Space, Escape and Tab stay fixed for ARIA navigation and are not remappable.

| Id | Default key | Remappable |
| --- | --- | --- |
| `Toast.focus` | `F8` | yes |

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the A18 contract and the WAI-ARIA live region practices",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/live-regions/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/alert/"
  ],
  "assistedBy": null
}
```
