# Spec: FileExplorer

- Tier: A (Núcleo) · configKey: `components.defaults.FileExplorer`
- Spec source: WAI-ARIA APG tree view, listbox and breadcrumb patterns; WCAG 2.1.1 (keyboard) and 1.4.10 (reflow)
- Status: approved for implementation (2026-11-14; FX1/T1314 revision 2026-11-27)
- Contract: `packages/react/src/FileExplorer/component.json`

## 1. Purpose

A two-pane file browser: a folder tree on one side and the contents of the selected folder on the other, with rename, delete, new-folder and move actions and no real file system. The folder pane renders the library `Tree`, using the same shared tree model (id/label/children, parent map) and APG keyboard behaviour; the browser does not keep a second tree implementation.

## 2. Structure DOM

```html
<div class="fkc-file-explorer" role="group" aria-label="Files" data-fkc-view="list">
  <div class="fkc-file-explorer__tree">
    <div class="fkc-tree" role="tree" aria-label="Folders">…</div>
  </div>
  <div class="fkc-file-explorer__main">
    <nav class="fkc-breadcrumb fkc-file-explorer__path" aria-label="Path">…</nav>
    <div class="fkc-file-explorer__toolbar">
      <div class="fkc-file-explorer__view-toggle">…list/grid buttons…</div>
      <label class="fkc-file-explorer__sort">…sort select…</label>
    </div>
    <div class="fkc-file-explorer__body">
      <div class="fkc-file-explorer__contents">
        <div class="fkc-file-explorer__header">…sortable column buttons…</div>
        <div class="fkc-file-explorer__context">
          <div class="fkc-file-explorer__list">
            <div class="fkc-file-explorer__listbox" role="listbox" aria-label="Folder contents" data-fkc-view="list">
              <div class="fkc-file-explorer__row" role="option" aria-selected="false" data-fkc-kind="file" data-fkc-file-type="image">…</div>
            </div>
            <div class="fkc-file-explorer__empty">…</div>
          </div>
        </div>
      </div>
      <section class="fkc-file-explorer__preview" aria-label="Preview">…</section>
    </div>
  </div>
</div>
```

Parts: `root`, `tree`, `main`, `path`, `toolbar`, `view-toggle`, `view-button`, `sort`, `sort-label`, `sort-select`, `body`, `contents`, `header`, `context`, `list`, `listbox`, `row`, `kind`, `name`, `size`, `modified`, `empty`, `preview`. Attributes: `data-fkc-selected`, `data-fkc-kind`, `data-fkc-item`, `data-fkc-active`, `data-fkc-view`, `data-fkc-file-type`, `data-fkc-drop`.

## 3. Props

`items` (flat list of `{ id, name, kind: 'folder' | 'file', parentId, size?, modified? }`, required) · `currentId?` / `defaultCurrentId?` / `onNavigate?` (controlled and uncontrolled current folder; null is the root) · `selected?` / `defaultSelected?` (`string` for one id or `string[]` for the list; controlled values are never overwritten by internal state). Deprecated aliases: `selectedId?`, `defaultSelectedId?`, `selectedIds?`, `defaultSelectedIds?` — each forwards to the new name, which wins when both are passed. `onSelect?` still reports the primary id and `onSelectionChange?` still reports the full list; neither is deprecated. · `onOpen?` (files) · `onRename?` / `onDelete?` / `onNewFolder?` / `onMove?` (row actions) · `view?` / `defaultView?` / `onViewChange?` (`list` | `grid`) · `sortBy?` / `defaultSortBy?` / `onSortChange?` and `sortDirection?` / `defaultSortDirection?` / `onSortDirectionChange?` (`name` | `modified` | `size`, asc/desc) · `label?` (accessible name; defaults to `fileExplorer.label`) · `renderPreview?` (preview pane for the selected file) · `texts?` (overrides).

## 4. Behaviour (testable rules)

1. Renders `role="group"` with the library Tree for folders, a Breadcrumb of the current path with clickable segments and a labelled `role="listbox"` showing the current folder contents (name, size, modified).
2. No row is selected on mount: the first row carries `data-fkc-active` as the focus target only. Selection changes only after a user action, and controlled `currentId`/`selected` (including the deprecated `selectedId`/`selectedIds` aliases) are never written to internal state — callbacks report the intent instead.
3. Opening is consistent in both panes: a single click selects a folder or file; a double click or `Enter` opens it (`onNavigate` for folders, `onOpen` for files). The tree keeps its APG keyboard behaviour (arrows, expand/collapse, type-ahead) through the shared Tree.
4. `Backspace` goes to the parent folder; `F2` starts an inline rename by activating InplaceEdit through its ref (never by an internal class selector) and confirming calls `onRename`; `Delete` asks through AlertDialog and confirming calls `onDelete`.
5. `ArrowDown`/`ArrowUp` move the selection in the contents list, `Home`/`End` jump to the first and last items; Ctrl/Cmd+click toggles a row and Shift+click selects the range. The tree and the listbox are separate tab stops and both carry an accessible name.
6. The toolbar switches between list and grid views and sorts by name, date or size; clicking a column header toggles the direction. Folders sort before files. Sizes are formatted as B, KB or MB from the registry texts and modified dates are shown as text.
7. Rows show a file-type icon from the core icon set (folder, image, code, script or document). The ContextMenu offers Rename, Delete and New folder for the right-clicked row or the folder background. Dragging a file onto a folder (in either pane) calls `onMove` with the item and destination ids. An empty folder shows the empty message.
8. With `renderPreview` the preview pane appears for the selected file; the component never exceeds its container width and the panes stack on narrow containers.
9. F2 and Delete act only when `onRename` / `onDelete` are provided (otherwise no editor or dialog that would discard the change opens). Long names wrap, and the selected row keeps an outline in forced-colors mode.

## 5. A11y

- The group, tree, breadcrumb, toolbar controls, context menu and listbox each have an accessible name from `texts` or the registry.
- Selection is exposed with `aria-selected` on the option (and `aria-multiselectable` on the listbox); the tree item is selected with `aria-selected` from Tree.
- Every action is available from the keyboard and announces through the existing components (InplaceEdit status and AlertDialog).
- Reflow: the tree, toolbar, contents and preview use `minmax(min(100%, …), 1fr)` grids and `min-inline-size: 0`, so they stack instead of overflowing (WCAG 1.4.10).

## 6. Required tests

Group name and tree/listbox labels; no preselected row; controlled path and selection are not written internally; folder contents order, columns and sorting; single-click selection and double-click/Enter open in both panes; Backspace to parent; F2 rename through InplaceEdit's ref; Delete through AlertDialog; arrow, Home/End and Shift/Ctrl selection; breadcrumb segments; list/grid toggle; file-type icons; context menu actions; drag into a folder; empty state; preview pane and stacked-width CSS.

## Keyboard shortcuts

Configured with the `shortcuts` prop (action to keys, or `false`) or `config.shortcuts.overrides` on the provider. Arrows, Home, End, Enter, Space, Escape and Tab stay fixed for ARIA navigation and are not remappable.

| Id | Default key | Remappable |
| --- | --- | --- |
| `FileExplorer.rename` | `F2` | yes |
| `FileExplorer.delete` | `Delete` | yes (asks for confirmation) |
| `FileExplorer.newFolder` | `Mod+Alt+F` | yes |

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/treeview/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/listbox/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/"
  ],
  "assistedBy": null
}
```
