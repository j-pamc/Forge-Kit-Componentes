# Spec: Diagram

- Tier: C · configKey: `components.defaults.Diagram`
- Spec source: WAI-ARIA labelled group with named focusable children; WCAG 1.1.1 (text alternative), 1.4.1 (use of colour), 2.1.1 (keyboard), 2.5.7 (no path-based gesture needed) and 1.4.10 (reflow)
- Status: approved for implementation (2026-11-17)
- Contract: `packages/react/src/Diagram/component.json`
- Entry: `@forgekc/react/diagrams` (ADR-0006)
- Primitives: GraphLayout (P19) and PanZoom (P18) from `@forgekc/behaviors`
- Consumers: OrgChart, MindMap and Pipeline (this lot); Flowchart and BPMN (V4)

## 1. Purpose

The shared core of the diagram family: draws boxes and the orthogonal lines between them on a canvas that pans and zooms, with a minimap, export and a complete text alternative. The wrappers decide what the nodes and edges mean.

## 2. Props

`nodes: DiagramNode[]` (required; `{ id, label, description?, badge?, tone?, shape?, outline?, glyph?, kindLabel?, issue?, x?, y?, expandable?, expanded? }`) · `edges: DiagramEdge[]` (required; `{ from, to, label?, state? }`) · `label: string` (required, accessible name) · `layout?: 'layered' | 'tree' | 'manual'` (layered; manual uses `x` and `y` of the nodes) · `direction?: 'down' | 'right'` (down) · `nodeWidth?: number` (160) · `nodeHeight?: number` (56) · `arrows?: boolean` (false) · `selected?: string` · `onSelect?: (id: string) => void` · `onNodeToggle?: (id: string) => void` (called by the expand toggle of an expandable node) · `onNodeMove?: (id: string, x: number, y: number) => void` (makes the nodes movable, see rule 11) · `fitKey?: string | number` (the view refits only when it changes) · `controls?: boolean` (true) · `minimap?: boolean` (false) · `export?: boolean | Array<'svg' | 'png' | 'json'>` (false) · `height?: number` (360) · `alternative?: ReactNode` (replaces the default hidden list, for a wrapper that has a better structure) · `texts?: { empty?, zoomIn?, zoomOut?, fit?, leadsTo?, expand?, collapse?, instructions?, exportSvg?, exportPng?, exportJson?, export? }`.

## 3. Behaviour (testable rules)

1. Renders a `figure` whose plot is an `svg` with `role="group"` named by `label`. Each node is a focusable `g` with an accessible name made of its label, description and badge; it is a `button` when `onSelect` is set and an `img` otherwise. A node of the selected id has `aria-pressed="true"` (button) and `data-fkc-selected`.
2. **Layout** comes from GraphLayout: `layered` uses `layoutLayered` over the edges, `tree` uses `layoutTree` over the forest the edges define (each root laid out in turn along the sibling axis), `manual` uses the node coordinates (a missing coordinate is 0). Edges are routed with `routeOrthogonal`; an edge whose target lies before its source on the main axis is routed from the target to the source so the line never doubles back. Unknown endpoints are ignored. `arrows` adds an arrowhead at the target.
3. **Text alternative.** A visually hidden list holds one item per node: its label, description and badge, and the `leadsTo` text with the labels of its targets. The drawing, edges and minimap are decoration and `aria-hidden`.
4. **Keyboard.** One node is the tab stop. `ArrowLeft/Right/Up/Down` move focus to the nearest node in that physical direction (spatial navigation is not mirrored under `dir="rtl"`); `Home` and `End` go to the first and last node in reading order; `Enter` and `Space` call `onSelect`; the toggle of an expandable node is its own button. `+` and `-` zoom, `0` fits the view, `Shift` with an arrow pans.
5. **Pan and zoom** use PanZoom: dragging the background pans after 3 px; `ctrl` with the wheel zooms at the pointer; the controls group offers Zoom in, Zoom out and Fit buttons (when `controls`). The view is fitted when the nodes change and the viewport has a size. Scale stays between 0.1 and 4. The plot is a clipped viewport that never makes the page scroll sideways.
6. **Minimap** (with `minimap`): a small svg of every node as a rectangle and the visible area as an outline; clicking it centres the view there. It is `aria-hidden`.
7. **Export** (with `export`): a toolbar named by `export` with `svg` (the drawing with computed paint inline, a background rectangle), `png` (the same svg rasterised at twice the size through a canvas) and `json` (`{ nodes, edges, positions }`). The buttons are not shown without nodes.
8. **Expand toggles.** A node with `expandable` shows a button inside the node named `Expand {label}` or `Collapse {label}` by `expanded`, with `aria-expanded`; it calls `onNodeToggle` and never `onSelect`.
9. **States.** No nodes renders the `empty` text instead of the svg. Nodes carry `data-fkc-tone` (`default`, `info`, `success`, `warning`, `danger`); a tone never carries meaning without the badge or label text.
10. **Shapes and states (V4a).** `shape` is `rect` (default), `pill`, `diamond`, `parallelogram`, `ellipse` or `subprocess` and sets `data-fkc-shape` (absent for `rect`); `outline` is `thin` (default), `thick` or `double` and sets `data-fkc-outline` (absent for `thin`, `double` also draws an inner ellipse); `glyph` is one character drawn in the node; `kindLabel` is read in the accessible name and the hidden list after the label and is never drawn; `issue` (`error` or `warning`) sets `data-fkc-issue`, and the meaning must also be in the badge. An edge `state` (`pending`, `active`, `done`, `failed`) sets `data-fkc-state` on its line, drawn dotted, thick, solid and dashed. Shapes other than `rect` and `subprocess` centre their text.
11. **Moving nodes (V4b).** With `onNodeMove`, dragging a node (after 3 px) calls it with the new top-left corner in svg units (the pointer distance divided by the scale), and the click that ends a drag does not select; `Alt` with an arrow on a focused node calls it 8 units away, `Alt` with `Shift` 32. The svg gets `data-fkc-movable`. The caller owns the positions (the manual layout) and the drag never pans the view. Without `onNodeMove` none of this exists and `Alt` with an arrow keeps moving the focus. With `fitKey`, the view is fitted again only when that key changes, not on every layout change, so a node that moves does not move the view.
12. Under `prefers-reduced-motion: reduce` there is no transition on the view; under `forced-colors: active` nodes and lines use system colours and keep a border.

## 4. A11y

The diagram is a named group; its meaning lives in the hidden list, so a screen reader user gets every node and its connections in reading order without the drawing. Every pointer action has a keyboard or button equivalent (WCAG 2.5.7). Status is always text (badge), never colour alone.

## 5. Not in this version

Editing (adding, moving and connecting nodes), edge label collision avoidance, curved edges and virtualisation of very large graphs are not implemented.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
