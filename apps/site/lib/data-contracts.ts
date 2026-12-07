/**
 * How a component receives its data: the shape of the rows it expects and, when it can ask for them,
 * the exact signature of the function it calls. Shown as the "Data" chapter of a component's API.
 */
export interface DataContract {
  /** One sentence: what `data`-like prop feeds the component. */
  summary: string;
  /** The ways to pass the data, each with a short explanation and a snippet. */
  blocks: Array<{ title: string; text: string; code: string }>;
}

const dataTable: DataContract = {
  summary:
    'DataTable takes `data` as an array it sorts, filters and pages in memory, or as a loader: a function you write that receives the current query and returns one page. Use a loader when the rows live on a server.',
  blocks: [
    {
      title: '1. An array',
      text: 'Pass every row. Sorting, filters and paging happen in the browser. `getRowId` must return a stable, unique id.',
      code: `<DataTable columns={columns} data={tasks} getRowId={(row) => row.id} />`
    },
    {
      title: '2. A loader: the signature',
      text: 'The table calls the loader on mount and whenever the page, sort, filters or search text change. It passes an `AbortSignal` that aborts when a newer query replaces the request: hand it to `fetch`. Throw (or reject) to show the error state with a retry button.',
      code: `type DataTableLoader<T> = (
  query: DataTableQuery,
  context: { signal: AbortSignal }
) => Promise<DataTablePage<T>>;

interface DataTableQuery {
  page: number; // starts at 1
  pageSize: number;
  sort: { columnId: string; direction: 'asc' | 'desc' } | null; // same as sorts[0]
  sorts: Array<{ columnId: string; direction: 'asc' | 'desc' }>; // priority order
  filters: Record<string, string>; // columnId -> 'value' or 'operator:value'
  globalFilter: string; // the search box
  cursor?: string; // cursor paging only: the previous page's nextCursor
}

interface DataTablePage<T> {
  rows: T[]; // the rows of this page only
  total?: number; // matching rows across all pages; defaults to rows.length
  nextCursor?: string | null; // set it to switch to Previous / Next paging
}`
    },
    {
      title: '3. A loader: a complete example',
      text: 'Translate the query into your API call and return `{ rows, total }`. Nothing else is needed: the table keeps the page, sort and filter state and shows loading, empty and error states itself.',
      code: `const loadTasks: DataTableLoader<Task> = async (query, { signal }) => {
  const params = new URLSearchParams({
    page: String(query.page),
    size: String(query.pageSize),
    q: query.globalFilter
  });
  for (const { columnId, direction } of query.sorts) params.append('sort', \`\${columnId}:\${direction}\`);
  for (const [columnId, value] of Object.entries(query.filters)) params.append(\`filter[\${columnId}]\`, value);

  const response = await fetch(\`/api/tasks?\${params}\`, { signal });
  if (!response.ok) throw new Error(response.statusText); // shows the error state
  const { items, total } = await response.json();
  return { rows: items as Task[], total };
};

<DataTable columns={columns} data={loadTasks} getRowId={(row) => row.id} />`
    },
    {
      title: '4. The filters string',
      text: 'Every filter value is a string. A bare value uses the column type\'s default operator; otherwise it is `operator:value`, with `|` between the parts of `between` and `in` (each part URL-encoded). Operators: is, is-not, contains, starts-with, gt, gte, lt, lte, between, in, empty, not-empty.',
      code: `{
  team: 'Platform',                       // is
  title: 'contains:billing',
  points: 'gte:5',
  status: 'in:Todo|Review',
  due: 'between:2026-12-01|2026-12-31',
  owner: 'empty:'
}`
    },
    {
      title: '5. Owning the query',
      text: 'To keep page, sort and filters in your own state or in the URL, control the query. `query` takes a partial object, `defaultQuery` seeds it, and `onQueryChange` receives the whole query after every change. `actions.reload` reruns the loader.',
      code: `const [query, setQuery] = useState<Partial<DataTableQuery>>({ pageSize: 25 });

<DataTable
  columns={columns}
  data={loadTasks}
  getRowId={(row) => row.id}
  query={query}
  onQueryChange={setQuery}
/>`
    }
  ]
};

const select: DataContract = {
  summary: 'Select takes `options` as an array, or asks for them while the user types through `onSearch`.',
  blocks: [
    {
      title: 'Options',
      text: '`value` is what you store; `label` is what is shown.',
      code: `type SelectOption = {
  value: string;
  label: string;
  description?: ReactNode;
  icon?: ReactNode;
  group?: string;
  disabled?: boolean;
  keywords?: string[]; // extra words the search matches
};

<Select label="Assignee" options={people} />`
    },
    {
      title: 'Searching on a server',
      text: 'With `editable` and `onSearch`, the function receives the typed text (after `debounce`, 300 ms by default, and `minChars`) and returns the matching options, sync or async. A newer search replaces an older one.',
      code: `onSearch: (query: string) => SelectOption[] | Promise<SelectOption[]>

<Select
  editable
  label="Assignee"
  placeholder="Search people"
  minChars={2}
  options={[]}
  onSearch={async (query) => {
    const response = await fetch(\`/api/people?q=\${encodeURIComponent(query)}\`);
    return (await response.json()) as SelectOption[];
  }}
/>`
    }
  ]
};

const gantt: DataContract = {
  summary: 'Gantt takes `tasks`, an array of bars. Dates are inclusive ISO days; dependencies point at other task ids.',
  blocks: [
    {
      title: 'Task',
      text: 'A task with equal `start` and `end`, or `milestone`, is drawn as a diamond. `href` is the link the Open action in the details popover goes to.',
      code: `interface GanttTask {
  id: string;
  name: string;
  start: string; // '2026-11-12'
  end: string; // '2026-11-20', inclusive
  group?: string; // consecutive tasks with the same group read as one block
  progress?: number; // 0 to 100
  dependsOn?: string[]; // ids of predecessor tasks
  milestone?: boolean;
  assignee?: string;
  color?: number | string;
  href?: string;
}`
    }
  ]
};

const kanban: DataContract = {
  summary: 'Kanban takes `columns` and `cards`; each card points at its column (and lane) by id.',
  blocks: [
    {
      title: 'Columns and cards',
      text: 'You own the data: `onMove` reports a move and you update `cards`. The card moves at once; if `onMove` returns a promise that rejects, it goes back to where it was.',
      code: `interface KanbanColumn { id: string; title: string; limit?: number; color?: string }

interface KanbanCard {
  id: string;
  columnId: string; // must match a column id
  laneId?: string; // when the board has lanes
  title: string;
  description?: string;
  labels?: string[];
  assignee?: string;
  dueDate?: string; // ISO date
  priority?: 'none' | 'low' | 'medium' | 'high' | 'urgent';
  href?: string;
}

onMove: (move: KanbanMove) => void | Promise<void>
// { cardId, fromColumnId, toColumnId, fromLaneId?, toLaneId?, index }`
    }
  ]
};

const scheduler: DataContract = {
  summary: 'Scheduler takes `events`, an array with local ISO date-times, and optional `resources` for the day view columns.',
  blocks: [
    {
      title: 'Event and resource',
      text: 'Dates are local (no time zone): `2026-11-12T09:00`. Moving or resizing calls `onMove` / `onResize`; creating on an empty slot calls `onCreate`.',
      code: `interface SchedulerEvent {
  id: string;
  title: string;
  start: string; // '2026-11-12T09:00'
  end: string; // '2026-11-12T10:00'
  resourceId?: string; // column in the day view
  color?: string;
  href?: string;
}

interface SchedulerResource { id: string; title: string }`
    }
  ]
};

export const dataContracts: Record<string, DataContract> = {
  DataTable: dataTable,
  Select: select,
  Gantt: gantt,
  Kanban: kanban,
  Scheduler: scheduler
};
