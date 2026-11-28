# Spec: Positioner (primitive P7)

- Primitive: P7 (file 01, section 2) · Package: `@forgekc/behaviors`
- **Spec source: DOM geometry — our original implementation** (ADR-0001: the Positioner is the contracted fallback even with native anchor positioning; no code from positioning libraries is consulted)
- Status: approved for implementation (2026-11-07)
- Consumers: Select, Combobox, DatePicker, Popover, Tooltip, DropdownMenu, ContextMenu (T6.5+)

## 1. Purpose

Position a floating element next to an anchor, within the viewport, with placement, offset, flip, shift, arrow, and scroll parents.

## 2. API

```ts
type Side = 'top' | 'bottom' | 'left' | 'right';
type Align = 'start' | 'center' | 'end';
type Placement = Side | `${Side}-${Align}`;           // 'bottom' = 'bottom-center'

computePosition({
  anchor: { x, y, width, height },   // anchor rect (viewport coords, fixed strategy)
  floating: { width, height },
  viewport: { width, height },
  placement = 'bottom', offset = 8, padding = 8,
  direction: 'ltr' | 'rtl' = 'ltr',
  arrow?: { size } | null
}) => { x, y, placement /* actual */, strategy: 'fixed', arrow: { x, y } | null }

getScrollParents(el) => HTMLElement[]       // ancestors with overflow != visible
createPositioner(anchor, floating, opts) => { update(), destroy(), placement() }
```

## 3. Behavior (testable rules)

1. **Base placement (LTR):** `bottom-*` → `y = anchor.bottom + offset`, alignments on x (start = anchor's left edge; center; end = right edge − width). `top-*` mirrors on y. `left/right-*` swap the axes.
2. **RTL:** on vertical placements, `start` = right and `end` = left (inverted). `direction: 'auto'` reads the nearest `dir`.
3. **Offset:** gap between anchor and floating element.
4. **Flip:** if the preferred side overflows the viewport (with padding) and the opposite side fits, rotate to the opposite. If both fit, keep the preferred one.
5. **Shift:** after the flip, clamp the cross axis to the viewport (`clamp` with padding).
6. **Arrow:** cross-axis center = anchor center relative to the floating element, clamped to the margins (`arrow.size`); on the placement axis it stays 0 (`bottom` side) or the floating element's dimension (`top` side) — the consumer applies `translate(-50%)`.
7. **`fixed` strategy:** x/y in viewport coordinates; the floating element lives in a portal/top layer (LayerStack P2).
8. **Scroll parents:** `getScrollParents` exposes the scrollable ancestors; `createPositioner` listens to **a single `scroll` in capture on the window** (covers ancestor *and* document without double firing — a refinement found by the tests) and `resize`; `destroy()` removes everything.
9. **Deterministic:** same input → same output (pure numbers, no state).

## 4. A11y / integration

- Positioning never hides focus: the consumer keeps focus on the field while the floating element opens (APG Combobox/Listbox).
- `prefers-reduced-motion`: consumers animate with the tokens (--fkc-duration-*), not here.

## 5. Required tests

Placement (all sides + aligns), RTL, offset, flip (with and without room), shift/clamp, padding, arrow (centered and clamped), scroll parents, createPositioner (applies styles, listens to scroll/resize, destroy cleans up), determinism.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied; original geometry",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"],
  "assistedBy": null
}
```
