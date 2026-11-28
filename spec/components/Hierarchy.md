# Spec: Hierarchy

- Tier: C · configKey: `components.defaults.Hierarchy`
- Status: draft (2026-11-26) — replaces `OrgChart` and `MindMap` (kept as deprecated aliases)
- Entry: `@forgekc/react/diagrams`
- Engine: internal `Diagram` engine with the tree layout (GraphLayout P19, PanZoom P18)

## 1. Purpose

One component for anything that is a tree drawn as a diagram: an organisation, a mind map, a taxonomy. The layout
is a prop. It can be viewed or edited.

## 2. Props

| Prop | Type | Notes |
|---|---|---|
| `value` / `defaultValue` | `HierarchyNode` | Root node; `{ id, label, description?, avatar?, role?, tone?, children? }` |
| `onChange` | `(root: HierarchyNode) => void` | Only fires in edit mode |
| `layout` | `'org' \| 'mind'` | Default `'org'` |
| `orientation` | `'vertical' \| 'horizontal'` | `org` only; default vertical |
| `editable` | `boolean` | Default `false` |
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
4. Edit mode:
   - Selected node shows a small toolbar: add child, add sibling, rename, delete.
   - Keyboard: Tab adds a child, Enter adds a sibling, F2 renames, Delete removes (with its subtree, after a
     confirm when it has children), Alt+arrows move the node among siblings or to another parent.
   - Drag a node onto another to make it its child; a drop indicator shows the target.
   - Undo/redo (Ctrl+Z / Ctrl+Y); every change calls `onChange` once.
5. Text never renders below 12 px (same rule as Flow).

## 4. A11y

Hidden nested list mirrors the tree (`ul`/`li`), as OrgChart does today. Edit actions announce politely.

## 5. Migration

`<OrgChart root={r} />` → `<Hierarchy value={r} />`; `<MindMap root={r} />` → `<Hierarchy value={r} layout="mind" />`.
