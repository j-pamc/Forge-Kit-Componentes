# Spec: OrgChart

- Tier: A (Núcleo) · configKey: `components.defaults.OrgChart`
- Spec source: WAI-ARIA nested list structure and disclosure pattern; WCAG 1.3.1, 2.1.1 and 1.4.10
- Status: rebuilt on Diagram for the visual lot, V3 (2026-11-17); rules 1 to 5 are the contract of 2026-11-14, rules 6 and 7 are new
- Entry: `@forgekc/react/diagrams` (ADR-0006), no longer exported from `@forgekc/react`
- Primitives: GraphLayout (P19), PanZoom (P18), through Diagram
- Contract: `packages/react/src/OrgChart/component.json`

## 1. Purpose

Shows a reporting hierarchy as a tree diagram, vertical or horizontal, with a nested-list structure that assistive technology can follow.

## 2. Props

`root: OrgNode` (required), where `OrgNode = { id: string; label: string; description?: string; children?: OrgNode[] }` · `orientation?: 'vertical' | 'horizontal'` (vertical) · `label?: string` (accessible name) · `onSelect?: (id: string) => void` · `collapsible?: boolean` (false).

## 3. Behaviour (testable rules)

1. The hierarchy is drawn by Diagram (tree layout); each node is a card with the label and description. The nested list is kept as the hidden text alternative: real nested `ul`/`li` elements (no `role="tree"`) that carry the same labels and depth.
2. With `onSelect` each card is a button; with `collapsible` a toggle button with `aria-expanded` shows or hides the branch and the layout is recomputed; Enter/Space activate.
3. `orientation` sets `data-fkc-orientation`: vertical lays children in a row below the parent, horizontal lays them in a column beside it; the canvas pans and zooms inside its own viewport and never makes the page scroll sideways.
4. A hierarchy of 200 nodes renders without performance problems (no per-node effects).
5. Without `collapsible` every branch is shown (a branch collapsed earlier cannot stay hidden); `OrgNode` is exported with `OrgChartProps`.

6. **Props added:** `minimap?`, `export?`, `height?` and `texts?` as Diagram; the root and the nodes keep the same shape.
7. A hierarchy of 200 nodes renders with one layout computation (memoised on the tree and the collapsed set) and no per-node effects.

## 4. A11y

The wrapper is a named group and the hierarchy is a real nested list, so screen readers announce depth and position. Cards are native buttons when selectable and toggles are native buttons with `aria-expanded` and `aria-controls`; the `+`/`−` glyph is decorative and the accessible name comes from the registry (`Expand {label}` / `Collapse {label}`). Connectors are decorative pseudo-elements, never the only carrier of meaning.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
