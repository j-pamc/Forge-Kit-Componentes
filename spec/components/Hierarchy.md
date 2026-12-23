# Spec: Hierarchy

- Tier: C · configKey: `components.defaults.Hierarchy`
- Status: draft (2026-11-26) — one component for org charts and mind maps
- Stability: **experimental** — props and behaviour may change in any release
- Entry: `@forgekc/react/diagrams`
- Engine: internal `Diagram` engine with the tree layout (GraphLayout P19, PanZoom P18)

## 1. Purpose

One component for anything that is a tree drawn as a diagram: an organisation, a mind map, a taxonomy. The layout
is a prop. It is view-only.

## 2. Props

| Prop | Type | Notes |
|---|---|---|
| `value` | `HierarchyNode` | **Required** root node; `{ id, label, description?, avatar?, role?, tone?, children? }` |
| `layout` | `'org' \| 'mind'` | Default `'org'` |
| `orientation` | `'vertical' \| 'horizontal'` | `org` only; default vertical |
| `collapsible`, `defaultCollapsed` | `boolean`, `string[]` | Collapse subtrees |
| `selected` / `onSelect` | | Node selection |
| `label`, `height`, `controls`, `minimap`, `export`, `texts`, `className`, `style` | | As the engine |

## 3. Behaviour

1. `layout="org"`: cards with avatar (image or initials), name and role; children centred under the parent;
   straight elbow connectors; the root card is emphasised.
2. `layout="mind"`: the root is a pill in the centre; first-level branches alternate left and right; edges are
   smooth curves; each first-level branch takes one colour from the categorical palette and its descendants
   inherit it; nodes are text on a soft tinted background, not boxes.
3. A collapsed node shows a count badge (`+5`) instead of its subtree.
4. The hierarchy is view-only: there is no edit toolbar, inline rename, drag-to-reparent or `onChange`.
5. Text never renders below 12 px (same rule as Flow).

## 4. A11y

Hidden nested list mirrors the tree (`ul`/`li`), as OrgChart does today.

## 5. Migration

`<OrgChart root={r} />` → `<Hierarchy value={r} />`; `<MindMap root={r} />` → `<Hierarchy value={r} layout="mind" />`.
