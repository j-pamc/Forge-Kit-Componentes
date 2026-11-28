# Spec: LayerStack (primitive P2) and Portal

- Primitive: P2 (file 01, section 2) · Package: `@forgekc/behaviors` · Portal: utility component A40 in `@forgekc/react`
- Spec source: HTML `dialog` and APG *Dialog (Modal)* for the close behavior; WCAG 2.4.3 (focus restoration is the consumer's responsibility)
- Status: approved for implementation (2026-11-07)
- Consumers: Popover, Tooltip, DropdownMenu, ContextMenu, Select, Combobox, Drawer/Dialog (future)

## 1. Purpose

- **LayerStack:** global registry of the stack of open overlays. Escape closes the top; outside click closes the top (if the top allows it). A single pair of global listeners while there are layers.
- **Portal (React):** renders children into `document.body`, SSR-safe (nothing until mounted).

## 2. API

```ts
layerStack.open({ id?, onClose(reason), contains(target),
                  dismissibleByEscape = true, closeOnOutside = true }) => () => void  // returns the close function
layerStack.closeTop(reason: 'escape' | 'outside' | 'api') => boolean
layerStack.top() / size() / subscribe(listener) => unsubscribe

type Reason = 'escape' | 'outside' | 'api';
```

## 3. Behavior (testable rules)

1. **Escape:** while the stack is not empty, a `keydown` on the window closes **only the top** (`dismissibleByEscape`); afterwards, the new top layer is active for the next Escape. No layers → listener removed (verifiable by a spy).
2. **Outside click:** `pointerdown` in capture on the window → if the target does **not belong to the top** (`contains`), the top closes (`closeOnOutside=false` → does not close; used for tooltips over popovers).
3. **`api` close:** the consumer closes through its own state; the return value of `open` removes the layer without re-entering `onClose`.
4. **subscribe:** notifies opens and closes (consumers can react, e.g., a scrim).
5. **Determinism:** the stack is correct FIFO/LIFO: the last to open is the first to close.

## 4. A11y

- Escape closes the top (APG Dialog) — the consumer returns focus to the trigger (`onClose`).
- Each layer is responsible for its own `role` and its own focus; the stack only coordinates order.

## 5. Required tests

LIFO order, Escape closes only the top and only while there are layers (listener removed at the end), outside-click with `contains` and `closeOnOutside=false`, `api` close without `onClose`, subscribe, Portal renders into body and not during SSR.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/"],
  "assistedBy": null
}
```
