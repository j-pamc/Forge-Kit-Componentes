'use client';

import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import {
  applyFilters,
  createCollection,
  type FilterField,
  type FilterOperator,
  type FilterState,
  type FilterValue
} from '@forgekc/behaviors';
import { Pagination } from './Pagination';
import { isComposing } from './ime';
import { useVirtualWindow } from './useVirtualWindow';
import { Icon } from './Icon';
import { FilterBar, type QuickFilter } from './FilterBar';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Radio } from './Radio';
import { EmptyState } from './EmptyState';
import { InputBase as Input } from './Input/base';
import type { MenuItem } from './Menu';
import { MenuButton } from './DropdownMenu';
import { Progress } from './Progress';
import { Popover } from './Popover';
import { Select } from './Select';
import { useConfirm } from './confirm';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { defaultFilterFor } from './shared/filter';
import { fillTemplate } from './shared/format';
import { columnValue, DATA_TABLE_TEXTS as DEFAULT_TEXTS, isThenable, labelOf, textFor } from './DataTable/shared';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';

export type DataTableAlign = 'start' | 'center' | 'end';
export type DataTableSortDirection = 'asc' | 'desc';
export type DataTableSelection = 'none' | 'single' | 'multiple';
export type DataTablePriority = 1 | 2 | 3 | 4 | 5;
export type DataTableView = 'auto' | 'table' | 'list' | 'cards';

/** Class suffixes rendered by the DataTable family (`root` is added by useParts). */
export type DataTablePart =
  | 'body'
  | 'bulk-action'
  | 'caption'
  | 'card'
  | 'card-detail'
  | 'card-edit'
  | 'card-field'
  | 'card-fields'
  | 'card-head'
  | 'card-label'
  | 'cards'
  | 'cards-empty'
  | 'cards-wrap'
  | 'card-title'
  | 'card-title-field'
  | 'card-value'
  | 'card-value-row'
  | 'cell'
  | 'clear-selection'
  | 'column-filter'
  | 'column-menu'
  | 'column-menu-row'
  | 'column-move'
  | 'column-name'
  | 'detail'
  | 'detail-cell'
  | 'detail-row'
  | 'edit'
  | 'edit-error'
  | 'edit-input'
  | 'empty'
  | 'expand'
  | 'expand-cell'
  | 'filter-bar'
  | 'filter-bar-end'
  | 'head'
  | 'header'
  | 'header-label'
  | 'loading-bar'
  | 'pagination'
  | 'resize'
  | 'row'
  | 'row-actions'
  | 'row-edit'
  | 'row-edit-actions'
  | 'row-edit-cancel'
  | 'row-edit-open'
  | 'row-edit-save'
  | 'select-cell'
  | 'selection'
  | 'skeleton'
  | 'skeleton-bar'
  | 'skeleton-row'
  | 'sort'
  | 'sort-control'
  | 'sort-item'
  | 'sort-menu'
  | 'sort-icon'
  | 'sort-add'
  | 'sort-level'
  | 'sort-row'
  | 'state'
  | 'state-message'
  | 'table'
  | 'toolbar'
  | 'wrap';

/** The `useParts` resolver; the public DataTable injects its own so each class is mapped once. */
export type DataTablePartResolver = (
  part: DataTablePart | 'root',
  extra?: { className?: string | false | null; style?: CSSProperties }
) => { className: string | undefined; style: CSSProperties | undefined };

export interface DataTableSort {
  columnId: string;
  direction: DataTableSortDirection;
}

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export type DataTableFilterType = 'text' | 'number' | 'date' | 'select' | 'boolean';

/** FilterBar options: one-click filters and the columns offered as filter fields. */
export interface DataTableFilterBarConfig {
  /** Named states rendered as one-click chips before the active filters. */
  quickFilters?: QuickFilter[];
  /** Column ids offered by the filter bar; default every filterable column. */
  fields?: string[];
  /** Saved filters rendered as one-click quick filters after `quickFilters`. */
  saved?: DataTableSavedFilter[];
}

/** `false` hides the filter bar; `true` or an object renders it above the table. */
export type DataTableFilterBar = boolean | DataTableFilterBarConfig;

/** A column-menu request: add this column's filter and open its chip editor. */
export interface DataTableFilterRequest {
  columnId: string;
  /** Changes on every request so asking for the same column twice still opens it. */
  request: number;
}

export interface DataTableSavedFilter {
  id: string;
  name: string;
  globalFilter?: string;
  filters?: Record<string, string>;
}

export interface DataTableEditChange<T> {
  row: T;
  rowId: string;
  columnId: string;
  value: string;
}

export interface DataTableRowEditChange<T> {
  row: T;
  rowId: string;
  values: Record<string, string>;
}

export interface DataTableActionConfirm {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export interface DataTableEngineRowAction<T> {
  id: string;
  label: string;
  onSelect: (row: T) => void;
  danger?: boolean;
  disabled?: boolean;
  confirm?: DataTableActionConfirm;
}

export interface DataTableEngineBulkAction {
  id: string;
  label: string;
  onSelect: (selectedRows: string[]) => void;
  danger?: boolean;
  disabled?: boolean;
  confirm?: DataTableActionConfirm;
}

/** Server query snapshot (T7.2/T7.3); the signal aborts the previous request. */
export interface DataTableQuery {
  page: number;
  pageSize: number;
  /** The primary sort: `sorts[0]`, or `null`. */
  sort: DataTableSort | null;
  /** Sort levels in priority order (multi-column sorting); `sort` is the first of them. */
  sorts: DataTableSort[];
  filters: Record<string, string>;
  globalFilter: string;
  /** Cursor paging: the `nextCursor` of the previous page (absent on the first page). */
  cursor?: string;
}

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  /** Ascending value used by the default comparator. */
  sortValue?: (row: T) => string | number | Date | null | undefined;
  /** Custom ascending comparator; the component applies the direction. */
  compare?: (a: T, b: T) => number;
  align?: DataTableAlign;
  width?: string;
  /** Lets the user change the width with the resize handle or the arrow keys. */
  resizable?: boolean;
  /** Keeps the column at the start or end edge while the table scrolls horizontally. */
  pin?: 'start' | 'end';
  /** Offers this column in the filter bar; default true. `false` keeps it out of the fields. */
  filterable?: boolean;
  /** Type of the filter field derived from this column; inferred from the values when omitted. */
  filterType?: DataTableFilterType;
  /** Options of a select filter; inferred from up to 20 distinct values when omitted. */
  options?: DataTableFilterOption[];
  filterPlaceholder?: string;
  /** Enables the inline editor for this column (requires editing="cell"). */
  editable?: boolean;
  /** Text the editor starts with; defaults to sortValue/raw value. */
  editValue?: (row: T) => string;
  /** Returns an error message to keep the editor open, or null to commit. */
  validate?: (value: string, row: T) => string | null;
  /** 1 is always visible; 4-5 are table-only on wide containers; default 3. */
  priority?: DataTablePriority;
}

export interface DataTableTexts {
  empty?: string;
  loading?: string;
  sortBy?: string;
  label?: string;
  search?: string;
  filters?: string;
  clearFilters?: string;
  filterBy?: string;
  all?: string;
  saveFilter?: string;
  filterName?: string;
  selectRow?: string;
  selectAllRows?: string;
  selected?: string;
  clearSelection?: string;
  editCell?: string;
  editing?: string;
  editSaved?: string;
  editCanceled?: string;
  editRow?: string;
  saveRow?: string;
  cancelRow?: string;
  rowSaved?: string;
  rowCanceled?: string;
  editFailed?: string;
  sortNone?: string;
  sortAscending?: string;
  sortDescending?: string;
  ascending?: string;
  descending?: string;
  addSortLevel?: string;
  moveSortUp?: string;
  moveSortDown?: string;
  removeSort?: string;
  sortLevel?: string;
  sortedBy?: string;
  sortThen?: string;
  sortCleared?: string;
  expandRow?: string;
  collapseRow?: string;
  rowActions?: string;
  bulkActions?: string;
  rowDetail?: string;
  noResults?: string;
  error?: string;
  retry?: string;
  requestFailed?: string;
  resizeColumn?: string;
  columns?: string;
  moveLeft?: string;
  moveRight?: string;
  columnMoved?: string;
  columnHidden?: string;
  columnShown?: string;
}

type DataTableEnginePartsProps = PartsProps<DataTablePart>;

export type DataTableEngineProps<T> = Omit<
  HTMLAttributes<HTMLDivElement>,
  'className' | 'style' | 'children' | 'part'
> & DataTableEnginePartsProps & {
  /** Column definitions, in display order. */
  columns: DataTableColumn<T>[];
  /** Rows to show on the current page (all rows in client mode). */
  rows: readonly T[];
  /** Returns the stable id used for selection, expansion and keys. */
  getRowId: (row: T) => string;
  /** Accessible table caption and region name. */
  caption?: ReactNode;
  /** Controlled sort state (the primary sort). */
  sort?: DataTableSort | null;
  /** Initial sort when uncontrolled; default `null`. */
  defaultSort?: DataTableSort | null;
  /** Called with the requested primary sort, or `null` to clear it. */
  onSortChange?: (sort: DataTableSort | null) => void;
  /** Controlled sort levels, in priority order. */
  sorts?: DataTableSort[];
  /** Initial sort levels when uncontrolled. */
  defaultSorts?: DataTableSort[];
  /** Called with the requested sort levels. */
  onSortsChange?: (sorts: DataTableSort[]) => void;
  /** Shift+click (and Shift+Enter on a header) adds or flips sort levels; default false. */
  multiSort?: boolean;
  /** Called with a new column width in pixels, or `null` to restore the column width. */
  onColumnResize?: (columnId: string, width: number | null) => void;
  /** Controlled current page (1-based). */
  page?: number;
  /** Initial page when uncontrolled; default 1. */
  defaultPage?: number;
  /** Controlled page size. */
  pageSize?: number;
  /** Initial page size when uncontrolled; default 10. */
  defaultPageSize?: number;
  /** Called with the requested page. */
  onPageChange?: (page: number) => void;
  /** Called with the requested page size. */
  onPageSizeChange?: (size: number) => void;
  /** Page sizes offered by the pagination control. */
  pageSizeOptions?: number[];
  /** Window the rows of a long page (only visible rows in the DOM). `true` or a number = minimum row count; default 100; `false` disables. Not used with grid/editing, row detail or the card layout. */
  virtual?: boolean | number;
  /** Server mode: rows are already sorted/paginated; total is the full count. */
  server?: boolean;
  /** Full row count in server mode, used for pagination. */
  total?: number;
  /** Marks the region busy and swaps the body for the loading state. */
  loading?: boolean;
  /** Server mode query; the provided signal is aborted when a newer query starts. */
  onQueryChange?: (query: DataTableQuery, signal: AbortSignal) => void;
  /** Controlled global search value. */
  globalFilter?: string;
  /** Initial global search value when uncontrolled. */
  defaultGlobalFilter?: string;
  /** Called with the requested global search value. */
  onGlobalFilterChange?: (value: string) => void;
  /** Controlled per-column filter values. */
  filters?: Record<string, string>;
  /** Initial per-column filter values when uncontrolled. */
  defaultFilters?: Record<string, string>;
  /** Called with the requested per-column filter values. */
  onFiltersChange?: (filters: Record<string, string>) => void;
  /** Saved filters rendered as one-click quick filters in the filter bar. */
  savedFilters?: DataTableSavedFilter[];
  /** Renders the always-visible FilterBar above the table; default true. */
  filterBar?: DataTableFilterBar;
  /** Extra actions rendered after the FilterBar, on the same row when there is room. */
  filterBarEnd?: ReactNode;
  /** Opens a FilterBar chip from the column menu (the host owns the counter). */
  filterRequest?: DataTableFilterRequest | null;
  /** Leading selection column: radios for single, checkboxes for multiple. */
  selection?: DataTableSelection;
  /** Controlled selected row ids. */
  selectedRows?: readonly string[];
  /** Initial selected row ids when uncontrolled. */
  defaultSelectedRows?: readonly string[];
  /** Called with the requested selected row ids. */
  onSelectionChange?: (selectedRows: string[]) => void;
  /** APG Grid semantics and keyboard navigation. */
  grid?: boolean;
  /** Enter on a grid cell. */
  onOpen?: (row: T) => void;
  /** Inline editing; `cell` enables grid mode, `row` edits one row at a time in the table layout. */
  editing?: 'none' | 'cell' | 'row';
  /** Called when an inline edit is committed. */
  onCellEdit?: (change: DataTableEditChange<T>) => void;
  /** Called when a row edit is saved with the values of every editable column. */
  onRowEdit?: (change: DataTableRowEditChange<T>) => void | Promise<unknown>;
  /** Renders an expandable detail region under each row. */
  renderRowDetail?: (row: T) => ReactNode;
  /** Controlled expanded row ids. */
  expandedRows?: readonly string[];
  /** Initial expanded row ids when uncontrolled. */
  defaultExpandedRows?: readonly string[];
  /** Called with the requested expanded row ids. */
  onExpandedChange?: (expandedRows: string[]) => void;
  /** Per-row actions shown in an overflow menu. */
  rowActions?: DataTableEngineRowAction<T>[];
  /** Actions that operate on the current selection. */
  bulkActions?: DataTableEngineBulkAction[];
  /** Error content; replaces the rows with an error state. */
  error?: ReactNode;
  /** Retry handler rendered in the error state. */
  onRetry?: () => void;
  /** Loading presentation: a message row (`row`) or skeleton rows (`skeleton`); default `row`. */
  loadingMode?: 'row' | 'skeleton';
  /** Number of skeleton rows in `skeleton` mode, from 1 to 20; default `min(pageSize, 5)`. */
  skeletonRows?: number;
  /** Message shown when filters match no rows. */
  noResultsMessage?: ReactNode;
  /** Message shown when there are no rows and no active filter. */
  emptyMessage?: ReactNode;
  /** Overrides for the built-in UI strings. */
  texts?: DataTableTexts;
  /** Text color: a token name, `var(--token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name, `var(--token)` or any CSS color. */
  background?: string;
  /** Injected by the public DataTable: the single resolver for all `fkc-data-table` parts. */
  part?: DataTablePartResolver;
  /** Content rendered at the end of the toolbar. */
  toolbarEnd?: ReactNode;
  /** Message announced in the polite status region (for example a column-menu change). */
  announcement?: string;
  /** Layout to render: responsive `auto` (default), forced `table`, compact `list` or `cards`. */
  view?: DataTableView;
  /** Fills the height of the container: the rows scroll inside and the header stays visible. */
  fill?: boolean;
  /** Cursor paging: the total is unknown; Next is enabled while this is true, and `aria-rowcount` is -1. */
  hasNext?: boolean;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  /** Called by the `DataTable.export` action (the host owns the output format). */
  onExport?: () => void;
};

/** Width the resize starts from: the measured header, then the column width, then 160px. */
function resizeWidthOf<T>(column: DataTableColumn<T>, header: HTMLElement | null): number {
  const measured = header?.getBoundingClientRect().width ?? 0;
  if (measured > 0) return measured;
  const value = column.width?.trim();
  const match = value ? /^(-?\d*\.?\d+)(rem|px)$/.exec(value) : null;
  if (match) {
    const amount = Number.parseFloat(match[1]!);
    if (match[2] === 'px') return amount;
    const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    return amount * (rootFontSize || 16);
  }
  return 160;
}

const RESIZE_MIN_WIDTH = 32;
const RESIZE_STEP = 16;

type ResizeKeyEvent = KeyboardEvent<HTMLElement>;
type ResizePointerEvent = ReactPointerEvent<HTMLElement>;

/** Built once: `localeCompare` with options creates a collator for every comparison. */
let collator: Intl.Collator | undefined;

function defaultCompare(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  collator ??= new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  return collator.compare(String(a), String(b));
}

// Filter bar fields ---------------------------------------------------------------------------

const MAX_SELECT_OPTIONS = 20;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const FILTER_OPERATORS: readonly FilterOperator[] = [
  'is',
  'is-not',
  'contains',
  'starts-with',
  'gt',
  'gte',
  'lt',
  'lte',
  'between',
  'in',
  'empty',
  'not-empty'
];

const DEFAULT_OPERATOR: Record<DataTableFilterType, FilterOperator> = {
  text: 'contains',
  number: 'is',
  date: 'is',
  select: 'is',
  boolean: 'is'
};

const isOperator = (value: string): value is FilterOperator =>
  (FILTER_OPERATORS as readonly string[]).includes(value);

function distinctValues<T>(column: DataTableColumn<T>, rows: readonly T[]): unknown[] {
  const seen = new Map<string, unknown>();
  for (const row of rows) {
    const value = columnValue(column, row);
    if (value === null || value === undefined || value === '') continue;
    const key = String(value);
    if (!seen.has(key)) seen.set(key, value);
  }
  return [...seen.values()];
}

function inferFilterType<T>(
  column: DataTableColumn<T>,
  rows: readonly T[]
): DataTableFilterType {
  if (column.filterType) return column.filterType;
  if (column.options) return 'select';
  const values = distinctValues(column, rows);
  if (values.length === 0) return 'text';
  if (values.every((value) => typeof value === 'boolean')) return 'boolean';
  if (values.every((value) => typeof value === 'number' && Number.isFinite(value))) return 'number';
  if (
    values.every(
      (value) => value instanceof Date || (typeof value === 'string' && ISO_DAY.test(value))
    )
  )
    return 'date';
  if (values.length <= MAX_SELECT_OPTIONS) return 'select';
  return 'text';
}

function filterOptionsOf<T>(
  column: DataTableColumn<T>,
  rows: readonly T[],
  type: DataTableFilterType
): DataTableFilterOption[] | undefined {
  if (column.options) return column.options;
  if (type !== 'select') return undefined;
  return distinctValues(column, rows).map((value) => ({
    value: String(value),
    label: String(value)
  }));
}

/** Every `filterable` column becomes one FilterBar field, with a stable getter. */
function buildFilterFields<T>(columns: DataTableColumn<T>[], rows: readonly T[]): FilterField[] {
  return columns
    .filter((column) => column.filterable !== false)
    .map((column) => {
      const type = inferFilterType(column, rows);
      return {
        id: column.id,
        label: labelOf(column),
        type,
        options: filterOptionsOf(column, rows, type),
        get: (row: unknown) => columnValue(column, row as T)
      };
    });
}

function castFilterValue(field: FilterField, value: unknown): unknown {
  if (field.type === 'number') {
    const number = Number(value);
    return Number.isFinite(number) ? number : value;
  }
  if (field.type === 'boolean') return value === true || value === 'true';
  return value;
}

const decodePart = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** A query record (`column -> value`) to the FilterBar state used to render the chips. */
function decodeFilterRecord(
  fields: readonly FilterField[],
  record: Record<string, string>
): FilterValue[] {
  const filters: FilterValue[] = [];
  for (const [fieldId, raw] of Object.entries(record)) {
    const field = fields.find((candidate) => candidate.id === fieldId);
    // Empty legacy values mean "no filter" (the FilterBar has an explicit `empty:` token).
    if (!field || raw === undefined || raw === null || raw === '') continue;
    const match = /^([a-z-]+):(.*)$/.exec(raw);
    if (match && isOperator(match[1]!)) {
      const operator = match[1]!;
      const body = match[2]!;
      if (operator === 'empty' || operator === 'not-empty') {
        filters.push({ field: fieldId, operator, value: undefined });
      } else if (operator === 'between' || operator === 'in') {
        const values =
          body === ''
            ? []
            : body.split('|').map((part) => castFilterValue(field, decodePart(part)));
        filters.push({
          field: fieldId,
          operator,
          value: operator === 'between' ? [values[0], values[1]] : values
        });
      } else {
        filters.push({
          field: fieldId,
          operator,
          value: castFilterValue(field, decodePart(body))
        });
      }
      continue;
    }
    filters.push({
      field: fieldId,
      operator: DEFAULT_OPERATOR[field.type],
      value: castFilterValue(field, raw)
    });
  }
  return filters;
}

/** The FilterBar state to the existing query model (`filters: Record<string, string>`). */
function encodeFilterRecord(
  fields: readonly FilterField[],
  filters: readonly FilterValue[]
): Record<string, string> {
  const record: Record<string, string> = {};
  for (const filter of filters) {
    const field = fields.find((candidate) => candidate.id === filter.field);
    if (!field) continue;
    const operator = filter.operator;
    if (operator === 'empty' || operator === 'not-empty') {
      record[filter.field] = `${operator}:`;
      continue;
    }
    if (operator === 'between' || operator === 'in') {
      const list = Array.isArray(filter.value) ? filter.value : [];
      record[filter.field] =
        `${operator}:` +
        list
          .map((value) => (value === undefined || value === null ? '' : encodeURIComponent(String(value))))
          .join('|');
      continue;
    }
    const value = filter.value;
    if (value === undefined || value === null || value === '') {
      record[filter.field] = `${operator}:`;
      continue;
    }
    const text = String(value);
    record[filter.field] =
      operator === DEFAULT_OPERATOR[field.type] ? text : `${operator}:${encodeURIComponent(text)}`;
  }
  return record;
}

/** Incomplete chip values stay visible but never remove rows before the user types a value. */
function isFilterComplete(filter: FilterValue): boolean {
  if (filter.operator === 'empty' || filter.operator === 'not-empty') return true;
  if (filter.operator === 'in') return Array.isArray(filter.value) && filter.value.length > 0;
  if (filter.operator === 'between') {
    return (
      Array.isArray(filter.value) &&
      filter.value.length >= 2 &&
      filter.value.every(
        (value) => value !== undefined && value !== null && String(value).trim() !== ''
      )
    );
  }
  return (
    filter.value !== undefined &&
    filter.value !== null &&
    String(filter.value).trim() !== ''
  );
}

function completeFilterState(state: FilterState): FilterState {
  return {
    search: state.search ?? '',
    filters: state.filters.filter(isFilterComplete)
  };
}

export function DataTableEngine<T>(inputProps: DataTableEngineProps<T>) {
  const props = useDefaults('DataTableEngine', inputProps);
  const ownPart = useParts<DataTablePart>('data-table', props);
  const {
    columns,
    rows,
    getRowId,
    caption,
    sort,
    defaultSort = null,
    onSortChange,
    sorts,
    defaultSorts,
    onSortsChange,
    multiSort = false,
    onColumnResize,
    page,
    defaultPage = 1,
    pageSize,
    virtual,
    defaultPageSize = 10,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions,
    server = false,
    total,
    loading = false,
    onQueryChange,
    globalFilter,
    defaultGlobalFilter = '',
    onGlobalFilterChange,
    filters,
    defaultFilters = {},
    onFiltersChange,
    savedFilters,
    filterBar = true,
    filterBarEnd,
    filterRequest,
    selection = 'none',
    selectedRows,
    defaultSelectedRows = [],
    onSelectionChange,
    grid = false,
    onOpen,
    editing = 'none',
    onCellEdit,
    onRowEdit,
    renderRowDetail,
    expandedRows,
    defaultExpandedRows = [],
    onExpandedChange,
    rowActions,
    bulkActions,
    error,
    onRetry,
    loadingMode = 'row',
    skeletonRows,
    noResultsMessage,
    emptyMessage,
    texts,
    color,
    background,
    part: injectedPart,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    toolbarEnd,
    announcement,
    view = 'auto',
    fill = false,
    hasNext,
    shortcuts,
    onExport,
    ...rest
  } = props;
  const part = injectedPart ?? ownPart;
  const { texts: ctxTexts } = useForgeKC();
  const tr = textFor(texts, ctxTexts, DEFAULT_TEXTS);
  // The registry owns the key list: adding a message never grows the bundle again.
  const t = Object.fromEntries(
    Object.keys(DEFAULT_TEXTS).map((key) => [key, tr(key as keyof DataTableTexts)])
  ) as Required<DataTableTexts>;

  const [innerSorts, setInnerSorts] = useState<DataTableSort[]>(() =>
    defaultSorts ?? (defaultSort ? [defaultSort] : [])
  );
  const sortList = useMemo<DataTableSort[]>(
    () => sorts ?? (sort !== undefined ? (sort ? [sort] : []) : innerSorts),
    [sorts, sort, innerSorts]
  );
  const sortLevels = useMemo(() => (multiSort ? sortList : sortList.slice(0, 1)), [multiSort, sortList]);
  const sortState = sortLevels[0] ?? null;

  const isPageControlled = page !== undefined;
  const [innerPage, setInnerPage] = useState(defaultPage);
  const requestedPage = isPageControlled ? page : innerPage;

  const isSizeControlled = pageSize !== undefined;
  const [innerPageSize, setInnerPageSize] = useState(defaultPageSize);
  const size = isSizeControlled ? pageSize : innerPageSize;

  const isFiltersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<Record<string, string>>(defaultFilters);
  const filterState = isFiltersControlled ? filters : innerFilters;
  const isGlobalControlled = globalFilter !== undefined;
  const [innerGlobal, setInnerGlobal] = useState(defaultGlobalFilter);
  const global = isGlobalControlled ? globalFilter : innerGlobal;
  const panelId = useId();
  const filterBarConfig = typeof filterBar === 'object' ? filterBar : undefined;
  const filterBarFieldIds = filterBarConfig?.fields;
  const configuredQuickFilters = filterBarConfig?.quickFilters;
  const filterBarEnabled = filterBar !== false;
  const filterBarRef = useRef<HTMLDivElement>(null);
  const handledFilterRequest = useRef(0);
  const [pendingChipEdit, setPendingChipEdit] = useState<string | null>(null);

  // FilterBar fields come from the columns, so the same state drives the query, URL,
  // persistence, server mode and the local applyFilters pass.
  const allFilterFields = useMemo(() => buildFilterFields(columns, rows), [columns, rows]);
  const filterFields = useMemo(
    () =>
      filterBarFieldIds
        ? allFilterFields.filter((field) => filterBarFieldIds.includes(field.id))
        : allFilterFields,
    [allFilterFields, filterBarFieldIds]
  );
  const chipFilters = useMemo(
    () => decodeFilterRecord(filterFields, filterState),
    [filterFields, filterState]
  );
  const filterBarState = useMemo<FilterState>(
    () => ({ search: global, filters: chipFilters }),
    [global, chipFilters]
  );
  const appliedFilterState = useMemo(
    () => completeFilterState(filterBarState),
    [filterBarState]
  );
  const quickFilters = useMemo<QuickFilter[]>(() => {
    const saved = (filterBarConfig?.saved ?? savedFilters ?? []).map((savedFilter) => ({
      label: savedFilter.name,
      state: {
        search: savedFilter.globalFilter ?? '',
        filters: decodeFilterRecord(filterFields, savedFilter.filters ?? {})
      }
    }));
    return [...(configuredQuickFilters ?? []), ...saved];
  }, [configuredQuickFilters, filterBarConfig?.saved, savedFilters, filterFields]);

  const isSelectionControlled = selectedRows !== undefined;
  const [innerSelectedRows, setInnerSelectedRows] = useState<string[]>([...defaultSelectedRows]);
  const selectedIds = isSelectionControlled ? selectedRows : innerSelectedRows;
  const isExpandedControlled = expandedRows !== undefined;
  const [innerExpandedRows, setInnerExpandedRows] = useState<string[]>([...defaultExpandedRows]);
  const expandedIds = isExpandedControlled ? expandedRows : innerExpandedRows;
  // Membership checks run for every rendered row; a Set keeps them O(1) instead of O(n).
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const expandedIdSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const confirmAction = useConfirm();
  const anchorRef = useRef<string | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('DataTable', rootRef, color, background);
  const resizeRef = useRef<{
    columnId: string;
    startX: number;
    startWidth: number;
  } | null>(null);
  const [layout, setLayout] = useState<'wide' | 'medium' | 'narrow'>('wide');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [pinOffsets, setPinOffsets] = useState<Record<string, number>>({});
  // Compared before setting: the effect below runs whenever the caller passes new column objects,
  // and a set that returns the same state can still re-render, which would loop.
  const pinOffsetsRef = useRef(pinOffsets);
  pinOffsetsRef.current = pinOffsets;
  const [activeCell, setActiveCell] = useState<{ rowId: string; columnId: string } | null>(null);
  const isRowEditing = editing === 'row';
  const isGrid = grid || editing === 'cell';
  const [editState, setEditState] = useState<{
    rowId: string;
    columnId: string;
    value: string;
    error: string | null;
  } | null>(null);
  const [rowEdit, setRowEdit] = useState<{
    rowId: string;
    values: Record<string, string>;
    errors: Record<string, string>;
    busy: boolean;
    failure: string | null;
  } | null>(null);
  const rowEditButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  const pendingRowEditFocus = useRef<string | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);
  const skipBlurCommitRef = useRef(false);

  // A toolbar-side change (column menu) and an edit never announce at the same time.
  useEffect(() => {
    if (announcement) setEditStatus('');
  }, [announcement]);

  const controllerRef = useRef<AbortController | null>(null);
  const emitQuery = (
    nextSorts: DataTableSort[],
    nextPage: number,
    nextSize: number,
    nextFilters: Record<string, string> = filterState,
    nextGlobal: string = global
  ) => {
    if (!server || !onQueryChange) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    onQueryChange(
      {
        page: nextPage,
        pageSize: nextSize,
        sort: nextSorts[0] ?? null,
        sorts: nextSorts,
        filters: nextFilters,
        globalFilter: nextGlobal
      },
      controller.signal
    );
  };

  useEffect(() => () => controllerRef.current?.abort(), []);

  // Layout effect: measure before the first paint so a narrow container never flashes the wide table.
  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const rootFontSize =
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const apply = (width: number) =>
      setLayout(width < 40 * rootFontSize ? 'narrow' : width < 64 * rootFontSize ? 'medium' : 'wide');
    const initial = element.getBoundingClientRect().width;
    if (initial > 0) apply(initial); // 0 = not laid out (jsdom, display:none): keep the default
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      apply(entries[0]?.contentRect.width ?? element.getBoundingClientRect().width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const filtered = useMemo(() => {
    if (server) return rows;
    return applyFilters(rows as T[], filterFields, appliedFilterState);
  }, [rows, filterFields, appliedFilterState, server]);

  const sorted = useMemo(() => {
    if (server) return filtered;
    const levels = sortLevels.flatMap((level) => {
      const column = columns.find((candidate) => candidate.id === level.columnId);
      return column ? [{ column, factor: level.direction === 'asc' ? 1 : -1 }] : [];
    });
    if (levels.length === 0) return filtered;
    return filtered
      .map((row, index) => ({ row, index }))
      .sort((left, right) => {
        for (const { column, factor } of levels) {
          const a = columnValue(column, left.row);
          const b = columnValue(column, right.row);
          const result = column.compare
            ? column.compare(left.row, right.row)
            : defaultCompare(a, b);
          if (result === 0) continue;
          // Nulls always go last, even in descending order.
          if (!column.compare && (a == null || b == null)) return result;
          return result * factor;
        }
        return left.index - right.index;
      })
      .map((entry) => entry.row);
  }, [columns, filtered, sortLevels, server]);

  const totalRows = server ? (total ?? rows.length) : filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / size));
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);
  const start = server ? 0 : (currentPage - 1) * size;
  const visible = server ? rows : sorted.slice(start, start + size);
  const hasPagination = totalRows > size;

  const wrapRef = useRef<HTMLDivElement>(null);
  const effectiveView: Exclude<DataTableView, 'auto'> =
    view === 'auto' ? (layout === 'narrow' ? 'cards' : 'table') : view;
  const isTableView = effectiveView === 'table';
  const isCompactView = effectiveView !== 'table';
  const virtualThreshold = typeof virtual === 'number' ? virtual : virtual === false ? Infinity : virtual === true ? 0 : 100;
  const isVirtual = visible.length > virtualThreshold && !isGrid && !renderRowDetail;
  const windowing = useVirtualWindow({
    count: visible.length,
    enabled: isVirtual,
    listRef: wrapRef,
    estimate: 44,
    rowSelector: isCompactView ? 'li.fkc-data-table__card' : 'tbody tr[data-fkc-row]'
  });
  const windowOffset = isVirtual ? windowing.start : 0;
  const hasActiveQuery =
    (appliedFilterState.search ?? '').trim().length > 0 ||
    appliedFilterState.filters.length > 0;
  const hasError = error !== undefined && error !== null;
  const dataState: 'error' | 'loading' | 'empty' | 'noResults' | 'rows' = hasError
    ? 'error'
    : loading && visible.length === 0
      ? 'loading'
      : visible.length > 0
        ? 'rows'
        : hasActiveQuery
          ? 'noResults'
          : 'empty';
  const skeletonCount =
    skeletonRows === undefined || !Number.isFinite(skeletonRows)
      ? Math.min(Math.max(size, 1), 5)
      : Math.min(Math.max(Math.round(skeletonRows), 1), 20);

  const visibleIds = visible.map((row) => getRowId(row));
  const cardColumns = columns.filter((column) => (column.priority ?? 3) <= 3);
  const tableColumns = isTableView
    ? view === 'auto' && layout === 'medium'
      ? cardColumns
      : columns
    : cardColumns;
  const displayedColumns = isTableView ? tableColumns : cardColumns;
  const gridColumns =
    selection === 'none' ? displayedColumns : [{ id: '__select' }, ...displayedColumns];
  const hasExpansion = Boolean(renderRowDetail);
  const hasRowActions = Boolean(rowActions && rowActions.length > 0);
  const rowEditColumns = isRowEditing ? tableColumns.filter((column) => column.editable) : [];
  const totalColumnCount =
    tableColumns.length +
    (hasExpansion ? 1 : 0) +
    (selection !== 'none' ? 1 : 0) +
    (hasRowActions ? 1 : 0) +
    (isRowEditing ? 1 : 0);
  const expandedVisibleCount = visible.filter((row) => expandedIdSet.has(getRowId(row))).length;
  const titleSource = effectiveView === 'list' ? columns : cardColumns;
  const titleColumns = titleSource.filter((column) => column.priority === 1);
  const primaryColumns = titleColumns.length > 0 ? titleColumns : titleSource.slice(0, 1);
  const fieldColumns = titleSource.filter((column) => !primaryColumns.includes(column));
  const sortableColumns = columns.filter((column) => column.sortable);
  const gridColumnIds = gridColumns.map((column) => column.id);
  const visibleKey = visibleIds.join('\u0000');
  const gridColumnKey = gridColumnIds.join('\u0000');
  const allVisibleSelected =
    visible.length > 0 && visibleIds.every((id) => selectedIdSet.has(id));
  const someVisibleSelected = visibleIds.some((id) => selectedIdSet.has(id));
  const selectedLabel = fillTemplate(t.selected, { count: String(selectedIds.length) });

  // Pinned columns: the offset is the width of the earlier pinned columns of the same side.
  useLayoutEffect(() => {
    if (!isTableView) {
      if (Object.keys(pinOffsetsRef.current).length > 0) setPinOffsets({});
      return;
    }
    const headerCells = tableRef.current?.querySelectorAll<HTMLElement>('thead th');
    if (!headerCells) return;
    const leading = (hasExpansion ? 1 : 0) + (selection !== 'none' ? 1 : 0);
    let startOffset = 0;
    let endOffset = 0;
    const next: Record<string, number> = {};
    tableColumns.forEach((column, index) => {
      if (!column.pin) return;
      const width = headerCells[leading + index]?.getBoundingClientRect().width ?? 0;
      if (column.pin === 'start') {
        next[column.id] = startOffset;
        startOffset += width;
      } else {
        next[column.id] = endOffset;
        endOffset += width;
      }
    });
    if (JSON.stringify(pinOffsetsRef.current) !== JSON.stringify(next)) setPinOffsets(next);
  }, [isTableView, tableColumns, columns, hasExpansion, selection]);

  const pinStyle = (column: DataTableColumn<T>) =>
    column.pin && isTableView
      ? ({
          '--fkc-data-table-pin-offset': `${pinOffsets[column.id] ?? 0}px`
        } as CSSProperties)
      : undefined;

  const isRtl = (element: HTMLElement) =>
    (element.closest('[dir]') as HTMLElement | null)?.dir === 'rtl' ||
    document.documentElement.dir === 'rtl';

  const onResizeKeyDown = (
    column: DataTableColumn<T>,
    event: ResizeKeyEvent
  ) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onColumnResize?.(column.id, null);
      return;
    }
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const header = event.currentTarget.closest('th');
    const base = resizeWidthOf(column, header);
    const step = (event.key === 'ArrowRight' ? RESIZE_STEP : -RESIZE_STEP) *
      (isRtl(event.currentTarget) ? -1 : 1);
    onColumnResize?.(column.id, Math.max(RESIZE_MIN_WIDTH, base + step));
  };

  const onResizePointerDown = (
    column: DataTableColumn<T>,
    event: ResizePointerEvent
  ) => {
    resizeRef.current = {
      columnId: column.id,
      startX: event.clientX,
      startWidth: resizeWidthOf(column, event.currentTarget.closest('th'))
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onResizePointerMove = (
    column: DataTableColumn<T>,
    event: ResizePointerEvent
  ) => {
    const start = resizeRef.current;
    if (!start || start.columnId !== column.id) return;
    const delta = (event.clientX - start.startX) * (isRtl(event.currentTarget) ? -1 : 1);
    onColumnResize?.(column.id, Math.max(RESIZE_MIN_WIDTH, start.startWidth + delta));
  };

  const onResizePointerUp = (event: ResizePointerEvent) => {
    if (!resizeRef.current) return;
    resizeRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  useEffect(() => {
    if (!isGrid || visible.length === 0) return;
    if (
      activeCell &&
      visibleIds.includes(activeCell.rowId) &&
      gridColumnIds.includes(activeCell.columnId)
    ) {
      return;
    }
    const firstDataColumnId = columns[0]?.id;
    setActiveCell({
      rowId: getRowId(visible[0]!),
      columnId:
        firstDataColumnId && gridColumnIds.includes(firstDataColumnId)
          ? firstDataColumnId
          : gridColumnIds[0]!
    });
    // The join keys keep the effect stable while rows and columns are new arrays.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- visibleKey and gridColumnKey stand for arrays that are new on every render
  }, [isGrid, activeCell, visibleKey, gridColumnKey]);

  const applySelection = (next: string[]) => {
    if (!isSelectionControlled) setInnerSelectedRows(next);
    onSelectionChange?.(next);
  };

  const selectRow = (rowId: string, options: { shift?: boolean } = {}) => {
    if (selection === 'none' || !visibleIds.includes(rowId)) return;
    if (
      selection === 'multiple' &&
      options.shift &&
      anchorRef.current &&
      visibleIds.includes(anchorRef.current)
    ) {
      const model = createCollection({ mode: 'multiple' });
      model.setItems(visibleIds.map((id) => ({ id })));
      model.setRange(anchorRef.current, rowId);
      applySelection([...new Set([...selectedIds, ...model.selected()])]);
      return;
    }
    const anchor = anchorRef.current;
    const ordered =
      anchor && selectedIdSet.has(anchor)
        ? [anchor, ...selectedIds.filter((id) => id !== anchor)]
        : [...selectedIds];
    const model = createCollection({
      mode: selection === 'single' ? 'single' : 'multiple',
      selected: ordered
    });
    model.setItems(visibleIds.map((id) => ({ id })));
    model.select(rowId, { toggle: selection === 'multiple' });
    applySelection(model.selected());
    anchorRef.current = rowId;
  };

  const toggleAll = () => {
    if (selection !== 'multiple') return;
    applySelection(
      allVisibleSelected
        ? selectedIds.filter((id) => !visibleIds.includes(id))
        : [...new Set([...selectedIds, ...visibleIds])]
    );
    anchorRef.current = null;
  };

  const clearSelection = () => {
    applySelection([]);
    anchorRef.current = null;
  };

  const focusSearch = () => {
    const input = filterBarRef.current?.querySelector<HTMLInputElement>('input[type="search"]');
    input?.focus();
    input?.select();
  };

  const { active: shortcutsActive, scopeProps: shortcutScope } = useComponentShortcuts(
    'DataTable',
    {
      selectAll: { keys: 'Mod+A', handler: toggleAll },
      export: { keys: 'Mod+Shift+E', handler: () => onExport?.() },
      focusSearch: { keys: 'Mod+Shift+F', handler: focusSearch },
      toggleDensity: {
        keys: 'Mod+Shift+D',
        handler: () => setDensity((value) => (value === 'compact' ? 'comfortable' : 'compact'))
      }
    },
    shortcuts
  );

  const onRowCheckboxChange =
    (rowId: string) => (event: ChangeEvent<HTMLInputElement>) =>
      selectRow(rowId, { shift: (event.nativeEvent as MouseEvent).shiftKey ?? false });

  // The library Checkbox reports the boolean, not the event: remember Shift on the capture phase
  // so a Shift+click still extends the selection.
  const shiftSelectionRef = useRef(false);
  const selectFromCheckbox = (rowId: string) => {
    const shift = shiftSelectionRef.current;
    shiftSelectionRef.current = false;
    selectRow(rowId, { shift });
  };
  // Grid cells own the tab stop; the checkbox is toggled with Space on the cell.
  const keepCheckboxOutOfTabOrder = (node: HTMLInputElement | null) => {
    if (node) node.tabIndex = -1;
  };

  const toggleExpanded = (rowId: string) => {
    const next = expandedIdSet.has(rowId)
      ? expandedIds.filter((id) => id !== rowId)
      : [...expandedIds, rowId];
    if (!isExpandedControlled) setInnerExpandedRows(next);
    onExpandedChange?.(next);
  };

  const runConfirmed = async (
    options: DataTableActionConfirm | undefined,
    run: () => void
  ) => {
    if (!options) {
      run();
      return;
    }
    if (await confirmAction({
      title: options.title,
      message: options.message ?? '',
      confirmLabel: options.confirmLabel,
      cancelLabel: options.cancelLabel
    })) {
      run();
    }
  };

  const rowActionItems = (row: T): MenuItem[] =>
    (rowActions ?? []).map((action) => ({
      id: action.id,
      label: action.label,
      variant: action.danger ? 'danger' : undefined,
      disabled: action.disabled,
      onSelect: () => {
        void runConfirmed(action.confirm, () => action.onSelect(row));
      }
    }));

  const runBulkAction = (action: DataTableEngineBulkAction) => {
    void runConfirmed(action.confirm, () => action.onSelect([...selectedIds]));
  };

  const focusGridCell = (rowIndex: number, columnIndex: number) => {
    const row = visible[rowIndex];
    const column = gridColumns[columnIndex];
    if (!row || !column) return;
    setActiveCell({ rowId: getRowId(row), columnId: column.id });
    tableRef.current
      ?.querySelector<HTMLElement>(
        `td[data-fkc-cell][data-fkc-row-index="${rowIndex}"][data-fkc-col-index="${columnIndex}"]`
      )
      ?.focus();
  };

  const focusCellById = (rowId: string, columnId: string) => {
    const rowIndex = visible.findIndex((row) => getRowId(row) === rowId);
    const columnIndex = gridColumnIds.indexOf(columnId);
    if (rowIndex < 0 || columnIndex < 0) return;
    focusGridCell(rowIndex, columnIndex);
    const cardCell = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[data-fkc-card-cell]') ?? []
    ).find(
      (element) =>
        element.dataset.fkcRowId === rowId && element.dataset.fkcColId === columnId
    );
    const editButton = cardCell?.parentElement?.querySelector<HTMLElement>(
      '.fkc-data-table__card-edit'
    );
    (editButton ?? cardCell)?.focus();
  };

  const startEditing = (row: T, column: DataTableColumn<T>) => {
    if (editing !== 'cell' || !column.editable) return false;
    const value = column.editValue
      ? column.editValue(row)
      : String(columnValue(column, row) ?? '');
    skipBlurCommitRef.current = false;
    setEditState({ rowId: getRowId(row), columnId: column.id, value, error: null });
    setEditStatus(fillTemplate(t.editing, { column: labelOf(column) }));
    return true;
  };

  const commitEditing = (refocus: boolean) => {
    if (!editState) return;
    const row = visible.find((item) => getRowId(item) === editState.rowId);
    const column = columns.find((item) => item.id === editState.columnId);
    if (!row || !column) {
      setEditState(null);
      return;
    }
    const error = column.validate?.(editState.value, row) ?? null;
    if (error) {
      setEditState({ ...editState, error });
      return;
    }
    onCellEdit?.({
      row,
      rowId: editState.rowId,
      columnId: editState.columnId,
      value: editState.value
    });
    skipBlurCommitRef.current = true;
    setEditState(null);
    setEditStatus(t.editSaved.replace('{column}', labelOf(column)));
    if (refocus) focusCellById(editState.rowId, editState.columnId);
  };

  const cancelEditing = () => {
    if (!editState) return;
    const { rowId, columnId } = editState;
    skipBlurCommitRef.current = true;
    setEditState(null);
    setEditStatus(t.editCanceled);
    focusCellById(rowId, columnId);
  };

  const onEditKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(event)) return; // IME: Enter confirms the composition, it does not commit the edit
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      commitEditing(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelEditing();
    }
  };

  const onEditBlur = () => {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false;
      return;
    }
    commitEditing(false);
  };

  useEffect(() => {
    if (!editState) return;
    editInputRef.current?.focus();
    editInputRef.current?.select();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- selects the text when another cell opens, not on every keystroke
  }, [editState?.rowId, editState?.columnId]);

  useEffect(() => {
    if (!rowEdit) return;
    const firstInput = tableRef.current?.querySelector<HTMLInputElement>(
      'tbody input.fkc-data-table__edit-input'
    );
    firstInput?.focus();
    firstInput?.select();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- selects the text when another row opens, not on every keystroke
  }, [rowEdit?.rowId]);

  useEffect(() => {
    if (rowEdit) return;
    const rowId = pendingRowEditFocus.current;
    if (!rowId) return;
    pendingRowEditFocus.current = null;
    rowEditButtonRefs.current.get(rowId)?.focus();
  }, [rowEdit]);

  const onGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea')) return;
    const cell = target.closest<HTMLElement>('td[data-fkc-cell]');
    if (!cell) return;
    const rowIndex = Number(cell.dataset.fkcRowIndex);
    const columnIndex = Number(cell.dataset.fkcColIndex);
    const lastRow = visible.length - 1;
    const lastColumn = gridColumns.length - 1;
    if (lastRow < 0 || lastColumn < 0) return;
    const dir =
      tableRef.current?.closest('[dir]')?.getAttribute('dir') ??
      document.documentElement.getAttribute('dir');
    const rtl = dir === 'rtl';
    const clampRow = (value: number) => Math.min(lastRow, Math.max(0, value));
    const clampColumn = (value: number) => Math.min(lastColumn, Math.max(0, value));
    const move = (nextRow: number, nextColumn: number) => {
      event.preventDefault();
      focusGridCell(clampRow(nextRow), clampColumn(nextColumn));
    };

    switch (event.key) {
      case 'ArrowRight':
        move(rowIndex, columnIndex + (rtl ? -1 : 1));
        return;
      case 'ArrowLeft':
        move(rowIndex, columnIndex + (rtl ? 1 : -1));
        return;
      case 'ArrowDown': {
        const next = clampRow(rowIndex + 1);
        move(next, columnIndex);
        if (event.shiftKey && selection !== 'none') selectRow(getRowId(visible[next]!), { shift: true });
        return;
      }
      case 'ArrowUp': {
        const next = clampRow(rowIndex - 1);
        move(next, columnIndex);
        if (event.shiftKey && selection !== 'none') selectRow(getRowId(visible[next]!), { shift: true });
        return;
      }
      case 'Home':
        move(event.ctrlKey || event.metaKey ? 0 : rowIndex, 0);
        return;
      case 'End':
        move(event.ctrlKey || event.metaKey ? lastRow : rowIndex, lastColumn);
        return;
      case 'PageDown':
        move(rowIndex + size, columnIndex);
        return;
      case 'PageUp':
        move(rowIndex - size, columnIndex);
        return;
      case ' ':
        if (selection !== 'none') {
          event.preventDefault();
          selectRow(getRowId(visible[rowIndex]!), { shift: event.shiftKey });
        }
        return;
      case 'a':
      case 'A':
        if (!shortcutsActive && selection === 'multiple' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          toggleAll();
        }
        return;
      case 'F2': {
        const row = visible[rowIndex]!;
        const column = tableColumns[columnIndex - (selection !== 'none' ? 1 : 0)];
        if (column && startEditing(row, column)) event.preventDefault();
        return;
      }
      case 'Enter': {
        const row = visible[rowIndex]!;
        const column = tableColumns[columnIndex - (selection !== 'none' ? 1 : 0)];
        if (column && startEditing(row, column)) {
          event.preventDefault();
          return;
        }
        if (onOpen) {
          event.preventDefault();
          onOpen(row);
        }
        return;
      }
      default:
        return;
    }
  };

  const sortLabel = (columnId: string) => {
    const column = columns.find((candidate) => candidate.id === columnId);
    return column ? labelOf(column) : columnId;
  };
  const announceSorts = (next: DataTableSort[]) => {
    setEditStatus(
      next.length === 0
        ? t.sortCleared
        : fillTemplate(t.sortedBy, {
            sorts: next
              .map(
                (level, index) =>
                  `${index > 0 ? `${t.sortThen} ` : ''}${sortLabel(level.columnId)} ${(
                    level.direction === 'asc' ? t.ascending : t.descending
                  ).toLocaleLowerCase()}`
              )
              .join(', ')
          })
    );
  };
  // Sort levels change the sort and the page (and the server query) together, then announce.
  const setSorts = (next: DataTableSort[]) => {
    setInnerSorts(next);
    onSortChange?.(next[0] ?? null);
    onSortsChange?.(next);
    announceSorts(next);
  };
  const applySorts = (next: DataTableSort[]) => {
    setSorts(next);
    if (!isPageControlled) setInnerPage(1);
    onPageChange?.(1);
    emitQuery(next, 1, size);
  };

  // A plain click sorts by that column alone; Shift adds it as the next level (multiSort),
  // flips it when present and removes it on a third press.
  const changeSort = (column: DataTableColumn<T>, additive = false) => {
    if (!column.sortable) return;
    const level = sortLevels.find((candidate) => candidate.columnId === column.id);
    if (multiSort && additive) {
      applySorts(
        !level
          ? [...sortLevels, { columnId: column.id, direction: 'asc' }]
          : level.direction === 'asc'
            ? sortLevels.map((candidate) =>
                candidate === level ? { ...level, direction: 'desc' } : candidate
              )
            : sortLevels.filter((candidate) => candidate !== level)
      );
      return;
    }
    let next: DataTableSort | null;
    if (sortState?.columnId !== column.id) {
      next = { columnId: column.id, direction: 'asc' };
    } else if (sortState.direction === 'asc') {
      next = { columnId: column.id, direction: 'desc' };
    } else {
      next = null;
    }
    applySorts(next ? [next] : []);
  };

  // Picking the active column flips its direction; any other column starts ascending.
  const changeSortColumn = (columnId: string) =>
    applySorts([
      {
        columnId,
        direction: sortState?.columnId === columnId && sortState.direction === 'asc' ? 'desc' : 'asc'
      }
    ]);

  // Popover rows: one level per row, edited in place.
  const updateLevel = (index: number, change: (level: DataTableSort) => DataTableSort | null) =>
    applySorts(
      sortLevels.flatMap((level, position) => {
        if (position !== index) return [level];
        const next = change(level);
        return next ? [next] : [];
      })
    );
  const moveLevel = (index: number, step: number) => {
    const next = [...sortLevels];
    const target = index + step;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    applySorts(next);
  };
  const addLevel = () => {
    const unused = sortableColumns.find(
      (column) => !sortLevels.some((level) => level.columnId === column.id)
    );
    if (unused) applySorts([...sortLevels, { columnId: unused.id, direction: 'asc' }]);
  };

  const changePage = (next: number) => {
    if (!isPageControlled) setInnerPage(next);
    onPageChange?.(next);
    emitQuery(sortLevels, next, size);
  };

  const changePageSize = (next: number) => {
    if (!isSizeControlled) setInnerPageSize(next);
    onPageSizeChange?.(next);
    if (!isPageControlled) setInnerPage(1);
    onPageChange?.(1);
    emitQuery(sortLevels, 1, next);
  };

  // One FilterBar change becomes one query change: search and filters are merged before the
  // page reset and the server callback, so a loader never sees them separately.
  const applyFilterState = (next: FilterState, nextSorts: DataTableSort[] = sortLevels) => {
    const nextFilters = encodeFilterRecord(filterFields, next.filters);
    const nextGlobal = next.search ?? '';
    if (nextSorts !== sortLevels) setSorts(nextSorts);
    if (!isFiltersControlled) setInnerFilters(nextFilters);
    onFiltersChange?.(nextFilters);
    if (!isGlobalControlled) setInnerGlobal(nextGlobal);
    onGlobalFilterChange?.(nextGlobal);
    if (!isPageControlled) setInnerPage(1);
    onPageChange?.(1);
    emitQuery(nextSorts, 1, size, nextFilters, nextGlobal);
  };

  const clearFilters = () => applyFilterState({ search: '', filters: [] });
  // Clear all of the toolbar's active row: every filter, the search and the sort.
  const clearAll = () => applyFilterState({ search: '', filters: [] }, []);

  // The column menu's Filter entry adds its field (or finds the existing chip) and asks the
  // FilterBar to open that chip's editor.
  const addColumnFilter = (columnId: string) => {
    const field = filterFields.find((candidate) => candidate.id === columnId);
    if (!field) return;
    if (!chipFilters.some((filter) => filter.field === columnId)) {
      applyFilterState({
        search: filterBarState.search ?? '',
        filters: [...chipFilters, defaultFilterFor(field)]
      });
    }
    setPendingChipEdit(columnId);
  };

  useEffect(() => {
    if (!filterRequest || filterRequest.request === handledFilterRequest.current) return;
    handledFilterRequest.current = filterRequest.request;
    addColumnFilter(filterRequest.columnId);
    // The request is an event: only a new request object (or counter) runs it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the request is an event: only a new one runs it again
  }, [filterRequest]);

  useEffect(() => {
    if (!pendingChipEdit) return;
    const field = filterFields.find((candidate) => candidate.id === pendingChipEdit);
    const buttons = filterBarRef.current?.querySelectorAll<HTMLButtonElement>(
      '.fkc-filter-bar__chip-edit'
    );
    const target = field
      ? Array.from(buttons ?? []).find((button) =>
          button.getAttribute('aria-label')?.includes(`${field.label}:`)
        )
      : undefined;
    if (!target) return;
    target.click();
    setPendingChipEdit(null);
  }, [pendingChipEdit, filterFields, chipFilters]);

  const closeRowEdit = (rowId: string, status: string) => {
    pendingRowEditFocus.current = rowId;
    setRowEdit(null);
    setEditStatus(status);
  };

  const beginRowEdit = (row: T) => {
    if (!isRowEditing || rowEdit) return;
    const values: Record<string, string> = {};
    for (const column of rowEditColumns) {
      values[column.id] = column.editValue
        ? column.editValue(row)
        : String(columnValue(column, row) ?? '');
    }
    setRowEdit({ rowId: getRowId(row), values, errors: {}, busy: false, failure: null });
  };

  const saveRowEdit = () => {
    if (!rowEdit || rowEdit.busy) return;
    const { rowId } = rowEdit;
    const row = visible.find((item) => getRowId(item) === rowId);
    if (!row) {
      pendingRowEditFocus.current = rowId;
      setRowEdit(null);
      return;
    }
    const errors: Record<string, string> = {};
    for (const column of rowEditColumns) {
      const message = column.validate?.(rowEdit.values[column.id] ?? '', row) ?? null;
      if (message) errors[column.id] = message;
    }
    if (Object.keys(errors).length > 0) {
      setRowEdit({ ...rowEdit, errors, failure: null });
      return;
    }
    const change: DataTableRowEditChange<T> = {
      row,
      rowId,
      values: { ...rowEdit.values }
    };
    const result = onRowEdit?.(change);
    if (!isThenable(result)) {
      closeRowEdit(rowId, t.rowSaved);
      return;
    }
    setRowEdit({ ...rowEdit, busy: true, errors: {}, failure: null });
    result.then(
      () => closeRowEdit(rowId, t.rowSaved),
      (error: unknown) => {
        setRowEdit((current) =>
          current && current.rowId === rowId
            ? {
                ...current,
                busy: false,
                failure:
                  error instanceof Error && error.message ? error.message : t.editFailed
              }
            : current
        );
      }
    );
  };

  const cancelRowEdit = () => {
    if (!rowEdit) return;
    closeRowEdit(rowEdit.rowId, t.rowCanceled);
  };

  const onRowEditKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      saveRowEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelRowEdit();
    }
  };

  const renderCellContent = (row: T, rowId: string, column: DataTableColumn<T>) => {
    if (isRowEditing && isTableView && rowEdit?.rowId === rowId && column.editable) {
      const error = rowEdit.errors[column.id] ?? null;
      const errorId = `${panelId}-row-edit-error-${column.id}`;
      return (
        <div className={c('edit')}>
          <Input
            size="sm"
            fullWidth
            classNames={{ field: c('edit-input') }}
            value={rowEdit.values[column.id] ?? ''}
            aria-label={labelOf(column)}
            error={Boolean(error)}
            disabled={rowEdit.busy}
            onChange={(value) =>
              setRowEdit((current) =>
                current
                  ? {
                      ...current,
                      values: { ...current.values, [column.id]: value },
                      errors: { ...current.errors, [column.id]: '' },
                      failure: null
                    }
                  : current
              )
            }
            onKeyDown={onRowEditKeyDown}
          />
          {error ? (
            <p className={c('edit-error')} id={errorId} role="alert">
              {error}
            </p>
          ) : null}
        </div>
      );
    }
    const editingThisCell =
      editState?.rowId === rowId && editState.columnId === column.id ? editState : null;
    if (!editingThisCell) return column.cell(row);
    return (
      <div className={c('edit')}>
        <Input
          ref={editInputRef}
          size="sm"
          fullWidth
          classNames={{ field: c('edit-input') }}
          value={editingThisCell.value}
          aria-label={`${t.editCell} ${labelOf(column)}`}
          error={Boolean(editingThisCell.error)}
          onChange={(value) =>
            setEditState((current) =>
              current ? { ...current, value, error: null } : current
            )
          }
          onKeyDown={onEditKeyDown}
          onBlur={onEditBlur}
        />
        {editingThisCell.error ? (
          <p className={c('edit-error')} id={`${panelId}-edit-error`} role="alert">
            {editingThisCell.error}
          </p>
        ) : null}
      </div>
    );
  };

  const regionLabel = typeof caption === 'string' && caption.length > 0 ? caption : t.label;

  const renderStateBlock = () => {
    if (dataState === 'loading') {
      return (
        <div className={c('state')}>
          <p className={c('state-message')}>{t.loading}</p>
        </div>
      );
    }
    const variant =
      dataState === 'error' ? 'error' : dataState === 'noResults' ? 'no-results' : 'no-data';
    const title =
      dataState === 'error'
        ? t.error
        : dataState === 'noResults'
          ? (noResultsMessage ?? t.noResults)
          : (emptyMessage ?? t.empty);
    return (
      <div className={c('state')}>
        <EmptyState
          variant={variant}
          title={title}
          description={dataState === 'error' ? error : undefined}
          action={
            dataState === 'error' && onRetry ? (
              <Button variant="secondary" onClick={onRetry}>
                {t.retry}
              </Button>
            ) : dataState === 'noResults' ? (
              <Button variant="secondary" onClick={clearFilters}>
                {t.clearFilters}
              </Button>
            ) : undefined
          }
        />
      </div>
    );
  };

  const renderSkeleton = () => (
    <div className={c('state')}>
      <div className={c('skeleton')} aria-hidden="true">
        {Array.from({ length: skeletonCount }, (_, rowIndex) => (
          <div key={rowIndex} className={c('skeleton-row')}>
            {columns.map((column) => (
              <span
                key={column.id}
                className={c('skeleton-bar')}
                data-fkc-align={column.align}
              />
            ))}
          </div>
        ))}
      </div>
      <span className="fkc-visually-hidden" role="status">
        {t.loading}
      </span>
    </div>
  );

  const startEditingOnDoubleClick =
    (row: T, column: DataTableColumn<T>) => (event: ReactMouseEvent<HTMLElement>) => {
      if (
        (event.target as HTMLElement).closest('button, a, input, select, textarea')
      ) {
        return;
      }
      startEditing(row, column);
    };

  const renderCardValue = (
    row: T,
    rowId: string,
    column: DataTableColumn<T>,
    rowIndex: number
  ) => {
    const isEditingThis = editState?.rowId === rowId && editState.columnId === column.id;
    return (
      <div className={c('card-value-row')}>
        <div
          className={c('card-value')}
          data-fkc-card-cell="true"
          data-fkc-row-id={rowId}
          data-fkc-col-id={column.id}
          data-fkc-align={column.align}
          tabIndex={-1}
        >
          {renderCellContent(row, rowId, column)}
        </div>
        {column.editable && editing === 'cell' ? (
          <button
            type="button"
            className={c('card-edit')}
            aria-label={
              isEditingThis
                ? undefined
                : `${t.editCell} ${labelOf(column)} ${start + rowIndex + 1}`
            }
            aria-hidden={isEditingThis ? true : undefined}
            tabIndex={isEditingThis ? -1 : undefined}
            onClick={() => {
              if (!isEditingThis) startEditing(row, column);
            }}
          >
            {t.editCell}
          </button>
        ) : null}
      </div>
    );
  };

  const root = part('root', { style: colorStyle('data-table', color, background) });
  const c = (p: DataTablePart) => part(p).className;
  const both = (a: DataTablePart, b: DataTablePart) =>
    part(a, { className: part(b).className }).className;
  const sortChips = sortLevels.length
    ? sortLevels.map((level, index) => ({
        id: level.columnId,
        label: multiSort ? `${index + 1} ${sortLabel(level.columnId)}` : sortLabel(level.columnId),
        direction: level.direction
      }))
    : undefined;
  const unusedSortColumns = sortableColumns.filter(
    (column) => !sortLevels.some((level) => level.columnId === column.id)
  );
  const selectionBar =
    selection !== 'none' && selectedIds.length > 0 ? (
      <div className={c('selection')}>
        <span role="status">{selectedLabel}</span>
        {bulkActions?.map((action) => (
          <button
            key={action.id}
            type="button"
            className={c('bulk-action')}
            data-fkc-danger={action.danger ? '' : undefined}
            disabled={action.disabled}
            onClick={() => runBulkAction(action)}
          >
            {action.label}
          </button>
        ))}
        <button type="button" className={c('clear-selection')} onClick={clearSelection}>
          {t.clearSelection}
        </button>
      </div>
    ) : null;
  const toolbarActions =
    sortableColumns.length > 0 || toolbarEnd || filterBarEnd ? (
      <>
        {sortableColumns.length > 0 ? (
          <Popover
            placement="bottom-end"
            title={t.sortBy}
            trigger={
              <Button
                variant="ghost"
                size="sm"
                icon={<Icon name="sort" size="sm" />}
                aria-label={t.sortBy}
                title={t.sortBy}
              >
                <span className="fkc-data-table__btn-label">{t.sortBy}</span>
              </Button>
            }
          >
            {multiSort ? (
              <div className={c('sort-menu')}>
                {sortLevels.map((level, index) => (
                  <div key={level.columnId} className={c('sort-row')}>
                    <span className={c('sort-level')}>{index + 1}</span>
                    <Select
                      size="sm"
                      aria-label={fillTemplate(t.sortLevel, { n: String(index + 1) })}
                      options={sortableColumns
                        .filter(
                          (column) =>
                            column.id === level.columnId ||
                            !sortLevels.some((other) => other.columnId === column.id)
                        )
                        .map((column) => ({ value: column.id, label: labelOf(column) }))}
                      value={level.columnId}
                      onChange={(next) => {
                        if (typeof next === 'string')
                          updateLevel(index, (current) => ({ columnId: next, direction: current.direction }));
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Icon name={level.direction === 'asc' ? 'chevron-up' : 'chevron-down'} size="sm" />}
                      onClick={() =>
                        updateLevel(index, (current) => ({
                          columnId: current.columnId,
                          direction: current.direction === 'asc' ? 'desc' : 'asc'
                        }))
                      }
                    >
                      {level.direction === 'asc' ? t.ascending : t.descending}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      icon={<Icon name="chevron-up" size="sm" />}
                      aria-label={t.moveSortUp}
                      title={t.moveSortUp}
                      disabled={index === 0}
                      onClick={() => moveLevel(index, -1)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      icon={<Icon name="chevron-down" size="sm" />}
                      aria-label={t.moveSortDown}
                      title={t.moveSortDown}
                      disabled={index === sortLevels.length - 1}
                      onClick={() => moveLevel(index, 1)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      iconOnly
                      icon={<Icon name="x" size="sm" />}
                      aria-label={t.removeSort}
                      title={t.removeSort}
                      onClick={() => updateLevel(index, () => null)}
                    />
                  </div>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  className={c('sort-add')}
                  icon={<Icon name="plus" size="sm" />}
                  disabled={unusedSortColumns.length === 0}
                  onClick={addLevel}
                >
                  {t.addSortLevel}
                </Button>
              </div>
            ) : (
              <ul className={c('sort-menu')}>
                {sortableColumns.map((column) => {
                  const direction = sortState?.columnId === column.id ? sortState.direction : null;
                  return (
                    <li key={column.id}>
                      <button
                        type="button"
                        className={c('sort-item')}
                        aria-pressed={direction !== null}
                        onClick={() => changeSortColumn(column.id)}
                      >
                        <span>{labelOf(column)}</span>
                        {direction ? (
                          <Icon name={direction === 'asc' ? 'chevron-up' : 'chevron-down'} size="sm" />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Popover>
        ) : null}
        {toolbarEnd}
        {filterBarEnd}
      </>
    ) : null;


  return withTooltip(
    <div
      ref={rootRef}
      {...rest}
      {...shortcutScope}
      className={root.className}
      style={root.style}
      data-fkc-loading={loading ? '' : undefined}
      data-fkc-layout={layout}
      data-fkc-density={density}
      data-fkc-view={view}
      data-fkc-fill={fill ? '' : undefined}
    >
      {filterBarEnabled ? (
        <div ref={filterBarRef} className={c('filter-bar')}>
          <FilterBar
            fields={filterFields}
            value={filterBarState}
            onChange={applyFilterState}
            quickFilters={quickFilters.length > 0 ? quickFilters : undefined}
            count={totalRows}
            leading={selectionBar}
            end={toolbarActions}
            sorts={sortChips}
            onSortRemove={(id) => applySorts(sortLevels.filter((level) => level.columnId !== id))}
            onClearAll={clearAll}
          />
        </div>
      ) : selectionBar || toolbarActions ? (
        <div className={c('toolbar')}>
          {selectionBar}
          {toolbarActions}
        </div>
      ) : null}

      {loading && dataState === 'rows' ? (
        <>
          <Progress
            indeterminate
            aria-hidden="true"
            className={c('loading-bar')}
          />
          <span className="fkc-visually-hidden" role="status">
            {t.loading}
          </span>
        </>
      ) : null}

      {dataState === 'loading' && loadingMode === 'skeleton' ? (
        renderSkeleton()
      ) : dataState !== 'rows' ? (
        renderStateBlock()
      ) : !isTableView ? (
        <div
          ref={wrapRef}
          className={c('cards-wrap')}
          data-fkc-virtual={isVirtual ? '' : undefined}
          onScroll={isVirtual ? windowing.onScroll : undefined}
          tabIndex={isVirtual ? 0 : undefined}
          role={isVirtual ? 'region' : undefined}
          aria-label={isVirtual ? regionLabel : undefined}
        >
          {visible.length === 0 ? (
            <p className={c('cards-empty')}>
              {loading ? t.loading : (emptyMessage ?? t.empty)}
            </p>
          ) : (
            <ul className={c('cards')} aria-label={regionLabel}>
              {isVirtual && windowing.padStart > 0 ? (
                <li aria-hidden="true" data-fkc-spacer="" style={{ blockSize: windowing.padStart }} />
              ) : null}
              {(isVirtual ? visible.slice(windowing.start, windowing.end) : visible).map((row, windowIndex) => {
                const rowIndex = windowIndex + windowOffset;
                const rowId = getRowId(row);
                const isSelected = selectedIdSet.has(rowId);
                const isExpanded = expandedIdSet.has(rowId);
                const detailId = `${panelId}-card-detail-${rowIndex}`;
                const rowNumber = start + rowIndex + 1;
                return (
                  <li
                    key={rowId}
                    className={c('card')}
                    data-fkc-selected={isSelected ? '' : undefined}
                    aria-setsize={isVirtual ? visible.length : undefined}
                    aria-posinset={isVirtual ? rowIndex + 1 : undefined}
                  >
                    <div className={c('card-head')}>
                      {selection === 'single' ? (
                        <Radio
                          name={`${panelId}-selection`}
                          aria-label={`${t.selectRow} ${start + rowIndex + 1}`}
                          checked={isSelected}
                          onChange={() => selectRow(rowId)}
                        />
                      ) : selection === 'multiple' ? (
                        <Checkbox
                          size="sm"
                          aria-label={`${t.selectRow} ${start + rowIndex + 1}`}
                          checked={isSelected}
                          onClickCapture={(event) => {
                            shiftSelectionRef.current = event.shiftKey;
                          }}
                          onChange={() => selectFromCheckbox(rowId)}
                        />
                      ) : null}
                      <div className={c('card-title')}>
                        {primaryColumns.map((column) => (
                          <div key={column.id} className={c('card-title-field')}>
                            <span className={c('card-label')}>{labelOf(column)}</span>
                            {renderCardValue(row, rowId, column, rowIndex)}
                          </div>
                        ))}
                      </div>
                      {hasExpansion ? (
                        <button
                          type="button"
                          className={c('expand')}
                          aria-expanded={isExpanded}
                          aria-controls={detailId}
                          aria-label={`${isExpanded ? t.collapseRow : t.expandRow} ${rowNumber}`}
                          onClick={() => toggleExpanded(rowId)}
                        >
                          <Icon
                            name={isExpanded ? 'chevron-down' : 'chevron-right'}
                            size="sm"
                          />
                        </button>
                      ) : null}
                      {hasRowActions ? (
                        <MenuButton
                          label={`${t.rowActions} ${rowNumber}`}
                          items={rowActionItems(row)}
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`${t.rowActions} ${rowNumber}`}
                            >
                              <Icon name="menu" size="sm" />
                            </Button>
                          }
                        />
                      ) : null}
                    </div>
                    {fieldColumns.length > 0 ? (
                      <dl className={c('card-fields')}>
                        {fieldColumns.map((column) => (
                          <div key={column.id} className={c('card-field')}>
                            <dt>{labelOf(column)}</dt>
                            <dd>{renderCardValue(row, rowId, column, rowIndex)}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {isExpanded && renderRowDetail ? (
                      <div
                        id={detailId}
                        className={c('card-detail')}
                        role="region"
                        aria-label={t.rowDetail}
                      >
                        {renderRowDetail(row)}
                      </div>
                    ) : null}
                  </li>
                );
              })}
              {isVirtual && windowing.padEnd > 0 ? (
                <li aria-hidden="true" data-fkc-spacer="" style={{ blockSize: windowing.padEnd }} />
              ) : null}
            </ul>
          )}
        </div>
      ) : (
      <div
        ref={wrapRef}
        className={c('wrap')}
        data-fkc-virtual={isVirtual ? '' : undefined}
        onScroll={isVirtual ? windowing.onScroll : undefined}
        role="region"
        aria-label={regionLabel}
        tabIndex={isGrid ? -1 : 0}
      >
        <table
          ref={tableRef}
          className={c('table')}
          role={isGrid ? 'grid' : undefined}
          aria-label={caption ? undefined : regionLabel}
          aria-multiselectable={isGrid && selection === 'multiple' ? true : undefined}
          aria-rowcount={hasNext === undefined ? totalRows + expandedVisibleCount : -1}
          aria-colcount={totalColumnCount}
          aria-busy={loading || undefined}
          onKeyDown={isGrid ? onGridKeyDown : undefined}
        >
          {caption ? <caption className={c('caption')}>{caption}</caption> : null}
          <thead className={c('head')} role={isGrid ? 'rowgroup' : undefined}>
            <tr className={c('row')} role={isGrid ? 'row' : undefined}>
              {hasExpansion ? (
                <th
                  className={both('header', 'expand-cell')}
                  scope="col"
                  role={isGrid ? 'columnheader' : undefined}
                >
                  <span className="fkc-visually-hidden">{t.rowDetail}</span>
                </th>
              ) : null}
              {selection !== 'none' ? (
                <th
                  className={both('header', 'select-cell')}
                  scope="col"
                  role={isGrid ? 'columnheader' : undefined}
                >
                  {selection === 'multiple' ? (
                    <Checkbox
                      size="sm"
                      aria-label={t.selectAllRows}
                      checked={allVisibleSelected}
                      indeterminate={someVisibleSelected && !allVisibleSelected}
                      onChange={toggleAll}
                      disabled={visible.length === 0}
                    />
                  ) : null}
                </th>
              ) : null}
              {tableColumns.map((column) => {
                const isSorted = sortState?.columnId === column.id;
                const levelIndex = sortLevels.findIndex((level) => level.columnId === column.id);
                const level = levelIndex >= 0 ? sortLevels[levelIndex] : undefined;
                const ariaSort = column.sortable
                  ? isSorted
                    ? sortState.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none'
                  : undefined;
                const headerLabel = typeof column.header === 'string' ? column.header : column.id;
                return (
                  <th
                    key={column.id}
                    className={c('header')}
                    scope="col"
                    role={isGrid ? 'columnheader' : undefined}
                    aria-sort={ariaSort}
                    title={typeof column.header === 'string' ? column.header : undefined}
                    data-fkc-align={column.align}
                    data-fkc-pin={column.pin}
                    style={{
                      // A declared width is also the minimum: the table scrolls instead of squeezing it.
                      ...(column.width ? { inlineSize: column.width, minInlineSize: column.width } : {}),
                      ...pinStyle(column)
                    }}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        className={c('sort')}
                        onClick={(event) => changeSort(column, event.shiftKey)}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter' || !event.shiftKey || !multiSort) return;
                          event.preventDefault();
                          changeSort(column, true);
                        }}
                        aria-label={
                          typeof column.header === 'string'
                            ? undefined
                            : `${t.sortBy} ${headerLabel}`
                        }
                      >
                        <span>{column.header}</span>
                        {level ? (
                          <span className={c('sort-icon')} aria-hidden="true">
                            <Icon
                              name={level.direction === 'asc' ? 'chevron-up' : 'chevron-down'}
                              size="sm"
                            />
                            {sortLevels.length > 1 ? (
                              <span className={c('sort-level')}>{levelIndex + 1}</span>
                            ) : null}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      <span className={c('header-label')}>{column.header}</span>
                    )}
                    {column.resizable ? (
                      <span
                        className={c('resize')}
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={fillTemplate(t.resizeColumn, { name: headerLabel })}
                        aria-valuemin={RESIZE_MIN_WIDTH}
                        // A focusable separator reports its position: the column's measured width.
                        ref={(handle) => {
                          const width = handle?.parentElement?.getBoundingClientRect().width;
                          if (handle && width) handle.setAttribute('aria-valuenow', String(Math.round(width)));
                        }}
                        tabIndex={0}
                        onKeyDown={(event) => onResizeKeyDown(column, event)}
                        onDoubleClick={() => onColumnResize?.(column.id, null)}
                        onPointerDown={(event) => onResizePointerDown(column, event)}
                        onPointerMove={(event) => onResizePointerMove(column, event)}
                        onPointerUp={onResizePointerUp}
                        onPointerCancel={onResizePointerUp}
                      />
                    ) : null}
                  </th>
                );
              })}
              {hasRowActions ? (
                <th
                  className={both('header', 'row-actions')}
                  scope="col"
                  role={isGrid ? 'columnheader' : undefined}
                >
                  <span className="fkc-visually-hidden">{t.rowActions}</span>
                </th>
              ) : null}
              {isRowEditing ? (
                <th className={both('header', 'row-edit')} scope="col">
                  <span className="fkc-visually-hidden">{t.editRow}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className={c('body')} role={isGrid ? 'rowgroup' : undefined}>
            {visible.length === 0 ? (
              <tr className={c('row')} role={isGrid ? 'row' : undefined}>
                <td
                  className={both('cell', 'empty')}
                  role={isGrid ? 'gridcell' : undefined}
                  colSpan={totalColumnCount}
                >
                  {loading ? t.loading : (emptyMessage ?? t.empty)}
                </td>
              </tr>
            ) : (
              <>
              {isVirtual && windowing.padStart > 0 ? (
                <tr aria-hidden="true" data-fkc-spacer="" style={{ blockSize: windowing.padStart }}>
                  <td colSpan={totalColumnCount} />
                </tr>
              ) : null}
              {(isVirtual ? visible.slice(windowing.start, windowing.end) : visible).map((row, windowIndex) => {
                const rowIndex = windowIndex + windowOffset;
                const rowId = getRowId(row);
                const isSelected = selectedIdSet.has(rowId);
                const isExpanded = expandedIdSet.has(rowId);
                const detailId = `${panelId}-detail-${rowIndex}`;
                const rowNumber = start + rowIndex + 1;
                return (
                  <Fragment key={rowId}>
                  <tr
                    className={c('row')}
                    data-fkc-row=""
                    aria-rowindex={isVirtual ? rowNumber + 1 : undefined}
                    role={isGrid ? 'row' : undefined}
                    aria-selected={isGrid && selection !== 'none' ? isSelected : undefined}
                    aria-busy={rowEdit?.rowId === rowId && rowEdit.busy ? true : undefined}
                    data-fkc-selected={isSelected ? '' : undefined}
                  >
                    {hasExpansion ? (
                      <td
                        className={both('cell', 'expand-cell')}
                        role={isGrid ? 'gridcell' : undefined}
                      >
                        <button
                          type="button"
                          className={c('expand')}
                          aria-expanded={isExpanded}
                          aria-controls={detailId}
                          aria-label={`${isExpanded ? t.collapseRow : t.expandRow} ${rowNumber}`}
                          onClick={() => toggleExpanded(rowId)}
                        >
                          <Icon
                            name={isExpanded ? 'chevron-down' : 'chevron-right'}
                            size="sm"
                          />
                        </button>
                      </td>
                    ) : null}
                    {selection !== 'none' ? (
                      <td
                        className={both('cell', 'select-cell')}
                        role={isGrid ? 'gridcell' : undefined}
                        data-fkc-cell={isGrid ? 'true' : undefined}
                        data-fkc-row-index={isGrid ? rowIndex : undefined}
                        data-fkc-col-index={isGrid ? 0 : undefined}
                        tabIndex={
                          isGrid
                            ? activeCell?.rowId === rowId && activeCell.columnId === '__select'
                              ? 0
                              : -1
                            : undefined
                        }
                        onFocus={
                          isGrid
                            ? () => setActiveCell({ rowId, columnId: '__select' })
                            : undefined
                        }
                      >
                        {selection === 'single' ? (
                          <Radio
                            name={`${panelId}-selection`}
                            aria-label={`${t.selectRow} ${start + rowIndex + 1}`}
                            checked={isSelected}
                            tabIndex={isGrid ? -1 : undefined}
                            onChange={() => selectRow(rowId)}
                          />
                        ) : (
                          <Checkbox
                            ref={isGrid ? keepCheckboxOutOfTabOrder : undefined}
                            size="sm"
                            aria-label={`${t.selectRow} ${start + rowIndex + 1}`}
                            checked={isSelected}
                            onClickCapture={(event) => {
                              shiftSelectionRef.current = event.shiftKey;
                            }}
                            onChange={() => selectFromCheckbox(rowId)}
                          />
                        )}
                      </td>
                    ) : null}
                    {tableColumns.map((column, columnIndex) => {
                      const gridColumnIndex = columnIndex + (selection !== 'none' ? 1 : 0);
                      const isActive =
                        activeCell?.rowId === rowId && activeCell.columnId === column.id;
                      const editingThisCell =
                        editState?.rowId === rowId && editState.columnId === column.id;
                      return (
                        <td
                          key={column.id}
                          className={c('cell')}
                          data-fkc-align={column.align}
                          data-fkc-pin={column.pin}
                          style={pinStyle(column)}
                          role={isGrid ? 'gridcell' : undefined}
                          aria-readonly={
                            isGrid && editing !== 'none' ? !column.editable : undefined
                          }
                          data-fkc-cell={isGrid ? 'true' : undefined}
                          data-fkc-row-index={isGrid ? rowIndex : undefined}
                          data-fkc-col-index={isGrid ? gridColumnIndex : undefined}
                          tabIndex={
                            isGrid ? (editingThisCell ? -1 : isActive ? 0 : -1) : undefined
                          }
                          onFocus={
                            isGrid
                              ? () => setActiveCell({ rowId, columnId: column.id })
                              : undefined
                          }
                          onDoubleClick={
                            isGrid && column.editable
                              ? startEditingOnDoubleClick(row, column)
                              : undefined
                          }
                        >
                          {renderCellContent(row, rowId, column)}
                        </td>
                      );
                    })}
                    {hasRowActions ? (
                      <td
                        className={both('cell', 'row-actions')}
                        role={isGrid ? 'gridcell' : undefined}
                      >
                        <MenuButton
                          label={`${t.rowActions} ${rowNumber}`}
                          items={rowActionItems(row)}
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`${t.rowActions} ${rowNumber}`}
                            >
                              <Icon name="menu" size="sm" />
                            </Button>
                          }
                        />
                      </td>
                    ) : null}
                    {isRowEditing ? (
                      <td className={both('cell', 'row-edit')}>
                        {rowEdit?.rowId === rowId ? (
                          <div className={c('row-edit-actions')}>
                            <button
                              type="button"
                              className={c('row-edit-save')}
                              disabled={rowEdit.busy}
                              onClick={saveRowEdit}
                            >
                              {t.saveRow}
                            </button>
                            <button
                              type="button"
                              className={c('row-edit-cancel')}
                              disabled={rowEdit.busy}
                              onClick={cancelRowEdit}
                            >
                              {t.cancelRow}
                            </button>
                            {rowEdit.failure ? (
                              <p className={c('edit-error')} role="alert">
                                {rowEdit.failure}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={c('row-edit-open')}
                            data-fkc-edit-row={rowId}
                            disabled={rowEdit !== null}
                            ref={(element) => {
                              if (element) rowEditButtonRefs.current.set(rowId, element);
                              else rowEditButtonRefs.current.delete(rowId);
                            }}
                            onClick={() => beginRowEdit(row)}
                          >
                            {`${t.editRow} ${rowNumber}`}
                          </button>
                        )}
                      </td>
                    ) : null}
                  </tr>
                  {isExpanded && renderRowDetail ? (
                    <tr className={c('detail-row')}>
                      <td className={c('detail-cell')} colSpan={totalColumnCount}>
                        <div
                          id={detailId}
                          className={c('detail')}
                          role="region"
                          aria-label={t.rowDetail}
                        >
                          {renderRowDetail(row)}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                  </Fragment>
                );
              })}
              {isVirtual && windowing.padEnd > 0 ? (
                <tr aria-hidden="true" data-fkc-spacer="" style={{ blockSize: windowing.padEnd }}>
                  <td colSpan={totalColumnCount} />
                </tr>
              ) : null}
              </>
            )}
          </tbody>
        </table>
      </div>
      )}

      {hasPagination ? (
        <Pagination
          className={c('pagination')}
          total={totalRows}
          hasNext={hasNext}
          page={currentPage}
          pageSize={size}
          onChange={changePage}
          onPageSizeChange={changePageSize}
          pageSizeOptions={pageSizeOptions}
          label={t.label}
        />
      ) : null}

      {editing !== 'none' || announcement || editStatus ? (
        <span className="fkc-visually-hidden" role="status">
          {editStatus || announcement}
        </span>
      ) : null}
    </div>,
    tooltip
  );
}

DataTableEngine.displayName = 'DataTableEngine';
