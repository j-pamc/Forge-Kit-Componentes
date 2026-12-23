'use client';

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from 'react';
import { readUrlState, writeUrlState } from './url-state';
import { useForgeKC } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import type { ComponentShortcutsProp } from './shared/shortcuts';
import { fillTemplate } from './shared/format';
import { DataTableColumnMenu, type DataTableColumnMenuTexts } from './DataTableColumnMenu';
import {
  DATA_TABLE_TEXTS as DEFAULT_MENU_TEXTS,
  isThenable,
  labelOf,
  messageOf,
  textFor
} from './DataTable/shared';
import {
  DataTableEngine,
  type DataTableActionConfirm,
  type DataTableColumn,
  type DataTablePart,
  type DataTablePartResolver,
  type DataTableEditChange,
  type DataTableEngineBulkAction,
  type DataTableEngineProps,
  type DataTableEngineRowAction,
  type DataTableFilterRequest,
  type DataTableQuery,
  type DataTableRowEditChange,
  type DataTableSavedFilter,
  type DataTableSort,
  type DataTableTexts
} from './DataTableEngine';

export type {
  DataTableAlign,
  DataTableActionConfirm,
  DataTableColumn,
  DataTablePart,
  DataTableEditChange,
  DataTableFilterOption,
  DataTablePriority,
  DataTableQuery,
  DataTableRowEditChange,
  DataTableSavedFilter,
  DataTableSelection,
  DataTableSort,
  DataTableSortDirection,
  DataTableTexts
} from './DataTableEngine';

/** What a loader returns: the rows of the requested page and the total across all pages. */
export interface DataTablePage<T> {
  rows: T[];
  /** Total rows matching the query; defaults to the number of rows returned. */
  total?: number;
  /**
   * Cursor paging for APIs that cannot count: the cursor of the next page, or `null` on the last page.
   * When this field is present the pager shows Previous and Next only, and the loader receives
   * `query.cursor` for every page after the first.
   */
  nextCursor?: string | null;
}

/** Loads one page. Abort the request when `signal` aborts (a newer query replaced this one). */
export type DataTableLoader<T> = (
  query: DataTableQuery,
  context: { signal: AbortSignal }
) => Promise<DataTablePage<T>>;

/** What an action can do to the table once it runs. */
export interface DataTableActionContext {
  /** Runs the loader again with the current query. No effect when `data` is an array. */
  reload: () => void;
  query: DataTableQuery;
  /** Merges a change into the query (for example `{ page: 1 }`). */
  setQuery: (patch: Partial<DataTableQuery>) => void;
  /** Ids of the selected rows. */
  selection: string[];
  clearSelection: () => void;
}

interface ActionBase {
  id: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  confirm?: DataTableActionConfirm;
  /** Reload the loader after a promise-returning `run` resolves; default true. */
  reload?: boolean;
}

export interface DataTableRowAction<T> extends ActionBase {
  /** A returned promise puts the action in a pending state and, when it resolves, reloads the table. */
  run: (row: T, context: DataTableActionContext) => void | Promise<unknown>;
}

export interface DataTableBulkAction<T> extends ActionBase {
  /** Receives the selected rows that were loaded in this session (rows of other pages are included while cached). */
  run: (rows: T[], context: DataTableActionContext) => void | Promise<unknown>;
}

export interface DataTableActions<T> {
  row?: DataTableRowAction<T>[];
  bulk?: DataTableBulkAction<T>[];
  /** Called when a promise-returning action rejects; without it the table shows its error state. */
  onError?: (error: unknown, actionId: string) => void;
}

export interface DataTablePagination {
  /** Page sizes offered in the selector. */
  sizes?: number[];
  /** Windowed rows (see the virtualization notes); default on above 100 rows on one page. */
  virtual?: boolean;
}

export interface DataTableExpansion<T> {
  render: (row: T) => ReactNode;
  value?: string[];
  defaultValue?: string[];
  onChange?: (expandedRows: string[]) => void;
}

export interface DataTableStates {
  /** `row` (message row) or `skeleton`; default `row`. */
  loading?: 'row' | 'skeleton';
  /** Skeleton rows, from 1 to 20; default `min(pageSize, 5)`. */
  skeletonRows?: number;
  /** Shown when there are no rows and no active filter. */
  empty?: ReactNode;
  /** Shown when filters match no rows. */
  noResults?: ReactNode;
  /** Forces the error state with this content (a loader failure sets it automatically). */
  error?: ReactNode;
}

/** Imperative handle, passed as `ref`, for buttons outside the table. */
export interface DataTableHandle {
  reload: () => void;
  setQuery: (patch: Partial<DataTableQuery>) => void;
  getQuery: () => DataTableQuery;
}

type DataTablePartsProps = PartsProps<DataTablePart>;

export type DataTableProps<T> = Omit<
  HTMLAttributes<HTMLDivElement>,
  'className' | 'style' | 'children' | 'part' | 'onSelect'
> &
  DataTablePartsProps & {
  columns: DataTableColumn<T>[];
  /** Stable id of a row. */
  getRowId: (row: T) => string;
  caption?: ReactNode;
  /**
   * The rows: an array (sorted, filtered and paged in the browser) or a loader called with the query
   * (page, page size, sort, filters, search) that returns one page. The table keeps the query,
   * loading and error state itself.
   */
  data: T[] | DataTableLoader<T>;
  /** Controlled query; give only the fields you control. */
  query?: Partial<DataTableQuery>;
  /** Initial query for an uncontrolled table. */
  defaultQuery?: Partial<DataTableQuery>;
  /** Called after every query change (page, size, sort, filters, search). */
  onQueryChange?: (query: DataTableQuery) => void;
  /** Page size options and virtualization; `false` shows every row without a pager. */
  pagination?: false | DataTablePagination;
  /**
   * The always-visible filter bar above the table; `true` by default. An object adds one-click
   * `quickFilters`, `saved` filters and restricts the offered `fields` to column ids. `false` hides the bar.
   */
  filterBar?: DataTableEngineProps<T>['filterBar'];
  /** Extra actions rendered after the FilterBar, on the same row when there is room. */
  filterBarEnd?: ReactNode;
  /** Row selection mode: `none` (default), `single` or `multiple`. */
  selection?: 'none' | 'single' | 'multiple';
  /** Ids of the selected rows (controlled). */
  selected?: string[];
  /** Ids selected on first render when uncontrolled. */
  defaultSelected?: string[];
  /** Called with the ids of the selected rows after every change. */
  onSelect?: (ids: string[]) => void;
  expansion?: DataTableExpansion<T>;
  /** `table` (default), `grid` (APG keyboard grid), `cell-edit` (grid with inline editing) or `row-edit` (edits one row at a time). */
  interaction?: 'table' | 'grid' | 'cell-edit' | 'row-edit';
  onOpen?: (row: T) => void;
  onCellEdit?: (change: DataTableEditChange<T>) => void;
  /** Called when a row edit is saved with the values of every editable column. */
  onRowEdit?: (change: DataTableRowEditChange<T>) => void | Promise<unknown>;
  /** Several sort levels: Shift+click adds a level (see the Sort by popover). Default false. */
  multiSort?: boolean;
  /** Shows the column menu (visibility and order) and its tools. */
  columnMenu?: boolean | { reorder?: boolean; hide?: boolean };
  actions?: DataTableActions<T>;
  states?: DataTableStates;
  /**
   * Keeps the view across visits. A string is a storage key: the uncontrolled sort, page size, filters
   * and search text are saved in localStorage. `{ key, storage: 'url' }` keeps page, page size, sort,
   * filters and search in the address instead (parameters `<key>.page`, `.size`, `.sort`, `.q`, `.f.<column>`),
   * so the view can be shared; it replaces the history entry and never reloads.
   */
  persist?: string | { key: string; storage?: 'local' | 'url' };
  texts?: DataTableTexts;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Layout to render: responsive `auto` (default), forced `table`, compact `list` or `cards`. */
  view?: DataTableEngineProps<T>['view'];
  /** Fills the height of the container (give the parent a height): the rows scroll inside and the header stays visible. */
  fill?: boolean;
  /** Handle with `reload`, `setQuery` and `getQuery`. */
  ref?: Ref<DataTableHandle>;
  /** Per-instance shortcut keys by action (`selectAll`, `export`, `focusSearch`, `toggleDensity`); `false` disables one. */
  shortcuts?: ComponentShortcutsProp;
};

const BASE_QUERY: DataTableQuery = {
  page: 1,
  pageSize: 10,
  sort: null,
  sorts: [],
  filters: {},
  globalFilter: ''
};

const isSortLevel = (value: unknown): value is DataTableSort =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as DataTableSort).columnId === 'string' &&
  ((value as DataTableSort).direction === 'asc' || (value as DataTableSort).direction === 'desc');

/** Keeps `sort` (the first level) and `sorts` in step: a patch that sets either one drives both. */
function syncSorts(patch: Partial<DataTableQuery>): Partial<DataTableQuery> {
  if (patch.sorts !== undefined) return { ...patch, sort: patch.sorts[0] ?? null };
  if (patch.sort !== undefined) return { ...patch, sorts: patch.sort ? [patch.sort] : [] };
  return patch;
}

const STORAGE_PREFIX = 'fkc:datatable:';

type MenuTexts = DataTableColumnMenuTexts &
  Required<Pick<DataTableTexts, 'columnMoved' | 'columnHidden' | 'columnShown'>>;

/** Address parameters to a partial query (unknown or malformed values are ignored). */
function queryFromUrl(params: Record<string, string> | null): Partial<DataTableQuery> | null {
  if (!params) return null;
  const query: Partial<DataTableQuery> = {};
  const page = Number(params['page']);
  if (Number.isInteger(page) && page > 0) query.page = page;
  const size = Number(params['size']);
  if (Number.isInteger(size) && size > 0) query.pageSize = size;
  const sorts: DataTableSort[] = [];
  for (const part of (params['sort'] ?? '').split(',')) {
    const sort = /^(.+):(asc|desc)$/.exec(part);
    if (sort) sorts.push({ columnId: sort[1]!, direction: sort[2] as 'asc' | 'desc' });
  }
  if (sorts.length > 0) {
    query.sorts = sorts;
    query.sort = sorts[0]!;
  }
  if (params['q'] !== undefined) query.globalFilter = params['q'];
  const filters: Record<string, string> = {};
  for (const [name, value] of Object.entries(params)) if (name.startsWith('f.')) filters[name.slice(2)] = value;
  if (Object.keys(filters).length > 0) query.filters = filters;
  return query;
}

/** A query to address parameters; defaults are left out so the address stays short. */
function queryToUrl(query: DataTableQuery): Record<string, string | undefined> {
  const values: Record<string, string | undefined> = {
    page: query.page > 1 ? String(query.page) : undefined,
    size: query.pageSize !== BASE_QUERY.pageSize ? String(query.pageSize) : undefined,
    sort: query.sorts.length
      ? query.sorts.map((sort) => `${sort.columnId}:${sort.direction}`).join(',')
      : undefined,
    q: query.globalFilter || undefined
  };
  for (const [column, value] of Object.entries(query.filters)) if (value) values[`f.${column}`] = value;
  return values;
}

export function DataTable<T>(inputProps: DataTableProps<T>) {
  const props = useDefaults('DataTable', inputProps);
  const part = useParts<DataTablePart>('data-table', props);
  const {
    columns,
    getRowId,
    caption,
    data,
    query: controlledQuery,
    defaultQuery,
    onQueryChange,
    pagination,
    filterBar,
    filterBarEnd,
    selection = 'none',
    selected,
    defaultSelected,
    onSelect,
    expansion,
    interaction = 'table',
    onOpen,
    onCellEdit,
    onRowEdit,
    columnMenu,
    multiSort,
    actions,
    states,
    persist,
    texts,
    color,
    background,
    // Consumed by useParts; mapped onto the engine's parts below.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    view,
    fill,
    ref,
    shortcuts,
    ...rest
  } = props;
  const loader = typeof data === 'function' ? data : null;

  // Query ------------------------------------------------------------------------------------
  const [innerQuery, setInnerQuery] = useState<DataTableQuery>(() => ({
    ...BASE_QUERY,
    ...syncSorts(defaultQuery ?? {}),
    filters: defaultQuery?.filters ?? {}
  }));
  const query = useMemo<DataTableQuery>(
    () => ({ ...innerQuery, ...syncSorts(controlledQuery ?? {}) }),
    [innerQuery, controlledQuery]
  );
  const queryRef = useRef(query);
  queryRef.current = query;
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;
  // The changes of one event, merged and emitted once. A render between the change and the emit
  // resets queryRef to a controlled query that has not caught up yet, so the emit uses this copy.
  const pendingRef = useRef<DataTableQuery | null>(null);

  const setQuery = useCallback((change: Partial<DataTableQuery>, silent = false) => {
    const patch = syncSorts(change);
    const next = { ...(pendingRef.current ?? queryRef.current), ...patch };
    queryRef.current = next;
    setInnerQuery((previous) => ({ ...previous, ...patch }));
    // Restoring a saved query is not a user action: it does not call onQueryChange (spec rule 21).
    if (silent) return;
    // One event can report several fields (a sort change also resets the page): emit once.
    const scheduled = pendingRef.current !== null;
    pendingRef.current = next;
    if (!scheduled) {
      queueMicrotask(() => {
        const emitted = pendingRef.current;
        pendingRef.current = null;
        if (emitted) onQueryChangeRef.current?.(emitted);
      });
    }
  }, []);

  // The engine reports one field at a time (and resets the page after a filter change). Each field
  // is merged into the latest query, so the calls of one event add up instead of overwriting.
  const patch = useCallback((change: Partial<DataTableQuery>) => setQuery(change), [setQuery]);

  // Column menu: order and hidden ids live here; the engine only receives the resulting columns.
  const { texts: ctxTexts } = useForgeKC();
  const tr = textFor(texts, ctxTexts, DEFAULT_MENU_TEXTS);
  const requestFailedText = tr('requestFailed');
  const columnMenuConfig =
    columnMenu === true
      ? { reorder: true, hide: true }
      : columnMenu
        ? { reorder: columnMenu.reorder ?? true, hide: columnMenu.hide ?? true }
        : null;
  const menuTexts = useMemo(
    () =>
      Object.fromEntries(
        (['columns', 'moveLeft', 'moveRight', 'columnMoved', 'columnHidden', 'columnShown', 'filterBy'] as const).map(
          (key) => [key === 'filterBy' ? 'filter' : key, tr(key)]
        )
      ) as unknown as MenuTexts,
    [tr]
  );
  const [columnOrder, setColumnOrder] = useState<string[]>(() => columns.map((column) => column.id));
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [filterRequest, setFilterRequest] = useState<DataTableFilterRequest | null>(null);
  const order = useMemo(() => {
    const ids = columns.map((column) => column.id);
    const known = columnOrder.filter((id) => ids.includes(id));
    return [...known, ...ids.filter((id) => !known.includes(id))];
  }, [columns, columnOrder]);
  const hiddenIds = useMemo(() => {
    const valid = hiddenColumns.filter((id) => order.includes(id));
    if (valid.length === order.length && order.length) {
      const first = order[0]!;
      return valid.filter((id) => id !== first);
    }
    return valid;
  }, [hiddenColumns, order]);
  const columnsById = useMemo(() => new Map(columns.map((column) => [column.id, column])), [columns]);
  const orderedColumns = useMemo(
    () =>
      order
        .map((id) => columnsById.get(id))
        .filter((column): column is DataTableColumn<T> => column !== undefined),
    [order, columnsById]
  );
  const filterBarFields = typeof filterBar === 'object' ? filterBar.fields : undefined;
  const filterColumnIds = useMemo(
    () =>
      filterBar === false
        ? []
        : orderedColumns
            .filter(
              (column) =>
                column.filterable !== false &&
                (!filterBarFields || filterBarFields.includes(column.id))
            )
            .map((column) => column.id),
    [filterBar, filterBarFields, orderedColumns]
  );

  // persist: restore after mount (server and client first renders match), then save on change.
  // Only fields that are not controlled are stored.
  const persistKey = typeof persist === 'string' ? persist : persist?.key;
  const inUrl = typeof persist === 'object' && persist.storage === 'url';
  const [persistReady, setPersistReady] = useState(!persistKey);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const resizeColumn = useCallback((columnId: string, width: number | null) => {
    setWidths((previous) => {
      if (width === null) {
        if (!(columnId in previous)) return previous;
        const next = { ...previous };
        delete next[columnId];
        return next;
      }
      return { ...previous, [columnId]: width };
    });
  }, []);
  const resolvedColumns = useMemo(
    () =>
      orderedColumns
        .filter((column) => !hiddenIds.includes(column.id))
        .map((column) =>
          widths[column.id] === undefined ? column : { ...column, width: `${widths[column.id]}px` }
        ),
    [orderedColumns, hiddenIds, widths]
  );
  useEffect(() => {
    if (!persistKey) return;
    try {
      const raw = inUrl ? null : window.localStorage.getItem(`${STORAGE_PREFIX}${persistKey}`);
      const saved = (
        inUrl
          ? queryFromUrl(readUrlState(persistKey))
          : raw
            ? (JSON.parse(raw) as Partial<DataTableQuery> & {
                widths?: Record<string, unknown>;
                order?: unknown;
                hidden?: unknown;
              })
            : null
      ) as (Partial<DataTableQuery> & {
        widths?: Record<string, unknown>;
        order?: unknown;
        hidden?: unknown;
      }) | null;
      if (saved && typeof saved === 'object') {
        const next: Partial<DataTableQuery> = {};
        if (!inUrl && saved.widths && typeof saved.widths === 'object') {
          const restored: Record<string, number> = {};
          for (const [columnId, width] of Object.entries(saved.widths)) {
            if (typeof width === 'number' && Number.isFinite(width) && width > 0)
              restored[columnId] = width;
          }
          setWidths(restored);
        }
        if (columnMenuConfig && !inUrl) {
          const ids = columns.map((column) => column.id);
          if (Array.isArray(saved.order)) {
            const restored = saved.order.filter(
              (id): id is string => typeof id === 'string' && ids.includes(id)
            );
            if (restored.length > 0) setColumnOrder(restored);
          }
          if (Array.isArray(saved.hidden)) {
            setHiddenColumns(
              saved.hidden.filter((id): id is string => typeof id === 'string' && ids.includes(id))
            );
          }
        }
        const sortsControlled = controlledQuery?.sort !== undefined || controlledQuery?.sorts !== undefined;
        if (!sortsControlled) {
          if (Array.isArray(saved.sorts)) next.sorts = saved.sorts.filter(isSortLevel);
          else if (saved.sort !== undefined) next.sort = saved.sort;
        }
        if (
          controlledQuery?.pageSize === undefined &&
          typeof saved.pageSize === 'number' &&
          saved.pageSize > 0
        )
          next.pageSize = saved.pageSize;
        if (controlledQuery?.filters === undefined && saved.filters && typeof saved.filters === 'object')
          next.filters = saved.filters;
        if (controlledQuery?.globalFilter === undefined && typeof saved.globalFilter === 'string')
          next.globalFilter = saved.globalFilter;
        if (inUrl && controlledQuery?.page === undefined && typeof saved.page === 'number') next.page = saved.page;
        if (Object.keys(next).length > 0) setQuery({ page: 1, ...next }, true);
      }
    } catch {
      /* unreadable or corrupt storage: start from the defaults */
    }
    setPersistReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restores once per storage key; later queries belong to the reader
  }, [persistKey]);

  useEffect(() => {
    if (!persistKey || !persistReady) return;
    if (inUrl) {
      writeUrlState(persistKey, queryToUrl(query));
      return;
    }
    try {
      window.localStorage.setItem(
        `${STORAGE_PREFIX}${persistKey}`,
        JSON.stringify({
          sort: query.sort,
          sorts: query.sorts,
          pageSize: query.pageSize,
          filters: query.filters,
          globalFilter: query.globalFilter,
          widths,
          order,
          hidden: hiddenIds
        })
      );
    } catch {
      /* storage unavailable or full: persistence is best effort */
    }
  }, [persistKey, inUrl, persistReady, query, widths, order, hiddenIds]);

  // Loader -----------------------------------------------------------------------------------
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const [remote, setRemote] = useState<{ rows: T[]; total: number }>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(Boolean(loader));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const seen = useRef(new Map<string, T>());
  const cursors = useRef(new Map<number, string>());
  const [hasNext, setHasNext] = useState<boolean | undefined>(undefined);
  const lastFilterKey = useRef<string | null>(null);
  const cursorShape = useRef('');
  const filterKey = JSON.stringify([query.filters, query.globalFilter]);
  const sortKey = JSON.stringify(query.sorts);
  const hasLoader = Boolean(loader);

  useEffect(() => {
    const load = loaderRef.current;
    if (!load || !persistReady) return;
    // Typing in a filter waits briefly so each keystroke does not start a request.
    const delay = lastFilterKey.current !== null && lastFilterKey.current !== filterKey ? 250 : 0;
    // A cursor belongs to one sort, filter and page size: any change of them starts again from the first page.
    const shape = `${filterKey}|${sortKey}|${queryRef.current.pageSize}`;
    if (cursorShape.current !== shape) {
      cursorShape.current = shape;
      cursors.current.clear();
    }
    lastFilterKey.current = filterKey;
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      const requested = queryRef.current;
      const cursor = requested.page > 1 ? cursors.current.get(requested.page) : undefined;
      // Called inside a promise, so a loader that throws, or resolves to something else, also ends in the error state.
      new Promise<DataTablePage<T>>((resolve) =>
        resolve(load(cursor === undefined ? requested : { ...requested, cursor }, { signal: controller.signal }))
      )
        .then((result) => (Array.isArray(result?.rows) ? result : Promise.reject(null)))
        .then(
        (result) => {
          if (controller.signal.aborted) return;
          for (const row of result.rows) seen.current.set(getRowId(row), row);
          if (result.nextCursor !== undefined) {
            if (result.nextCursor === null) cursors.current.delete(requested.page + 1);
            else cursors.current.set(requested.page + 1, result.nextCursor);
            setHasNext(result.nextCursor !== null);
            const before = (requested.page - 1) * requested.pageSize;
            setRemote({
              rows: result.rows,
              total: result.nextCursor === null ? before + result.rows.length : before + requested.pageSize + 1
            });
          } else {
            setHasNext(undefined);
            setRemote({ rows: result.rows, total: result.total ?? result.rows.length });
          }
          setLoadError(null);
          setLoading(false);
        },
        (error: unknown) => {
          if (controller.signal.aborted) return;
          setLoadError(messageOf(error, requestFailedText));
          setLoading(false);
        }
      );
    }, delay);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sortKey and filterKey stand for the query objects; the loader may be a new function on every render
  }, [hasLoader, persistReady, query.page, query.pageSize, sortKey, filterKey, reloadToken]);

  const reload = useCallback(() => {
    if (loaderRef.current) setReloadToken((token) => token + 1);
  }, []);

  useImperativeHandle(ref, () => ({ reload, setQuery, getQuery: () => queryRef.current }), [
    reload,
    setQuery
  ]);

  // Selection and expansion --------------------------------------------------------------------
  const [innerSelected, setInnerSelected] = useState<string[]>(defaultSelected ?? []);
  const selectedIds = selected ?? innerSelected;
  const [innerExpanded, setInnerExpanded] = useState<string[]>(expansion?.defaultValue ?? []);
  const expandedIds = expansion?.value ?? innerExpanded;
  const clearSelection = useCallback(() => {
    setInnerSelected([]);
    onSelect?.([]);
  }, [onSelect]);

  // Column menu ------------------------------------------------------------------------------
  const columnName = (columnId: string) => {
    const column = columnsById.get(columnId);
    return column ? labelOf(column) : columnId;
  };
  const moveColumn = useCallback(
    (columnId: string, direction: 'left' | 'right') => {
      const index = order.indexOf(columnId);
      if (index < 0) return;
      const hiddenSet = new Set(hiddenIds);
      const step = direction === 'left' ? -1 : 1;
      let target = index + step;
      // A visible column steps over hidden neighbours, so the order is the visible order.
      if (!hiddenSet.has(columnId)) {
        while (target !== -1 && target !== order.length && hiddenSet.has(order[target]!)) {
          target += step;
        }
      }
      if (target === -1 || target === order.length) return;
      const next = [...order];
      const current = next[index]!;
      next[index] = next[target]!;
      next[target] = current;
      setColumnOrder(next);
      const visiblePosition = next.filter((id) => !hiddenSet.has(id)).indexOf(columnId) + 1;
      const position = hiddenSet.has(columnId) ? next.indexOf(columnId) + 1 : visiblePosition;
      setAnnouncement(
        fillTemplate(menuTexts.columnMoved, {
          name: columnName(columnId),
          position: String(position)
        })
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- columnName only reads columnsById
    [order, hiddenIds, columnsById, menuTexts]
  );
  const setColumnVisible = useCallback(
    (columnId: string, visible: boolean) => {
      if (visible) {
        setHiddenColumns((previous) => previous.filter((id) => id !== columnId));
        setAnnouncement(fillTemplate(menuTexts.columnShown, { name: columnName(columnId) }));
        return;
      }
      if (order.filter((id) => !hiddenIds.includes(id)).length <= 1) return;
      setHiddenColumns((previous) => [...previous.filter((id) => id !== columnId), columnId]);
      setAnnouncement(fillTemplate(menuTexts.columnHidden, { name: columnName(columnId) }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- columnName only reads columnsById
    [order, hiddenIds, columnsById, menuTexts]
  );

  // Actions -----------------------------------------------------------------------------------
  const [pending, setPending] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const context = (): DataTableActionContext => ({
    reload,
    query: queryRef.current,
    setQuery,
    selection: selectedIds,
    clearSelection
  });

  const execute = (
    action: ActionBase,
    call: () => void | Promise<unknown>,
    afterSuccess?: () => void
  ) => {
    const result = call();
    if (!isThenable(result)) {
      afterSuccess?.();
      if (action.reload !== false) reload();
      return;
    }
    setPending((ids) => [...ids, action.id]);
    result.then(
      () => {
        setPending((ids) => ids.filter((id) => id !== action.id));
        afterSuccess?.();
        if (action.reload !== false) reload();
      },
      (error: unknown) => {
        setPending((ids) => ids.filter((id) => id !== action.id));
        if (actions?.onError) actions.onError(error, action.id);
        else setActionError(messageOf(error, requestFailedText));
      }
    );
  };

  const rowActions: DataTableEngineRowAction<T>[] | undefined = actions?.row?.map((action) => ({
    id: action.id,
    label: action.label,
    danger: action.danger,
    confirm: action.confirm,
    disabled: action.disabled || pending.includes(action.id),
    onSelect: (row: T) => execute(action, () => action.run(row, context()))
  }));
  const bulkActions: DataTableEngineBulkAction[] | undefined = actions?.bulk?.map((action) => ({
    id: action.id,
    label: action.label,
    danger: action.danger,
    confirm: action.confirm,
    disabled: action.disabled || pending.includes(action.id),
    onSelect: (ids: string[]) => {
      const rows = ids
        .map((id) => seen.current.get(id) ?? (Array.isArray(data) ? data.find((row) => getRowId(row) === id) : undefined))
        .filter((row): row is T => row !== undefined);
      execute(action, () => action.run(rows, context()), clearSelection);
    }
  }));

  // Engine ------------------------------------------------------------------------------------
  const errorState: ReactNode =
    states?.error ?? (loadError ?? actionError) ?? undefined;
  const rows = loader ? remote.rows : (data as T[]);

  return (
    <DataTableEngine<T>
      columns={resolvedColumns}
      rows={rows}
      getRowId={getRowId}
      caption={caption}
      server={Boolean(loader)}
      total={loader ? remote.total : undefined}
      hasNext={loader ? hasNext : undefined}
      loading={Boolean(loader) && loading}
      error={errorState}
      onRetry={() => {
        setActionError(null);
        reload();
      }}
      sort={query.sort}
      sorts={query.sorts}
      onSortsChange={(sorts: DataTableSort[]) => patch({ sorts })}
      multiSort={multiSort}
      page={query.page}
      onPageChange={(page) => patch({ page })}
      pageSize={pagination === false ? Math.max(rows.length, 1) : query.pageSize}
      onPageSizeChange={(pageSize) => patch({ pageSize })}
      onColumnResize={resizeColumn}
      pageSizeOptions={pagination === false ? undefined : pagination?.sizes}
      virtual={pagination === false ? undefined : pagination?.virtual}
      globalFilter={query.globalFilter}
      onGlobalFilterChange={(globalFilter) => patch({ globalFilter })}
      filters={query.filters}
      onFiltersChange={(filters) => patch({ filters })}
      filterBar={filterBar}
      filterBarEnd={filterBarEnd}
      filterRequest={filterRequest}
      selection={selection}
      selectedRows={selectedIds}
      onSelectionChange={(ids) => {
        setInnerSelected(ids);
        onSelect?.(ids);
      }}
      grid={interaction === 'grid'}
      editing={
        interaction === 'cell-edit' ? 'cell' : interaction === 'row-edit' ? 'row' : 'none'
      }
      onOpen={onOpen}
      onCellEdit={onCellEdit}
      onRowEdit={onRowEdit}
      renderRowDetail={expansion?.render}
      expandedRows={expansion ? expandedIds : undefined}
      onExpandedChange={
        expansion
          ? (ids) => {
              setInnerExpanded(ids);
              expansion.onChange?.(ids);
            }
          : undefined
      }
      rowActions={rowActions}
      bulkActions={bulkActions}
      loadingMode={states?.loading}
      skeletonRows={states?.skeletonRows}
      emptyMessage={states?.empty}
      noResultsMessage={states?.noResults}
      texts={texts}
      part={part}
      color={color}
      background={background}
      unstyled={unstyled}
      tooltip={tooltip}
      shortcuts={shortcuts}
      {...rest}
      toolbarEnd={
        columnMenuConfig ? (
          <DataTableColumnMenu
            columns={orderedColumns}
            hidden={hiddenIds}
            reorder={columnMenuConfig.reorder}
            hide={columnMenuConfig.hide}
            filterColumns={filterColumnIds}
            onFilter={(columnId) =>
              setFilterRequest((previous) => ({
                columnId,
                request: (previous?.request ?? 0) + 1
              }))
            }
            texts={menuTexts}
            onVisibilityChange={setColumnVisible}
            onMove={moveColumn}
            part={part}
          />
        ) : undefined
      }
      announcement={announcement}
      view={view}
      fill={fill}
    />
  );
}

DataTable.displayName = 'DataTable';
