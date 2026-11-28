# Spec: Tooltip

- Tier: A (Core) · Primitives: P2 LayerStack, P7 Positioner, Portal · configKey: `components.defaults.Tooltip`
- Spec source: APG *Tooltip pattern*; WCAG 1.4.13 (Content on Hover or Focus)
- Status: approved for implementation (2026-11-07)
- Contract: `packages/react/src/Tooltip/component.json`

## 1. Purpose

Short **non-critical** tip about the trigger (never information available only here — WCAG 1.4.10 as well).

Tooltip is an **internal building block**: the public API is the `tooltip` prop that every component root accepts through `withTooltip(element, tooltip)` in the shared contract. Plain content is the text; an object adds `placement`, `delay` and `disabled`. An icon-only Button with no `tooltip` uses its `aria-label`, so the control is discoverable without extra code.

## 2. DOM structure

```html
<button aria-describedby="…">…</button>   <!-- only while open -->
<!-- portal: -->
<div class="fkc-tooltip [className]" role="tooltip" id="…">content</div>
```

Parts: `root`. Attributes: `data-fkc-placement` (resolved side) and `data-fkc-state="closing"` while the exit animation runs.

## 3. Props

`content: ReactNode` (required), `trigger: ReactElement`, `placement?` (default `top`), `delay?` (300ms), `disabled?`, `className?` on the floating panel.

## 4. Behavior

1. **Opens on:** `pointerenter` with `pointerType !== 'touch'` **and** `focus` of the trigger — both with `delay`.
2. **Touch:** a 500ms long press (`pointerdown` with `pointerType === 'touch'`) opens it; release or cancel closes it.
3. **Closes on:** `pointerleave` after a **100ms grace period**, so the pointer can travel into the tooltip (WCAG 1.4.13 "hoverable"); entering the panel cancels the pending close. `blur` and **Escape** (APG) close at once.
4. Registers with the **LayerStack** with `closeOnOutside=false` (outside click does not close — keeps Escape at the top of the stack so the tooltip closes first, not the Popover underneath).
5. `aria-describedby` on the trigger **only while open** (tooltip id); `role="tooltip"`.
6. Positioning: `createPositioner` with default placement `top`, no arrow, offset 8.
7. **Enter and exit** use the shared presence hook (`usePresence`) and the shared pop animation; the panel stays mounted through the exit and carries `data-fkc-state="closing"`.
8. `disabled` → never opens.
9. Setting `disabled` hides an open tooltip and cancels a pending open or close; a disabled change during a delay never opens it.

## 5. A11y

- Non-critical content; trigger focus never hidden by the tooltip.
- Delay ≥ 0; the tooltip's textual content has AA contrast (tokens tested in T2.8).
- The hoverable grace period and touch long press make the same content available without a mouse hover.

## 6. Required tests

Delay (opens after 300ms, not before), pointerenter mouse opens / touch does not open, 500ms touch long press opens, pointerleave waits 100ms / over the tooltip keeps it open (1.4.13), blur closes, Escape closes (stack), describedby only while open, role/id, `className` on the panel, presence closing state and `animationend`, disabled. Contract tests cover `withTooltip` (same element for absent/null/false, object options, ReactNode content) and the `tooltip` prop on a Button (hover, focus, object options, icon-only `aria-label` fallback).

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/"],
  "assistedBy": null
}
```
