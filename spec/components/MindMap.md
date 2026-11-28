# Spec: MindMap

- Tier: C · configKey: `components.defaults.MindMap`
- Spec source: Diagram (spec/components/Diagram.md); WCAG 1.1.1, 2.1.1, 2.5.7
- Status: approved for implementation (2026-11-17)
- Contract: `packages/react/src/MindMap/component.json`
- Entry: `@forgekc/react/diagrams` (ADR-0006)
- Primitives: GraphLayout (P19), PanZoom (P18), through Diagram

## 1. Purpose

A central idea with branches growing to both sides, collapsible and pannable.

## 2. Props

`root: MindNode` (required; `{ id, label, description?, children? }`) · `label?: string` · `onSelect?: (id: string) => void` · `collapsible?: boolean` (true) · `defaultCollapsed?: string[]` · plus `minimap`, `export`, `height` and `texts` as Diagram.

## 3. Behaviour (testable rules)

1. The root sits in the middle; its children are split in order between the right side (first half, rounded up) and the left side, each side laid out with `layoutTree` in the `right` direction and the left side mirrored, so a branch never crosses the root.
2. Every node with children is expandable: the toggle collapses its branch and the layout is recomputed without the hidden nodes; the root cannot be collapsed. `defaultCollapsed` lists the branch ids collapsed at the start.
3. Edges have no arrowheads; the accessible name and hidden list come from Diagram, with the `leadsTo` text naming each node's children.
4. A collapsed branch shows the number of hidden descendants in the badge of its node.
5. Everything else (keyboard, pan, zoom, minimap, export) is Diagram.

## 4. A11y

As Diagram: the hidden list carries the hierarchy; the collapsed count is text in the badge.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-17",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/"],
  "assistedBy": null
}
```
