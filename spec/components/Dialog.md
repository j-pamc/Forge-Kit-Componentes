# Spec: Dialog and AlertDialog (and the confirm API)

- Tier: A (Núcleo) · configKey: `components.defaults.Dialog` / `components.defaults.AlertDialog`
- Spec source: APG Dialog (Modal) and Alertdialog patterns; ADR-0006 baseline (native `<dialog>`)
- Status: approved for implementation (2026-11-08)
- Contracts: `packages/react/src/Dialog/component.json`, `packages/react/src/AlertDialog/component.json`
- Primitive: P2 LayerStack (dialog stack — A12)

## 1. Purpose

- **Dialog:** modal surface built on the **native `<dialog>` + `showModal()`** (A12): free focus trap, `inert` backdrop and top-layer stacking.
- **AlertDialog:** same frame with `role="alertdialog"`, initial focus on the **safe** button and confirm/cancel actions — used for confirmations and by the `confirm()` API (slice 2).

## 2. Structure DOM

```html
<!-- Dialog -->
<dialog class="fkc-dialog" role="dialog" aria-labelledby="{titleId}" aria-modal="true"
        data-fkc-size="md" data-fkc-scroll="inside" data-fkc-state="confirming">
  <div class="fkc-dialog__header">
    <h2 class="fkc-dialog__title" id="{titleId}">Title</h2>
    <button class="fkc-dialog__close" aria-label="Close">×</button>
  </div>
  <div class="fkc-dialog__body">…</div>
  <div class="fkc-dialog__footer">…</div>
</dialog>

<!-- AlertDialog -->
<dialog class="fkc-alert-dialog" role="alertdialog" aria-labelledby="{titleId}"
        aria-describedby="{messageId}" aria-modal="true" data-fkc-tone="danger">
  <div class="fkc-alert-dialog__header"><h2 class="fkc-alert-dialog__title" id="{titleId}">Are you sure?</h2></div>
  <div class="fkc-alert-dialog__body" id="{messageId}">…</div>
  <div class="fkc-alert-dialog__footer">
    <button class="fkc-alert-dialog__action" data-fkc-action="cancel">Cancel</button>
    <button class="fkc-alert-dialog__action" data-fkc-action="confirm" data-fkc-tone="danger">Delete</button>
  </div>
</dialog>
```

Parts — Dialog: `root`, `header`, `title`, `close`, `body`, `footer`. AlertDialog: `root`, `header`, `title`, `body`, `footer`, `action`.
Attributes: Dialog `data-fkc-size` (xs–xl|fullscreen), `data-fkc-scroll` (inside|outside), `data-fkc-state` (`confirming` while the dirty prompt is up); AlertDialog `data-fkc-tone`, `data-fkc-action`.

## 3. Props

**Dialog:** `open`, `onOpenChange`, `title`, `placement?` ('center'), `role?` ('dialog'), `size?` (md), `dirty?` (false), `initialFocus?`, `returnFocus?`, `footer?`, `scrollBehavior?` ('inside'), `modal?` (true), `swipeToClose?` (false), `resizable?` (false), `persist?` (false), and — for `role="alertdialog"` — `message`, `confirmLabel?`, `cancelLabel?`, `tone?`, `onConfirm?`, `onCancel?`, `texts?`; `children`.
A dialog without a visible `title` must be named with `aria-label` or `aria-labelledby`; if none of the three is present, one development `console.error` names the component (`[ForgeKC] <Dialog> needs a title, aria-label or aria-labelledby`, T1224). Production is silent.
**AlertDialog:** `open`, `onOpenChange`, `title?` (→ `confirm.title`), `message` (required), `confirmLabel?` (→ `confirm.ok`), `cancelLabel?` (→ `confirm.cancel`), `tone?` ('default' | 'danger'), `onConfirm`, `onCancel`, `initialFocus?` (default = cancel/safe button).

**Confirm API (slice 2):** `<ConfirmProvider>` wraps the app and exposes `useConfirm(): (options: ConfirmOptions) => Promise<boolean>` where `ConfirmOptions = { title?, message, confirmLabel?, cancelLabel?, tone? }`. The promise resolves `true` on confirm, `false` on cancel, Escape or unmount; the prompt is an `AlertDialog` (default labels from `confirm.*`). Using `useConfirm` without the provider logs `[ForgeKC] useConfirm requires a ConfirmProvider.` in development and resolves `false`.

## 4. Behaviour (testable rules)

1. **Native modal:** on `open` the element is modalised (`showModal()` when available, `open` attribute fallback — SSR/jsdom safe) and `aria-modal="true"` + `aria-labelledby` (title) are present; on close the element is dismissed and focus returns (`returnFocus` when given, otherwise the browser's native restoration).
2. **Single Escape path:** `cancel` (native) is default-prevented; the layer stack (P2) owns Escape — the **top** layer closes (a Popover open inside the dialog closes first, the dialog stays), and the dialog closes only when it is the top layer.
3. **Close button** (`dialog.close`) and `onOpenChange(false)` — no dismissal by backdrop click (not in A12; Escape and the button only).
4. **Dirty:** with `dirty`, a close request does **not** close — an `AlertDialog` prompt appears (`confirm.title` + `dialog.confirmClose` + `confirm.ok`/`confirm.cancel`); cancel returns to the dialog, confirm closes it (`data-fkc-state="confirming"` while up).
5. **initialFocus** is focused after opening; **returnFocus** after closing.
6. **AlertDialog:** initial focus lands on the **safe** (cancel) button (APG alertdialog); Escape → `onCancel` + close; confirm → `onConfirm` + close; cancel → `onCancel` + close.
7. **Size/scroll:** `size` and `scrollBehavior` map to their data attributes; `fullscreen` and all sizes collapse to fullscreen under the `sm` breakpoint (CSS, A12).
8. **Fixed header/footer:** the body scrolls (`data-fkc-scroll="inside"`), header/footer stay put.
9. **Confirm API:** `useConfirm()` shows the `AlertDialog` and settles the promise exactly once (confirm → `true`; cancel/Escape → `false`); without a provider it fails loud in development and resolves `false`.
10. While the dirty prompt is up the header, body and footer are all dimmed; closing the dialog from the parent clears the prompt. The footer wraps, the body does not chain its scroll to the page, transitions stop under `prefers-reduced-motion`, and the border stays visible in forced-colors mode. A dialog opened with `useDialog().open()` returns focus to the control that launched it, and unmounting the provider settles pending dialogs with `undefined`.

## 5. A11y

- Native focus trap + inert backdrop (free with `showModal`); `aria-modal`, `aria-labelledby` (title or consumer id), and for AlertDialog `aria-describedby` (message). A dialog without a title accepts `aria-label` / `aria-labelledby` and fails loud once in development if unnamed (T1224).
- Alertdialog never relies on colour alone (`tone` also changes the confirm label context); focus order lands on the safe choice first.
- Close button has an accessible name (`dialog.close`).

## 6. Required tests

Render closed/open with roles+labels+attrs; showModal fallback sets `open`; close button; Escape via the layer stack (and a Popover above the dialog closes first); dirty flow (prompt, cancel keeps, confirm closes, state attr); initialFocus/returnFocus; AlertDialog safe focus + confirm/cancel/Escape paths + tone attrs; size/scroll attrs; footer slot; Popover opened from inside the dialog portals **into** the dialog element (A14); confirm API (promise resolves true/false per path, provider-less dev error); accessible name from title/`aria-label`/`aria-labelledby` and the single dev error (T1224).

## 7. Merged modes (T1016)

`Dialog` is the single surface. `AlertDialog` and `Drawer` are thin deprecated wrappers that map their
props to `role="alertdialog"` and `placement="start" | "end" | "top" | "bottom"`. The old
`.fkc-alert-dialog*` and `.fkc-drawer*` classes remain on the DOM as aliases for one major version.

### 7.1 Center (default Dialog)

```tsx
<Dialog open onOpenChange={setOpen} title="Edit project" footer={<Button>Save</Button>}>
  <FormField label="Project name">
    <Input value={name} onChange={setName} />
  </FormField>
</Dialog>
```

`placement="center"` keeps the native modal `<dialog>` frame, size table (`xs`–`xl` | `fullscreen`),
`dirty` confirmation, `scrollBehavior` and fixed header/footer.

### 7.2 Side placements (Drawer)

```tsx
<Dialog
  open
  onOpenChange={setOpen}
  title="Filters"
  placement="start"
  size="md"
  resizable
  persist
  swipeToClose
>
  <Input placeholder="Task id or title" />
</Dialog>
```

`placement` docks the panel to `start`, `end`, `top` or `bottom` (logical CSS, RTL-safe). Side
placements keep Drawer's size table (`sm`=320, `md`=480, `lg`=640, `xl`=896), the resizable splitter
(arrow keys, Home/End, pointer drag, 160–800 px, persisted per title), `swipeToClose` and the
`modal` option.

### 7.3 Alertdialog (AlertDialog and confirm API)

```tsx
<Dialog
  open
  role="alertdialog"
  title="Delete this project?"
  message="This cannot be undone."
  tone="danger"
  confirmLabel="Delete"
  onConfirm={async () => {
    await deleteProject();
  }}
  onCancel={() => setOpen(false)}
/>
```

With `role="alertdialog"` the dialog is described by `message`, initial focus goes to the safe
(cancel) button, Escape cancels, and an async `onConfirm` keeps the dialog open and busy until it
settles. A rejection stays on screen as an error line (`texts.error` → `alertDialog.error`).

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG dialog and alertdialog pattern descriptions and the native HTML dialog element semantics",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/"
  ],
  "assistedBy": null
}
```
