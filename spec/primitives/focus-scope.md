# Spec: FocusScope (P3)

- Layer: L2 `@forgekc/behaviors` · Tier: primitive (no DOM components)
- Spec source: APG Dialog (initial focus and focus return); WCAG 2.4.3 (focus order)
- Status: approved for implementation (2026-11-08)
- Consumers: Popover (modal, A14), Drawer (modal), any surface that needs a *light* trap — the native `<dialog>` modal path (Dialog/Drawer) keeps using `showModal` instead

## 1. Purpose

The focus half of an overlay: remember where focus came from, send it somewhere sensible on open, keep Tab inside while the surface is modal, and give it back on close. Framework-free, one listener pair, destroy cleans everything.

## 2. API

```ts
interface FocusScopeOptions {
  initialFocus?: HTMLElement | null;   // default: the first tabbable in the container
  returnFocus?: HTMLElement | null;    // default: whatever was focused when the scope opened
  trap?: boolean;                     // light trap: Tab/Shift+Tab cycle inside (default false)
}

interface FocusScope {
  focusInitial(): void;               // focus initialFocus → first tabbable → the container
  restore(): void;                    // focus back (WCAG 2.4.3)
  tabbables(): HTMLElement[];         // live query of the current tab order
  destroy(): void;                    // removes listeners; never focuses anything
}

createFocusScope(container: HTMLElement, options?): FocusScope
```

## 3. Behaviour (testable rules)

1. **`focusInitial()`** focuses `initialFocus` when given and connected; otherwise the **first tabbable** inside the container; otherwise the container itself (made focusable with `tabindex="-1"` only if it has none).
2. **Remembered return:** the element focused when `createFocusScope` ran is stored; `restore()` refocuses it (or `returnFocus` when provided). Nothing else in the scope ever moves focus back.
3. **Light trap (`trap: true`):** while the scope lives, `Tab` inside the container is intercepted: focus moves to the next tabbable **wrapping at the end**, `Shift+Tab` wraps at the start, and the default is prevented (no page jump). Listeners live on the container (events outside do not reach them — that is what "light" means: no document-level hard trap).
4. **Live list:** `tabbables()` queries the DOM on every call (items can be added/removed while open — menus and dialogs render progressively).
5. **Skipped elements:** `disabled`, inside `[hidden]`, inside `[aria-hidden="true"]`, and `tabindex="-1"` are never stops; `tabindex="0"` and positive values are.
6. **`destroy()`** removes the keydown listener and does not touch focus (the caller decides what happens next).
7. **No globals:** two scopes on nested containers are independent — each only sees its own container's events.

## 4. A11y

- Implements the two APG dialog focus requirements (initial focus, focus return) for the surfaces that cannot use the native modal (A14 light trap).
- Never traps when `trap` is false — non-modal surfaces keep the natural Tab order.

## 5. Required tests

initial: explicit element → first tabbable → container fallback; skip disabled/hidden/aria-hidden/tabindex=-1; remembered return (and `returnFocus` override); trap wraps forward and backward with preventDefault; live list after DOM changes; no trap when `trap: false`; destroy removes the listener; nested scopes stay independent.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the APG dialog focus description and WCAG 2.4.3",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/",
    "https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html"
  ],
  "assistedBy": null
}
```
