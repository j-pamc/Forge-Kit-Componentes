# Spec: Popover

- Tier: A (Core) · Primitives: P2 LayerStack, P7 Positioner, Portal · configKey: `components.defaults.Popover`
- Spec source: APG *Dialog (Modal)* for close/focus
- Status: approved for implementation (2026-11-07)
- Contract: `packages/react/src/Popover/component.json`

## 1. Purpose

Panel anchored to a trigger, with interactive content (forms, actions), light focus (no trap).

## 2. DOM structure

```html
<button aria-haspopup="dialog" aria-expanded="true" aria-controls="…">…</button>  <!-- cloned trigger -->
<!-- portal in document.body: -->
<div class="fkc-popover" id="…" role="dialog" aria-labelledby="…" tabindex="-1"
     data-fkc-modal data-fkc-placement="bottom-start" style="position:fixed; left; top">
  <span class="fkc-popover__arrow" aria-hidden="true" style="--fkc-arrow-x/--fkc-arrow-y"></span>
  <p class="fkc-popover__title" id="…">Title</p>
  …content…
</div>
```

Parts: `root`, `arrow`, `title`. Attributes: `data-fkc-modal`, `data-fkc-placement` (the full placement resolved after the flip, e.g. `bottom-start`). The panel id comes from `useId` unless the consumer passes `id`; the trigger's `aria-controls` points to it.
Portal: component A40; positioning: P7 (`createPositioner`, fixed strategy).

## 3. Props

`trigger: ReactElement`, `title?`, `placement?` (default `bottom`), `offset?` (8), `arrow?` (true), `modal?` (false), `open?`/`defaultOpen?`/`onOpenChange?`, `children`.

## 4. Behavior

1. Trigger cloned with `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` (panel id) and a click that toggles (composing the user's `onClick`).
2. When open: registers with the **LayerStack** with `contains` = (floating ∪ trigger) — Escape closes (top), outside click closes.
3. **Modal:** `closeOnOutside=false` (only Escape/trigger close) + `data-fkc-modal`.
4. **Light focus:** on open, focus goes to the panel (`tabindex="-1"`, no trap); on Escape, focus is returned to the trigger (WCAG 2.4.3). An outside click that lands on another focusable control closes the popover but leaves focus on that control.
5. Positioning with `createPositioner` (`direction: 'auto'`, arrow via `--fkc-arrow-x/y`); destroyed on close.
6. `onOpenChange(open)` fires on every transition (controlled and uncontrolled).
7. `arrow={false}` renders no arrow, a modal panel carries `aria-modal`, and the layer calls the latest `onOpenChange`.

## 5. A11y

- `role="dialog"` with a name via `aria-labelledby` (title) or the content's `aria-label`; without a title → implicit `aria-label` from the consumer (dev warning if missing? no — the content may name it).
- Trigger: correct `aria-expanded` and `aria-controls` pointing to the panel id; focus returned on Escape, left on a focusable outside click target.
- Panel contrast: token pairs tested (T2.8).

## 6. Required tests

Open via trigger, aria-expanded/haspopup/aria-controls (generated and consumer id), portal in body, role+aria-labelledby, resolved placement after flip, Escape closes and returns focus, outside click closes (keeping focus on a clicked focusable control), modal does not close from outside, fixed position applied, onOpenChange on every transition, controlled.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/"],
  "assistedBy": null
}
```
