# Spec: Tree

- Tier: A (Núcleo) · configKey: `components.defaults.Tree`
- Spec source: WAI-ARIA `tree`/`treeitem` and `treegrid`; APG Tree View and Treegrid patterns
- Status: approved for implementation (2026-11-14) · treegrid mode merged from TreeTable (2026-11-27)
- Contract: `packages/react/src/Tree/component.json`

## 1. Purpose

A hierarchical list whose branches expand and collapse, with optional selection and checkboxes (APG tree view). When `columns` is given the same hierarchy renders as a treegrid (APG treegrid): the first column holds the tree and the remaining columns hold the node cells. `TreeTable` is now a deprecated wrapper around this mode.

## 2. Structure DOM

```html
<div class="fkc-tree" data-fkc-size="md" role="tree" aria-label="Files">
  <div class="fkc-tree__item" role="treeitem" aria-level="1" aria-setsize="1" aria-posinset="1" aria-expanded="true" aria-selected="false">
    <span class="fkc-tree__row">
      <span class="fkc-tree__toggle" aria-hidden="true"></span>
      <span class="fkc-tree__label">src</span>
    </span>
    <div class="fkc-tree__group" role="group">
      <div class="fkc-tree__item" role="treeitem" aria-level="2" aria-setsize="1" aria-posinset="1" aria-selected="false">
        <span class="fkc-tree__row">
          <span class="fkc-tree__spacer" aria-hidden="true"></span>
          <span class="fkc-tree__label">app.tsx</span>
        </span>
      </div>
    </div>
  </div>
</div>
```

Treegrid mode (`columns`):

```html
<div class="fkc-tree" data-fkc-size="md" data-fkc-layout="grid">
  <div class="fkc-tree__scroll">
    <table class="fkc-tree__table" role="treegrid" aria-label="Budget">
      <caption class="fkc-tree__caption">Project budget</caption>
      <thead class="fkc-tree__head">
        <tr role="row"><th class="fkc-tree__header" role="columnheader" scope="col">Item</th></tr>
      </thead>
      <tbody>
        <tr class="fkc-tree__grid-row" role="row" aria-level="1" aria-setsize="1" aria-posinset="1" aria-expanded="true" aria-selected="false">
          <td class="fkc-tree__cell" role="gridcell" tabindex="0">
            <span class="fkc-tree__lead">
              <span class="fkc-tree__indent" aria-hidden="true"></span>
              <button class="fkc-tree__expand" aria-label="Collapse row" aria-expanded="true" tabindex="-1"></button>
              <span class="fkc-tree__marker" aria-hidden="true"></span>
              <span class="fkc-tree__text">Development</span>
            </span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
```

Parts: `root`, `item`, `row`, `toggle`, `spacer`, `checkbox`, `label`, `group`; treegrid parts: `scroll`, `table`, `caption`, `head`, `header`, `grid-row`, `cell`, `lead`, `indent`, `expand`, `gap`, `marker`, `text`, `sr`, `filter-bar`. Attributes: `data-fkc-size`, `data-fkc-layout`, `data-fkc-align`, `data-fkc-selected`, `data-fkc-disabled`, `data-fkc-expanded`, `data-fkc-checked`.

## 3. Props

`nodes: TreeNode[]` (`{ id, label, children?, disabled?, cells? }`, required) · `columns?` (`{ id, header, align? }[]`; when present the tree renders as a treegrid and `cells` supplies each column) · `filterBar?` (`ReactElement<FilterBarProps>` cloned with `value`, `onChange` and `count`) · `filters?` / `defaultFilters?` / `onFiltersChange?` · `expanded?` / `defaultExpanded?` / `onExpandedChange?` · `selected?` / `defaultSelected?` / `onSelect?` · `checkable?` / `checked?` / `defaultChecked?` / `onChange?` (receives the checked id list; `onCheckedChange?` stays as a deprecated alias and both callbacks are called with the same list) · `label?` (accessible name; defaults to the `tree.label` text, or `treeTable.label` in treegrid mode) · `caption?` (visible treegrid caption) · `size?: 'sm' | 'md'` (md).

## 4. Behaviour (testable rules)

1. Root has `role="tree"` with `aria-label`; each node is `role="treeitem"` with `aria-level`, `aria-setsize`, `aria-posinset`, `aria-expanded` for branches and `aria-selected`; children sit in `role="group"`.
2. Only one treeitem is in the tab order (roving tabindex); `ArrowDown`/`ArrowUp` move between visible nodes, `ArrowRight` expands a closed branch or moves to its first child, `ArrowLeft` collapses an open branch or moves to the parent (mirrored under `dir="rtl"`), `Home`/`End` go to the first and last visible node, `*` expands all siblings, `Enter` or `Space` selects, `Space` toggles the checkbox when checkable.
3. Type-ahead: typing characters focuses the next visible node whose label starts with them.
4. Disabled nodes are skipped by navigation and cannot be selected; long labels wrap and the tree never scrolls the page sideways. A parent checkbox shows the mixed state when only some descendants are checked.
5. Unchecking one child also unchecks its parent branch, so a parent id is reported only while every leaf under it is checked. A parent listed in `checked` still reports `mixed` while some of its leaves are unchecked (T1311).
6. When the focused node leaves the visible tree (a collapsed branch or filtered data), the roving cursor and focus move to the nearest visible ancestor, not the first node (T1311/T1312).
7. **Treegrid mode (`columns`).** Renders a table with `role="treegrid"`, an accessible name, a caption, column headers and body rows with `role="row"`, `aria-level`, `aria-setsize`, `aria-posinset` and `aria-expanded` on branches; only visible rows are rendered. The first cell shows an indent, an expand button with an accessible name and the node text; other cells render `node.cells[column.id]`.
8. Treegrid keyboard follows APG: one cell is in the tab order (roving `tabindex`); `ArrowDown`/`ArrowUp` move between visible rows, `ArrowRight` expands a closed branch then moves into the cells, `ArrowLeft` collapses a branch or moves out to the parent row (mirrored under `dir="rtl"`), `Home`/`End` jump to the first and last visible row and `Enter` or `Space` selects the row. New `columns` reset the active column to the first one (T1312).
9. Treegrid selection is exposed with `aria-selected` and a text-independent marker (a check shape plus visually hidden text), never by colour alone. The scroll container keeps `min-inline-size: 0`, scrolls horizontally inside itself and long text wraps.
10. **Filtering.** `applyFilters` runs over every node from `filters` / `defaultFilters`; a match keeps its ancestors visible and their branches render expanded while filtering. `filters` is controlled, `defaultFilters` seeds the uncontrolled state and `onFiltersChange` receives the complete next state. Only the `filterBar` element given is rendered, cloned with `value`, `onChange` and `count`.

## 5. Modes

### Tree mode (default)

```tsx
import { Tree } from '@forgekc/react';

<Tree label="Files" nodes={nodes} defaultExpanded={['src']} checkable />
```

### Treegrid mode (`columns`, merged from TreeTable)

```tsx
import { FilterBar, Tree } from '@forgekc/react';

<Tree
  label="Budget"
  caption="Project budget"
  columns={[
    { id: 'name', header: 'Item' },
    { id: 'cost', header: 'Cost', align: 'end' }
  ]}
  nodes={[
    {
      id: 'dev',
      label: 'Development',
      cells: { name: 'Development', cost: '120' },
      children: [{ id: 'fe', label: 'Frontend', cells: { name: 'Frontend', cost: '70' } }]
    },
    { id: 'ops', label: 'Operations', cells: { name: 'Operations', cost: '30' } }
  ]}
  defaultExpanded={['dev']}
  filterBar={
    <FilterBar
      fields={[
        {
          id: 'name',
          label: 'Item',
          type: 'text',
          get: (node) => node.cells?.name
        }
      ]}
    />
  }
/>
```

## 6. A11y

The tree is a single composite widget: one tab stop, arrow-key navigation and a stable focus target while branches change. `aria-selected` reflects selection and `aria-checked` (including `mixed`) reflects checkboxes. Disabled nodes keep `aria-disabled` and are skipped by the keyboard. In treegrid mode the grid keeps a single cell in the tab order, every branch can be expanded from the keyboard, the expand control and selected row have registry texts, and long cells wrap so reflow never forces horizontal page scrolling (WCAG 1.4.10).

## 7. Required tests

Structure and ARIA attributes; roving tabindex; arrows, Home/End, `*`, Enter/Space, RTL mirror; type-ahead; disabled skipped and not selectable; mixed checkbox; wrapping CSS; size attribute; registry texts. Treegrid mode: caption/headers/row attributes, indent and expand button, cell navigation, selection marker, filtering with `FilterBar`, active-column reset and nearest-ancestor focus.

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/"
  ],
  "assistedBy": null
}
```
