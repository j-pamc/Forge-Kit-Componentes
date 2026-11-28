> **@deprecated** Use `Tree` with the `columns` prop instead (treegrid mode in `spec/components/Tree.md`). `TreeTable` is now a thin wrapper that maps `rows` onto Tree nodes and will be removed in the next major version (2026-11-27).

# Spec: TreeTable

- Tier: A (Núcleo) · configKey: `components.defaults.TreeTable`
- Spec source: WAI-ARIA APG treegrid pattern; WCAG 2.1.1 (keyboard), 1.4.1 (use of color) and 1.4.10 (reflow)
- Status: deprecated — the API still exports the wrapper, but `Tree` with `columns` is the implementation
- Contract: `packages/react/src/TreeTable/component.json`

## 1. Purpose

A table whose rows form a hierarchy that expands and collapses (APG treegrid). **Deprecated:** `TreeTable` is a thin wrapper that maps its `columns`, `rows` and filter props to `<Tree columns={…} nodes={…} />`; the treegrid behaviour, keyboard model, filtering and rendering now live in `Tree` and are tested there. This wrapper keeps the old prop names and the `fkc-tree-table` root class for one major version.

## 2. Props

`columns` (array of `{ id, header, align? }`, required; the first column holds the expand control) · `rows` (array of `{ id, cells, children? }`, required) · `filterBar?` (`ReactElement<FilterBarProps>`; the consumer passes `<FilterBar fields={…} quickFilters={…} />` and Tree clones it with `value`, `onChange` and `count`) · `filters?` / `defaultFilters?` / `onFiltersChange?` (controlled and uncontrolled `FilterState`) · `expanded?` / `defaultExpanded?` / `onExpandedChange?` (controlled and uncontrolled branch ids) · `selected?` / `defaultSelected?` / `onSelect?` (controlled and uncontrolled selected row) · `label?` (accessible name) · `caption?` (visible caption).

The wrapper maps `rows` to `TreeNode[]` (`label` comes from the first column, `cells` are preserved) and forwards every other prop to `Tree`. `fieldsFromColumns(columns)` stays exported for the composed `filterBar`.

## 3. Behaviour

The behaviour is the treegrid mode of `Tree` (`spec/components/Tree.md`, sections 4.7–4.10): table semantics, roving gridcell tabindex, APG treegrid arrows, a selection marker plus hidden text, horizontal scrolling inside the wrap with wrapped cell text, nearest-visible-ancestor focus when the active row leaves the grid, and composition-based `FilterBar` filtering.

## 4. A11y

The grid has a name from `label`, then the registry text `treeTable.label`; `caption` is rendered as the visible table caption. The expand control has an accessible name from `treeTable.expand` / `treeTable.collapse`, and the selected row is announced with `aria-selected` plus the `treeTable.selected` text. Long cell content wraps, so reflow never forces horizontal page scrolling (WCAG 1.4.10). All of it is implemented and tested by `Tree`.

## 5. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/"],
  "assistedBy": null
}
```
