# Spec: Menubar

- Tier: A (Core) · configKey: `components.defaults.Menubar`
- Spec source: W3C ARIA APG menubar pattern; WAI-ARIA `aria-haspopup` and `aria-expanded`
- Status: approved for implementation (2026-11-14)
- Machine contract: `packages/react/src/Menubar/component.json`

## 1. Purpose

A desktop-style horizontal menu bar whose items open drop-down menus.

## 2. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| menus | Array<{ id: string; label: string; items: Array<{ id: string; label: string; onSelect?: () => void; disabled?: boolean; shortcut?: string[] }> }> | — | **Required**: top-level menus and their entries |
| label | string | — | **Required**: accessible name of the menu bar |
| size | sm \| md | md | Height and text size token |
| className | string | — | Extra class names on the root |

## 3. Behaviour (testable rules)

1. The root has `role="menubar"` and `aria-label`; each top-level item is a `button` with `role="menuitem"`, `aria-haspopup="menu"` and `aria-expanded`; only one item is in the tab order (roving tabindex).
2. ArrowRight/ArrowLeft move between top-level items (mirrored under `dir="rtl"`) and, when a menu is open, open the neighbour menu; ArrowDown, Enter or Space open the menu with the first item focused; Escape closes and returns focus to the top-level item; Home/End go to the first and last item. With `orientation="vertical"` ArrowDown/ArrowUp move between items, ArrowRight (ArrowLeft under `dir="rtl"`) opens the menu beside the item, and the root exposes `aria-orientation="vertical"`.
3. The drop-downs reuse the existing Menu component (roles, roving focus, type-ahead and submenus are not reimplemented); choosing an entry calls its `onSelect` and closes the menu.
4. Hovering a top-level item while another menu is open opens it; the bar scrolls inside its own container on narrow screens and never makes the page scroll sideways.
5. The roving tab stop follows the `menus` list and a removed open menu is closed; transitions stop under reduced motion and the open menu keeps an outline in forced-colors mode.

## 4.1 Responsive behaviour (RS1)

The bar declares an inline-size container (`fkc-menubar`) and collapses at **40rem of its own
width**, independent of the viewport.

- **Wide (≥40rem):** the normal `role="menubar"` with roving tabindex and drop-downs is unchanged.
- **Narrow (<40rem):** one `fkc-menubar__collapsed` button replaces the bar. It exposes
  `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`; its `role="menu"` lists each
  top-level menu as a `menuitem` with `aria-haspopup="menu"`, and each entry keeps its native
  submenu. ArrowDown/Enter/Space open it; Escape closes it and returns focus to the button.
  `data-fkc-collapsed` exposes the state.

## 4. A11y

- `role="menubar"` with the required accessible name groups the top-level items for assistive technology.
- Each top-level item announces itself as a menu item that opens a menu, and `aria-expanded` reports the open state.
- Roving tabindex keeps one tab stop while the arrow keys move focus, with left and right mirrored under RTL.
- Focus always returns to the top-level item when a menu closes with Escape or after an entry is chosen.
- The drop-down keeps the Menu surface semantics, so type-ahead, roving focus and submenus stay consistent.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/menubar/",
    "https://www.w3.org/TR/wai-aria-1.2/#menubar"
  ],
  "assistedBy": null
}
```
