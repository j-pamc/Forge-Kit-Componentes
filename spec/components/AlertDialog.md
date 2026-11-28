# Spec: AlertDialog (deprecated — moved to `Dialog` with `role="alertdialog"`; see spec/components/Dialog.md §7.3)

- Tier: A (Núcleo)
- Spec source: APG: alertdialog pattern; native `<dialog>`
- Status: deprecated wrapper (T1016); the behaviour is implemented and tested by `Dialog`
- Component: `packages/react/src/AlertDialog.tsx` (thin wrapper) → `packages/react/src/Dialog.tsx`

## 1. Purpose

Confirms an action that cannot be undone. Initial focus lands on the safe choice (cancel). `AlertDialog`
now maps its props to `Dialog` with `role="alertdialog"`; keep using it only for migration.

## 2. Props

`open?` (false) · `onOpenChange?(open)` · `title?` (context `confirm.title`, else "Are you sure?") · `message` (required; ReactNode) · `confirmLabel?` / `cancelLabel?` (context `confirm.ok` / `confirm.cancel`, else "OK" / "Cancel") · `tone?: 'default' | 'danger'` · `onConfirm?` · `onCancel?` · `initialFocus?: RefObject` · `size?` (sm) · `className?` · `aria-label?`.

## 3. Behaviour (testable rules)

1. Renders a native modal `<dialog role="alertdialog">` named by its title, or by `aria-label` when that prop is given, and described by the message.
2. Initial focus goes to the cancel button unless `initialFocus` is given.
3. Escape and the cancel button call `onCancel` and then `onOpenChange(false)`; the confirm button calls `onConfirm` and then `onOpenChange(false)`. When `onConfirm` returns a promise, the dialog closes after it fulfils and stays open when it rejects, so the caller can render the failure.
4. `tone="danger"` marks the dialog and the confirm button with `data-fkc-tone="danger"`.
5. Text precedence for title and buttons: prop → context texts → default.
6. `size="fullscreen"` fills the viewport; every size collapses to fullscreen under the 40rem breakpoint.
7. The body scrolls inside the capped dialog (header and footer stay put) and wraps long unbroken text; footer actions wrap onto a new line instead of shrinking.
8. A re-render does not pull focus back to `initialFocus` while the dialog stays open.
9. On close, focus returns to the opener; when the opener has left the document, focus falls back to the document body.

## 4. A11y

- `role="alertdialog"` with `aria-describedby` on the message; the title names it unless `aria-label` overrides the name.
- Danger tone is not conveyed by color alone: the labels must say what will happen.
- Focus returns to the opener on close, or to the document body when the opener is gone.
- Forced-colors mode keeps the action boundary and the focus ring visible.

## 5. Texts

Title, confirm and cancel come from `confirm.title`, `confirm.ok` and `confirm.cancel`; the failure message shown when `onConfirm` rejects without an error message comes from `alertDialog.error`. Each can be overridden by prop (`title` / `confirmLabel` / `cancelLabel`, or `texts.error`), then the provider context, then the English default in the registry.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-12",
  "declaration": "No third-party source code consulted or copied; written from the implementation in this repository",
  "referencesConsulted": [],
  "assistedBy": null
}
```
