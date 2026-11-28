# Spec: DataTable

- Tier: A (Núcleo) · configKey: `components.defaults.DataTable`
- Spec source: W3C ARIA APG table pattern; WHATWG HTML table — allowed sources only, no third-party library code
- Status: approved for implementation (2026-11-10)
- Contract: `packages/react/src/DataTable/component.json`
- Composes: Pagination (peer), P8 CollectionModel (selection), FilterBar (filters), P8 `applyFilters`

## 1. Purpose

A semantic table for tabular data with sortable columns and client-side pagination, optionally a selectable APG grid. It is the base of W7: server mode, filters, selection/grid, inline editing, responsive CardList, virtualization, reorder, expansion and persistence are separate tasks and must not leak into this component.

The component never hides data silently: pagination is explicit, sorting has a visible state (`aria-sort`), and an empty table says so.

## 2. Structure DOM

```html
<div class="fkc-data-table" data-fkc-page-size="10">
  <div class="fkc-data-table__wrap" role="region" aria-label="Data table" tabindex="0">
    <table class="fkc-data-table__table" aria-rowcount="42" aria-colcount="4">
      <caption class="fkc-data-table__caption">Tasks</caption>
      <thead class="fkc-data-table__head">
        <tr class="fkc-data-table__row">
          <th class="fkc-data-table__header fkc-data-table__select-cell" scope="col">
            <input type="checkbox" aria-label="Select all rows">
          </th>
          <th class="fkc-data-table__header" scope="col" aria-sort="ascending">
            <button type="button" class="fkc-data-table__sort">Name <span class="fkc-data-table__sort-icon">…</span></button>
          </th>
          <th class="fkc-data-table__header" scope="col">Status</th>
        </tr>
      </thead>
      <tbody class="fkc-data-table__body">
        <tr class="fkc-data-table__row" aria-selected="true">
          <td class="fkc-data-table__cell fkc-data-table__select-cell"><input type="checkbox" aria-label="Select row 1"></td>
          <td class="fkc-data-table__cell">…</td>
          <td class="fkc-data-table__cell">…</td>
        </tr>
        <tr class="fkc-data-table__row"><td class="fkc-data-table__cell" colspan="4">No rows</td></tr>
      </tbody>
    </table>
  </div>
  <nav class="fkc-pagination" aria-label="Pagination">…</nav>
</div>
```

Parts: `root`, `wrap`, `table`, `caption`, `head`, `body`, `row`, `header`, `header-label`, `cell`, `sort`, `sort-icon`, `resize`, `empty`, `select-cell`, `selection`, `cards`, `card`, `card-head`, `card-title`, `card-fields`, `card-value`, `card-value-row`, `card-edit`, `cards-empty`, `sort-control`, `sort-menu`, `sort-item`, `sort-row`, `sort-level`, `sort-add`, `column-menu`, `column-menu-row`, `column-name`, `column-move`, `expand-cell`, `expand`, `detail-row`, `detail-cell`, `detail`, `row-actions`, `bulk-action`, `edit`, `edit-input`, `edit-error`, `row-edit`, `row-edit-actions`, `state`, `skeleton`, `skeleton-row`, `loading-bar`.
Attributes: `data-fkc-page-size`, `data-fkc-align` (cell), `data-fkc-selected` (row), `data-fkc-pin` (pinned header and cell), `data-fkc-cell`/`data-fkc-row-index`/`data-fkc-col-index` (grid cells), `data-fkc-edit-row` (row Edit button), `aria-sort` (header), `aria-selected` (grid row).

In `grid` mode the table renders `role="grid"`, the header/body `rowgroup`, rows `row`, headers `columnheader` and cells `gridcell`.

Below 40rem (640 px of container width) the table is replaced by a card list:

```html
<ul class="fkc-data-table__cards" aria-label="Tasks">
  <li class="fkc-data-table__card" aria-selected="true">
    <div class="fkc-data-table__card-head">
      <input type="checkbox" aria-label="Select row 1">
      <div class="fkc-data-table__card-title"><span>Name</span><strong>Ada</strong></div>
    </div>
    <dl class="fkc-data-table__card-fields">
      <div><dt>Status</dt><dd>Active</dd></div>
    </dl>
  </li>
</ul>
```

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| columns | `DataTableColumn<T>[]` | — | `id`, `header`, `cell(row)`, optional `sortable`, `sortValue(row)`, `compare(a,b)`, `align`, `width`, `resizable`, `pin: 'start' \| 'end'`, `filterable` (default true), `filterType: 'text' \| 'number' \| 'date' \| 'select' \| 'boolean'`, `options`, `filterOptions` (legacy alias), `editable`, `editValue(row)`, `validate(value,row)`, `priority` 1–5 (default 3) |
| getRowId | `(row: T) => string` | — | stable key per row |
| caption | `ReactNode` | — | rendered as `<caption>`; a string also names the scroll region |
| data | `T[] \| DataTableLoader<T>` | — | an array is sorted, filtered and paged in the browser; a loader `(query, { signal }) => Promise<{ rows, total? }>` is called for every page, sort, filter and search change, and the table keeps the loading and error state itself Cursor paging: when the loader's result has `nextCursor` (a string, or `null` on the last page) the pager shows Previous and Next only, the loader receives `query.cursor` after the first page, and `aria-rowcount` is -1. |
| query / defaultQuery | `Partial<DataTableQuery>` | `{ page: 1, pageSize: 10, sort: null, sorts: [], filters: {}, globalFilter: '' }` | `page`, `pageSize`, `sort`, `sorts`, `filters`, `globalFilter`; `sorts` lists the sort levels in priority order and `sort` is `sorts[0] ?? null`: a patch that sets either one sets both; `query` controls only the fields it gives |
| multiSort | `boolean` | `false` | several sort levels: Shift+click (and Shift+Enter on a header) adds, flips or removes a level, the Sort by popover edits the levels and the active row shows one numbered chip per level; `false` keeps the single sort |
| onQueryChange | `(query: DataTableQuery) => void` | — | once per user action (a sort change that resets the page reports once) |
| pagination | `false \| { sizes?: number[], virtual?: boolean }` | `{}` | `false` shows every row without a pager; `sizes` feeds the page size selector; `virtual` forces or disables windowed rows |
| filtering | `{ saved?: DataTableSavedFilter[] }` | — | `saved`: presets `{ id, name, globalFilter?, filters? }[]` rendered as one-click quick filters in the FilterBar |
| filterBar | `boolean \| { quickFilters?: QuickFilter[], fields?: string[] }` | `true` | always-visible FilterBar above the table; `quickFilters` are one-click states, `fields` restricts the offered column ids, `false` hides the bar and its search |
| selection | `'none' \| 'single' \| 'multiple' \| { mode, value?, defaultValue?, onChange? }` | `'none'` | leading selection column: radios for `single`, checkboxes for `multiple`; the object form controls or observes the selected ids |
| expansion | `{ render(row), value?, defaultValue?, onChange? }` | — | enables the expansion column and the detail panel |
| interaction | `'table' \| 'grid' \| 'cell-edit' \| 'row-edit'` | `'table'` | `grid`: APG Grid semantics and keyboard; `cell-edit`: grid plus inline text editing; `row-edit`: edits every editable cell of one row at a time, in the table layout |
| onRowActivate | `(row: T) => void` | — | Enter on a grid cell (primary row action) |
| onCellEdit | `({ row, rowId, columnId, value }) => void` | — | commit of a validated edit |
| onRowEdit | `({ row, rowId, values }) => void \| Promise<unknown>` | — | commit of a validated row edit; a returned promise keeps the row busy until it settles |
| columnMenu | `boolean \| { reorder?: boolean; hide?: boolean }` | `false` | toolbar Columns menu: visibility and order; the object form enables `reorder` and `hide` by default |
| actions | `{ row?, bulk?, onError? }` | — | `row`: `{ id, label, run(row, ctx), danger?, disabled?, confirm?, reload? }[]` in a trailing menu; `bulk`: same with `run(rows, ctx)` for the selection; `ctx` is `{ reload, query, setQuery, selection, clearSelection }`. A returned promise puts the action in a pending state and reloads a loader table when it resolves (`reload: false` opts out); a rejection goes to `onError(error, actionId)` or, without it, to the error state |
| states | `{ loading?, skeletonRows?, empty?, noResults?, error? }` | — | `loading`: `'row'` or `'skeleton'`; `skeletonRows` 1 to 20, default `min(pageSize, 5)`; `empty` and `noResults` replace the default messages; `error` forces the error state (a loader failure sets it by itself, with a Retry button that reloads) |
| persist | `string \| { key: string; storage?: 'local' \| 'url' }` | — | a string is a storage key: the uncontrolled sort levels, page size, filters, search text, column order, hidden columns and widths are saved in localStorage (`fkc:datatable:<key>`) and restored after mount; controlled fields are not stored; unreadable or corrupt storage is ignored. `storage: 'url'` keeps page, page size, sort, filters and search in the address instead (`<key>.page`, `.size`, `.sort` as `column:asc`, `.q`, `.f.<column>`), replacing the history entry without navigating; unknown or malformed parameters are ignored |
| texts | `{ empty?, loading?, noResults?, error?, retry?, sortBy?, label?, search?, filters?, clearFilters?, filterBy?, all?, saveFilter?, filterName?, sortNone?, sortAscending?, sortDescending?, selectRow?, selectAllRows?, selected?, clearSelection?, editCell?, editing?, editSaved?, editCanceled?, editRow?, saveRow?, cancelRow?, rowSaved?, rowCanceled?, editFailed?, expandRow?, collapseRow?, rowActions?, bulkActions?, rowDetail?, resizeColumn?, columns?, moveLeft?, moveRight?, columnMoved?, columnHidden?, columnShown?, ascending?, descending?, addSortLevel?, moveSortUp?, moveSortDown?, removeSort?, sortLevel?, sortedBy?, sortThen?, sortCleared? }` | context `datatable.*` | accessible labels |
| className | string | — | root |
| view | `'auto' \| 'table' \| 'list' \| 'cards'` | `'auto'` | layout to render |
| fill | `boolean` | `false` | the table takes the height of its container (give the parent a height): the rows scroll inside the wrap and the header stays visible |
| ref | `Ref<DataTableHandle>` | — | `reload()`, `setQuery(patch)`, `getQuery()` for buttons outside the table |

Follow the props conventions: value semantics are `onX(value)` (not the event); no aliases.

## 4. Behaviour (testable rules)

1. **Semantics:** a real `<table>` with `<caption>` (when given), `<th scope="col">` and one row per visible item; `aria-rowcount` is the full row count, `aria-colcount` the column count.
2. **Keys:** each row uses `getRowId(row)`; rendering never relies on the array index.
3. **Sorting:** clicking a sortable header toggles `asc` → `desc` → `none` on that column; changing column starts at `asc`; with `multiSort`, Shift+click adds the column as the next level (`asc`), flips a present level and removes it on the third press; `aria-sort` is set only on the sorted header (`ascending`/`descending`), `none` on other sortable headers; non-sortable headers have no `aria-sort`. The first click on a new column resets pagination to page 1.
4. **Comparator:** `compare` wins; otherwise `sortValue` values are compared as numbers, dates, or `localeCompare` strings; `null`/`undefined` sort last regardless of direction; ties keep the original order (stable).
5. **Pagination:** only the current page is rendered; an out-of-range page clamps to the last page; changing page size resets to page 1; Pagination renders only when `rows.length > pageSize`.
6. **Empty:** zero rows renders one cell with `colspan` equal to the column count and the empty message; no pagination.
7. **Controlled paths:** `sort`/`page`/`pageSize` props win; callbacks report every requested change but never mutate the prop.
8. **No hidden data:** the component never truncates a cell or removes rows; horizontal overflow is the wrapper's scroll.
9. **Loader:** with a function in `data`, the rows it returns are the current page and are neither sorted nor sliced; `total` drives pages and `aria-rowcount`; each page, page size, sort, filter or search change calls the loader with the query and a new `AbortSignal` and aborts the previous one (typing in a filter waits 250 ms); unmount aborts the last one. A rejected loader shows the error state with the message, and Retry runs it again. `ref.reload()` runs it with the current query.
10. **Loading:** while the loader runs, the table sets `aria-busy` and `data-fkc-loading`; an empty loading page shows the `datatable.loading` row instead of the empty message.
11. **Global search:** the FilterBar search replaces the old toolbar input; it matches the text and select fields (case and accent insensitive), debounces by 200 ms, applies before sorting and pagination, resets to page 1 and reports through `onQueryChange` in server mode.
12. **Column filters:** the FilterBar renders active filters as editable chips and adds fields from a named Fields menu. Each `filterable` column becomes a field whose type comes from `filterType`, `options`, `filterOptions` or, when omitted, from the values (number, date, boolean, select for up to 20 distinct values, otherwise text). Filters combine with AND and with the search; `Clear all` clears the filters, the search and the sort, and the result count (`n results`) is shown in the active row, or in the bar while nothing is active.
13. **Saved filters:** `filtering.saved` presets are rendered as FilterBar quick filters; selecting one applies its stored global/column values.
14. **Selection:** `selection` adds a leading column and row ids are `getRowId(row)`. `single` uses grouped radios and replaces the selection; `multiple` uses checkboxes and toggles. `selection.value` wins over `selection.defaultValue`; `selection.onChange` reports the next ids without mutating the prop.
15. **Select all:** the header checkbox selects every visible row or clears the visible rows when all are selected; it is indeterminate when only some are selected. Multi-select only.
16. **Range selection:** Shift+click, Shift+Space or Shift+ArrowUp/Down extends from the last anchor to the target across the visible page and unions with the existing selection. Selection logic comes from the P8 CollectionModel (T5.7).
17. **Grid semantics:** `grid` renders `role="grid"` with named table, `aria-multiselectable` for multiple selection and `aria-selected` on data rows. The header/body are `rowgroup`, headers `columnheader` and data cells `gridcell`; the selection column counts in `aria-colcount` and the empty row `colspan`.
18. **Grid focus:** exactly one cell is tabbable (`tabindex="0"`, the rest `-1`); pointer focus moves the active cell; when rows or page change and the active row is gone, focus state resets to the first data cell. Interactive content inside a cell keeps its own keys.
19. **Grid keys:** Arrow keys move one cell and swap horizontally under `dir=rtl`; Home/End go to the first/last cell of the row, Ctrl+Home/Ctrl+End to the first/last cell of the grid, PageUp/PageDown move a page (clamped); Space toggles the row selection, Ctrl+A selects the visible page, Enter calls `onRowActivate` and Tab leaves the grid.
20. **Selection announcement:** a polite live region reports `n selected` in the selection bar, which is rendered only while rows are selected and has a Clear selection button (never rendered while `selection="none"`); the selected row also has `data-fkc-selected`.
21. **Editing:** `interaction="cell-edit"` makes editable columns (`editable`) start a text input on F2, Enter or double click; the value comes from `editValue` (raw/sort value by default). Editing implies grid mode, so all keyboard navigation stays available around the input.
22. **Commit and cancel:** Enter or blur validates with `validate(value, row)` and then calls `onCellEdit({ row, rowId, columnId, value })`; Escape cancels without reporting. A validation error keeps the editor open, sets `aria-invalid`, describes the message and announces it.
23. **Edit announcement and focus:** a polite live region announces `editing` and `editSaved`/`editCanceled`; focus returns to the cell after Enter/Escape, while a blur/Tab commit leaves focus where the user moved it.
24. **Non-editable cells:** Enter keeps the primary row action (`onRowActivate`) and F2 does nothing; grid cells expose `aria-readonly` when editing is enabled.
25. **Container layout:** the root observes its own inline size. At 64rem or more every column is shown; between 40 and 64rem columns with priority 4 or 5 are removed from the table (and from `aria-colcount`), the table scrolls horizontally and its first column stays in view; below 40rem the table is replaced by the card list. Priority 1 is never hidden; the default priority is 3.
26. **Card list:** one card per visible row; priority-1 columns form the card title and priorities 2–3 become label/value pairs. Selection, inline editing (each editable field has an `editCell` button), sorting, page size and pagination still work, and the empty/loading message is rendered as a card.
27. **Toolbar:** one row above the table. Left: the search field and the quick filters (toggle chips). Right: `Filter` (a count badge while filters are active; it opens the field menu), `Sort by` (a popover listing the sortable columns: choosing the active column flips its direction, any other column starts ascending), `Columns` and the `filterBarEnd` slot (for example Export). Below 40rem these buttons show their icon only; the label stays in the accessible name and as a tooltip. The row wraps on small widths and the page never scrolls horizontally.
27a. **Active row:** rendered only while a filter, the search or a sort is active. It holds one removable chip per filter and one chip for the sort (the chip removes the sort), then `Clear all` and the result count.
27b. **Selection bar:** with one or more selected rows it replaces the search and quick filters on the left of the toolbar: the selected count, the bulk actions and Clear selection. Without a selection it is not rendered.
27c. **Multi-column sort:** with `multiSort`, rows are ordered by the levels in turn (each level uses its column's `compare` or `sortValue`); ties fall through to the next level and then keep the original order. Headers show the level number next to the arrow when there is more than one level; `aria-sort` stays on the primary column. The Sort by popover lists the levels: a column select, a direction toggle, move up and move down, remove, and `Add sort level` (the next unused sortable column). The live region announces `Sorted by Due ascending, then Priority descending`. The loader receives `query.sorts`; `onSortChange` receives the primary sort and `onSortsChange` the levels.
28. **Stability:** resizing across breakpoints keeps the page and sort/page state; a hidden active grid cell resets to the first visible cell.
29. **Expansion:** `expansion.render` adds a leading toggle column. The toggle button has `aria-expanded` and `aria-controls`; an expanded row renders one detail row spanning every column (including the leading and trailing ones) directly below it. Multiple rows may be open; `expandedRows` wins over `defaultExpandedRows` and `onExpandedChange` reports the next ids.
30. **Row actions:** `actions.row` adds a trailing menu per row (trigger named `actions.row` + row number) with danger/disabled support. In the card list the same menu sits in the card head, so actions are never hidden by the layout.
31. **Bulk actions:** with a selection and `actions.bulk`, the selection bar renders those actions next to the selected count and passes the current selected ids to `onSelect`; disabling or clearing the selection hides them.
32. **Destructive confirmation:** an action with `confirm` asks through `useConfirm` (AlertDialog) before calling `onSelect`; dismissing the dialog never runs the action. Without a provider the action is cancelled.
33. **Detail accessibility:** the detail panel is a named region connected to its toggle; the table `aria-rowcount` includes the open detail rows and the card detail stays inside its list item.
34. **State priority:** `error` wins, then an empty `loading` page, then no rows. With no rows the toolbar stays and the table/cards are replaced by one state block: `error` (retry action when the loader (or `ref.reload()`)), `noResults` (clear-filters action when a search/filter is active) or `empty`.
35. **No results:** a client filter/search that leaves zero rows, or a server page with `total=0` while a query is active, shows the no-results state instead of the empty state.
36. **Loading with rows:** a server refresh keeps the current rows, sets `aria-busy` and shows an indeterminate loading bar plus a polite status; an empty loading page keeps the table out of the way.
37. **Loading modes:** `states.loading="row"` (default) shows the loading message; `states.loading="skeleton"` renders `min(pageSize, 5)` aria-hidden skeleton rows (or cards) with a visually hidden status, so no fake data is read.
38. **State actions:** the error Retry calls the loader (or `ref.reload()`); the no-results action calls the internal clear (filters + search + page 1); both use the same message overrides as the rest of the component.
39. **Actions that call an API:** `run` may return a promise. While it is pending the action is disabled (a repeated click does nothing); when it resolves a loader table reloads (unless `reload` is false) and a bulk action clears the selection; when it rejects, `actions.onError(error, id)` is called, or the error state is shown if there is no handler. `ctx.reload`, `ctx.setQuery` and `ctx.clearSelection` let an action refresh, change page or clear the selection by itself. Bulk actions receive the selected rows loaded in this session, so a selection that spans pages still gets its rows.
40. **Persistence:** with `persist`, the stored sort, page size, filters and search are applied after mount (the first render matches the server render), a loader waits for the restore, and every later change is saved; storage errors are ignored.
41. **Resizable columns:** a `resizable` column renders a vertical separator handle after its label or sort button, never inside the sort button, with the name `resizeColumn` replacing `{name}`. Dragging the handle reports the new width in pixels through the engine `onColumnResize` (mirrored under `dir=rtl`); ArrowRight/ArrowLeft change it by 16 px (swapped under `dir=rtl`); Escape and a double click report `null` to restore the column width. The width never goes below 32 px. The base is the measured header width, otherwise `width` as rem or px, otherwise 160. The handle is only rendered in the table layout and has `touch-action: none`, a column-resize cursor, a hit area of at least 24 px and a focus ring.
42. **Pinned columns:** `pin: 'start'` and `pin: 'end'` mark the header and every body cell of the column with `data-fkc-pin` in the table layout only, and set `--fkc-data-table-pin-offset` to the sum of the widths of the earlier pinned columns of the same side, measured from the header cells. The cells are sticky at that edge, above normal cells and below the header row, keep an opaque table background that still shows the row hover and selected colours, and have a thin separator on the inner edge. Card and list layouts ignore `pin`.
43. **Column menu:** `columnMenu` adds a Columns button to the toolbar that opens a popover listing every column in its current order. `hide` (default true) gives each row a checkbox named by the header (the column id when the header is not a string) and keeps at least one column visible, so the last visible checkbox is disabled. `reorder` (default true) gives each row Move left and Move right buttons named from `moveLeft`/`moveRight` with `{name}`, disabled at the first and last rows. Hidden columns are removed from the `columns` passed to the engine and the order is applied to the rest, in the table, list and card layouts. Moves and visibility changes are announced in the polite status region. With `persist` (local storage only) the order and hidden ids are saved and restored; the object form defaults each tool to true.
44. **Row editing:** `interaction="row-edit"` keeps the table layout (it is not a grid) and adds a trailing cell with a button named `editRow` + the row number. Using it turns every editable column of that row into a text input named by the column header, starting from `editValue` (raw value by default), and replaces the button with `saveRow` and `cancelRow`; the other rows' Edit buttons are disabled while one row is open. Save validates every editable column with `validate(value, row)`; a message keeps the editor open, is shown next to its input with `aria-invalid`, and reports nothing. A valid save calls `onRowEdit({ row, rowId, values })` with one string per editable column. A returned promise sets `aria-busy` on the row and disables Save, Cancel and the inputs until it settles; on resolve the editor closes, on rejection it stays open with an alert showing `Error.message` or `editFailed`, and Save can run again. Enter saves and Escape cancels; focus starts on the first input and returns to the row's Edit button on close. A polite status announces `rowSaved` after a save and `rowCanceled` on cancel. The card layout does not offer row editing.
45. **Cursor paging:** with `nextCursor` in the loader result, the first page is requested without `query.cursor`; Next requests page n+1 with the cursor returned for it; Previous reuses the stored cursor of that page; a change of sort, filters, search or page size forgets every cursor and returns to page 1. The pager reads `Page n` (no total); Next is disabled when `nextCursor` is `null`.
46. **Fill:** with `fill` the root has `data-fkc-fill`, takes the block size of its parent, the wrap scrolls vertically and the header cells stay sticky.
47. **Persistence in the address:** with `persist={{ key, storage: 'url' }}` the stored values are applied after mount (a loader waits for them), later changes replace the current history entry, parameters of other components and the hash are kept, and defaults are left out of the address.
48. Restoring a `persist` query on mount does not call `onQueryChange`; only user actions do. F2 and Enter start editing the cell in the visible column (columns hidden by priority in the medium layout do not shift the index).
49. **FilterBar visibility:** `filterBar` defaults to `true`, so the shared FilterBar is always visible above the table (in every layout) and a FilterBar change is merged into one query update that resets the page, feeds `onQueryChange` and keeps `persist`/URL state. `filterBar={false}` removes the bar and its search.
50. **Field model:** fields come from the columns; a `filterable: false` column is left out, `fields` can restrict the offered ids, and the values are read with `sortValue` or the raw row property. Select options come from `options`/`filterOptions` or from up to 20 distinct values.
51. **Column menu Filter:** every offered column has a named `Filter by <column>` entry in the Columns menu. Using it adds that field's chip (or reuses the existing one) and opens the matching FilterBar chip editor.
52. **No legacy controls:** the data table no longer renders its own search input, Filters toggle, filter panel or raw filter `<input>`/`<select>` controls; the FilterBar is the only filtering surface. Incomplete chips (a number/date/text filter without a value) stay visible but do not remove rows.
53. **Action completion (DT6):** a synchronous action completes like a resolved promise: a bulk action clears the selection and a loader table reloads, unless the action sets `reload: false`. Pending state applies only to promise-returning actions.
54. **Cell tooltip (DT6):** windowed cells shorten with an ellipsis; hosts that shorten a value keep its full text in a native `title` on the cell content (as the docs showcase does for owner and due date). The data model never loses the value.
55. **Visual tokens (DT6):** the header is sticky inside the scroll wrapper with a tokenised shadow (`--fkc-data-table-header-shadow`); pinned columns carry `--fkc-data-table-pin-shadow`. Table rows share one pitch per density (`--fkc-data-table-row-h`, overridden by the host for dense views), zebra rows use `--fkc-data-table-zebra` and stay quieter than the tokenised hover and selected states. Cell focus keeps the focus-colour ring, editors fit the cell (`box-sizing: border-box`) and the resize handle thickens to the focus colour on hover or focus. Toolbar, filter bar, state blocks and pagination use the same spacing tokens.

## 5. A11y

- Native table semantics (no `role="grid"`) in the default mode; sorting is a button inside the `<th>`, with `aria-sort` on the header. The sort button name is `sortBy` + the string header (or column id when the header is not a string).
- In `grid` mode the APG Grid pattern applies: `grid`/`rowgroup`/`row`/`columnheader`/`gridcell`, a single tab stop (roving `tabindex`), the keyboard map above and `aria-selected` only on grid rows. The table is named by the caption or `datatable.label`.
- Selection is never conveyed by colour alone: each row has a radio/checkbox with a name that includes its row number, and the header offers select all.
- Inline editors are named `editCell` + the column header; validation errors sit next to the input, are connected with `aria-describedby` and use `role="alert"`. Edit state changes are announced through a polite live region.
- Row editors are named by the column header; Save and Cancel are real buttons, the open row exposes `aria-busy` while a save runs, and a failed save is an alert. Focus starts on the first input and returns to the row's Edit button when the editor closes.
- The card list is a named list with one item per row; the card title and each label/value pair keep the column header, so the table's header context is never lost. Editable card fields expose a visible, named Edit button. The narrow sort control is labelled with the existing table texts and the FilterBar keeps its own named fields and live result count.
- Expansion toggles name the row and expose `aria-expanded`/`aria-controls`; the detail is a named region. Row-action triggers and bulk actions are buttons with explicit names; destructive actions go through the confirm AlertDialog, never deleting directly.
- Empty, no-results and error blocks are announced content with clear titles; the skeleton rows/cards are `aria-hidden` and the loading state keeps a polite status. The no-results action is a real button, not a colour-only hint.
- The scroll wrapper is focusable (`tabindex="0"`) and a named `region` outside grid mode, so keyboard users can scroll a wide table; in grid mode the cell roving focus replaces that tab stop.
- Header text is not conveyed by colour: the sort direction has an icon and `aria-sort`; row hover is decorative.
- The column resize handle is a focusable `separator` with a vertical orientation and a name that includes the column header; it is usable with the arrow keys and announces no state by colour alone.
- The Columns menu is a named popover; every row has a checkbox named by its header and explicitly named move buttons. The ends of the order and the last visible column are disabled, and every change is announced in the polite status region.
- Pagination is the existing component (nav landmark, live status, target sizes).

## 6. Required tests

Render + caption/headers/cells + row keys; sortable header toggles asc/desc/none and `aria-sort`; numeric/string/date sorting; nulls last; custom `compare`; controlled sort; page slicing/clamping; page size reset; empty message; `aria-rowcount`/`aria-colcount`; scroll region name; callbacks; server query + aborted previous signal; loading state; FilterBar search; FilterBar text/select chips and Clear all; restoring chips from query filters; saved presets as quick filters and their server query; the column-menu Filter entry opening the chip editor; single and multiple selection with controlled/uncontrolled ids; select all + indeterminate + clear; shift range; grid roles and one tabbable cell; arrow/Home/End/Ctrl/PageUp/PageDown/RTL movement; Space, Shift+Arrow, Ctrl+A and Enter in grid mode; start editing with F2/Enter/double click, commit with Enter/blur, cancel with Escape, validation errors, focus return and the edit announcements; narrow card rendering with priorities/selection, medium column hiding and the narrow sort/filter controls; expansion (toggle, detail, controlled ids), row actions, bulk actions and the confirm dialog; empty/no-results/error/loading states, retry, clear filters and skeleton loading; column menu visibility/order, disabled ends and last column, and its persistence; row editing with its per-row Edit button, labelled inputs, validation, save/cancel, promise pending and rejection states, focus return and announcements.

## 7. Out of scope

Row editing in the card list: `interaction="row-edit"` is table-only, so the narrow card layout offers no row Edit action and keeps its `cell-edit` buttons only for that interaction.

## Keyboard shortcuts

Configured with the `shortcuts` prop (action to keys, or `false`) or `config.shortcuts.overrides` on the provider. Arrows, Home, End, Enter, Space, Escape and Tab stay fixed for ARIA navigation and are not remappable.

| Id | Default key | Remappable |
| --- | --- | --- |
| `DataTable.selectAll` | `Mod+A` | yes |
| `DataTable.export` | `Mod+Shift+E` | yes (calls `onExport`) |
| `DataTable.focusSearch` | `Mod+Shift+F` | yes |
| `DataTable.toggleDensity` | `Mod+Shift+D` | yes |

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-10",
  "declaration": "No third-party source code consulted or copied; implemented from the APG table and grid patterns and the WHATWG table element",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/table/",
    "https://www.w3.org/WAI/ARIA/apg/patterns/grid/",
    "https://html.spec.whatwg.org/multipage/tables.html"
  ],
  "assistedBy": null
}
```
