# Spec: Drawer

- Tier: A (Núcleo) · configKey: `components.defaults.Drawer`
- Spec source: native `<dialog>` semantics (the same frame as Dialog); APG window splitter for the resizable separator
- Contract: `packages/react/src/Drawer/component.json`
- Composes: `NativeDialog` (shared native frame), P2 LayerStack (modal Escape), `Button` and `Icon` (footer and close)

## 1. Purpose

A side or bottom panel for navigation, filters and contextual editing. A Drawer docks to a viewport edge and leaves the page visible; use a centered Dialog when the task must take over the page or confirm an irreversible action. Modal drawers use the native focus trap; non-modal drawers stay interactive with the page.

## 2. Structure DOM

```html
<dialog class="fkc-drawer" role="dialog" aria-modal="true" aria-labelledby="{titleId}"
        aria-describedby="{descriptionId}" data-fkc-side="end" data-fkc-size="md"
        data-fkc-state="open" data-state="open">
  <div class="fkc-drawer__header">
    <div class="fkc-drawer__heading">
      <h2 class="fkc-drawer__title" id="{titleId}">Edit project</h2>
      <p class="fkc-drawer__description" id="{descriptionId}">Update the details and save.</p>
    </div>
    <button class="fkc-drawer__close" aria-label="Close">×</button>
  </div>
  <div class="fkc-drawer__body">…</div>
  <div class="fkc-drawer__footer">…footer actions…</div>
  <div class="fkc-drawer__separator" role="separator" aria-orientation="vertical"
       aria-valuenow="480" tabindex="0"></div>   <!-- only with resizable -->
</dialog>
```

Parts: `root`, `header`, `heading`, `title`, `description`, `close`, `body`, `footer`, `separator`.
Attributes: `data-fkc-side` (start|end|top|bottom), `data-fkc-size` (sm|md|lg|full), `data-fkc-state` and `data-state` (`open` → `closing` → `closed`, or `dragging` while swiping).

## 3. Props

`open`, `onOpenChange`, `title`, `description`, `side?` ('start'), `size?` ('md'), `modal?` (true), `swipeToClose?` (false), `resizable?` (false), `persist?: string` (storage key), `initialFocus?`, `returnFocus?`, `footer?`, `footerActions?`, `className?`, `style?`, `aria-label?`, `children?`.

## 4. Behaviour (testable rules)

1. **Native frame:** modal → `showModal()` + `aria-modal="true"` + Escape through the layer stack; non-modal → plain `open` attribute, no `aria-modal`, page stays interactive (Escape does not close it — the stack is not joined).
2. **Entrance:** the panel slides in from the edge it docks to with a soft spring (`--fkc-ease-spring`, about 280ms) and `@starting-style`; the backdrop only fades. `start`/`end` mirror under `[dir="rtl"]` through logical CSS.
3. **Exit:** the panel gets `data-state="closing"` and slides back to its edge faster (about 180ms with the ease-in curve). It stays mounted and open until `transitionend`/`animationend` on the panel, with a timeout fallback. Only then does `data-state` become `closed`, the native dialog close and the panel unmount, leaving an inert closed frame for hosts that mount their drawer before it is first opened. A new open during `closing` cancels the exit.
4. **Reduced motion:** both directions fade only — no slide. The JS exit still waits for the fade (or its shorter timeout fallback).
5. **Scroll lock:** while the state is `open` or `closing`, the page cannot scroll and `scrollbar-gutter: stable` reserves the scrollbar space; engines without support get an inline padding fallback measured before the lock. The value is removed when the drawer closes.
6. **Look:** header with title, optional description and an always available close button; the body is the only scrolling region; the footer is sticky below it for actions. `sm|md|lg|full` size the docked axis. Only the inner corners are rounded, and the panel uses the shadow token.
7. **Resizable:** with `resizable`, a `role="separator"` renders with `aria-valuenow` (px), `aria-orientation` (vertical for side drawers, horizontal for top/bottom) and `tabindex="0"`; Arrow keys resize by 16px steps (Left/Right for side — swapped in RTL —, Up/Down for top/bottom), clamped to 160px…800px; `Home`/`End` jump to the min/max.
8. **persist:** the resized size is stored under `fkc-drawer-size` in `localStorage` and restored on mount (one entry per `persist` key, so two drawers don't fight); missing/corrupt data is ignored (never throws).
9. **swipeToClose:** pointer drag from the drawer past 40px towards its closing edge closes it (`data-fkc-state="dragging"` while the threshold is being approached); works for all four sides with the RTL flip.
10. **No loose strings:** the only built-in copy is `dialog.close`; titles, descriptions and action labels come from the consumer.
11. A resizable drawer sizes the axis it docks on and re-seeds when `size`, `side` or `title` change; the saved size is applied after mount so server and client markup match. A press inside a field or a button never starts a swipe, and dragging back under the minimum drops the dragging state.

## 5. A11y

- Modal = native trap + inert backdrop + `aria-labelledby` (title) and `aria-describedby` (description); non-modal = no `aria-modal`, no forced focus.
- The close button always has an accessible name; footer actions are real buttons in DOM order.
- The separator is a real `role="separator"` with a numeric value (APG window splitter) — keyboard resizable without a mouse.
- Reduced-motion users get a fade with no slide; scroll locking never shifts the page sideways.

## 6. Required tests

Render with side/size attributes, labelled title and description; modal → `aria-modal` + Escape through the stack; non-modal → no `aria-modal` and Escape does not close; close button and footer actions; state transitions `open` → `closing` → `closed` with the exit before unmount (event and timeout fallback); reduced motion; sizes and sides; resizable separator (role, aria-valuenow, orientation, keyboard resize clamped, Home/End); persist round-trip with corrupt data ignored; swipeToClose past the threshold.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the A13 contract, native dialog semantics and the APG window splitter pattern description",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/",
    "https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element"
  ]
}
```
