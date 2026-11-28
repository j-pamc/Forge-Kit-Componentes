# Spec: WorkspaceTabs

- Tier: A (Core) · configKey: `components.defaults.WorkspaceTabs`
- Spec source: WAI-ARIA tabs pattern (tablist/tab with roving tabindex); WCAG 1.4.1 (never color alone)
- Status: deprecated — the API still exports the wrapper, but `Tabs variant="document"` is the implementation
- Contract: `packages/react/src/WorkspaceTabs/component.json`

## 1. Purpose

Document tabs like an editor: open, close, reorder and switch between several views. **Deprecated:** `WorkspaceTabs` is now a thin wrapper that maps its props to `<Tabs variant="document" …>`; the behaviour below is implemented and tested by Tabs. It will be removed in the next major version.

## 2. Structure DOM

```html
<div class="fkc-workspace-tabs">
  <div class="fkc-workspace-tabs__strip" role="tablist" aria-label="Open files">
    <div class="fkc-workspace-tabs__item" role="presentation">
      <button type="button" role="tab" class="fkc-workspace-tabs__tab" aria-selected="true" tabindex="0">
        <span class="fkc-workspace-tabs__label">app.tsx</span>
      </button>
      <button type="button" class="fkc-workspace-tabs__close" aria-label="Close app.tsx">×</button>
    </div>
  </div>
  <button type="button" class="fkc-workspace-tabs__add" aria-label="Add tab">+</button>
  <div class="fkc-live-region" role="status" aria-live="polite" aria-atomic="true"></div>
</div>
```

Parts: `root`, `strip`, `item`, `tab`, `label`, `dirty`, `close`, `add`. Attributes:
`data-fkc-state` and `data-fkc-dirty`.

## 3. Props

`tabs: Array<{ id: string; label: string; closable?: boolean; dirty?: boolean }>` (required) ·
`active?: string` · `defaultActive?: string` · `onActiveChange?: (id: string) => void` ·
`onClose?: (id: string) => void` · `onReorder?: (ids: string[]) => void` · `onAdd?: () => void` ·
`label?: string` (accessible name of the tab list; defaults to the `workspaceTabs.label` text) ·
`texts?: { close?, add?, moveLeft?, moveRight?, unsaved? }`.

Mapping: `tabs` → `items`, `active`/`defaultActive`/`onActiveChange` → `value`/`defaultValue`/`onChange`; `onClose`, `onReorder` and `onAdd` are forwarded. The wrapper keeps the legacy `fkc-workspace-tabs__*` classes on the Tabs DOM and does not enable pointer dragging (keyboard reordering still works).

## 4. Behaviour (testable rules)

1. `role="tablist"` with an accessible name and `role="tab"` buttons with `aria-selected` and a roving
   `tabindex`; the tab strip scrolls in its own container; the add button appears only with `onAdd`.
2. `ArrowLeft`/`ArrowRight` (mirrored under `dir=rtl`) move focus, `Home`/`End` go to the first and last
   tab, `Enter`/`Space` activate; `Delete` and `Ctrl+W` on a closable tab call `onClose`; middle click
   closes too.
3. `Alt+ArrowLeft`/`Alt+ArrowRight` move the focused tab and call `onReorder` with the new order; tabs
   have no drag-only path; the movement is announced through a polite live region.
4. A dirty tab shows the `Unsaved` text marker (from `texts`), visually and for assistive technology,
   never color alone; each close button has an accessible name that includes the tab label.
5. The tablist name and the reorder announcement come from the provider texts (`workspaceTabs.label`, `workspaceTabs.reordered`) before the English defaults.

## 5. A11y

- Roving tabindex keeps a single tab stop in the tab list; focus moves before activation.
- Reordering is keyboard reachable; pointer drag is never the only path.
- The dirty state is text, so it survives color-blind and high-contrast modes.
- Close controls are named with their tab (`Close app.tsx`) and the live region is polite.

## 6. Required tests

Tablist name and roving tabindex; add control only with `onAdd`; arrows including RTL; Home/End;
Enter/Space activation; Delete/Ctrl+W/middle click close; Alt+Arrow reorder plus live announcement;
dirty text marker; close button names; `texts` prop and provider precedence.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/",
    "https://www.w3.org/TR/wai-aria-1.2/#tablist",
    "https://www.w3.org/TR/wai-aria-1.2/#aria-live"
  ],
  "assistedBy": null
}
```
