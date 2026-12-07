/**
 * The data a hand-written snippet refers to (`columns`, `tasks`, `items`…). A snippet reads best
 * when it only shows the props it is about, so the definitions live here and the page offers them
 * in a "Data used" disclosure next to the TSX.
 */
export interface ExampleDatum {
  /** Identifier as it appears in the snippet. */
  id: string;
  /** Source that declares it. */
  code: string;
}

const taskType = `type Task = {
  id: string;
  title: string;
  owner: string;
  team: 'Platform' | 'Growth' | 'Design';
  status: 'Todo' | 'In progress' | 'Review' | 'Done';
  points: number;
};`;

const dataTable: ExampleDatum[] = [
  {
    id: 'tasks',
    code: `${taskType}

const tasks: Task[] = [
  { id: 'task-1', title: 'Polish search filters', owner: 'Ada Lovelace', team: 'Platform', status: 'Todo', points: 3 },
  { id: 'task-2', title: 'Ship the billing page', owner: 'Grace Hopper', team: 'Growth', status: 'In progress', points: 8 },
  { id: 'task-3', title: 'Audit colour contrast', owner: 'Alan Turing', team: 'Design', status: 'Review', points: 2 }
];`
  },
  {
    id: 'rows',
    code: `// Same shape as \`tasks\`; editing writes back through onCellEdit.
const rows: Task[] = tasks;`
  },
  {
    id: 'columns',
    code: `import type { DataTableColumn } from '@forgekc/react';

const columns: DataTableColumn<Task>[] = [
  { id: 'title', header: 'Task', cell: (row) => row.title, sortable: true, sortValue: (row) => row.title },
  { id: 'owner', header: 'Owner', cell: (row) => row.owner, sortable: true, sortValue: (row) => row.owner },
  {
    id: 'team',
    header: 'Team',
    cell: (row) => row.team,
    filterable: true,
    filterType: 'select',
    options: ['Platform', 'Growth', 'Design'].map((team) => ({ value: team, label: team }))
  },
  { id: 'status', header: 'Status', cell: (row) => row.status, sortable: true, sortValue: (row) => row.status },
  { id: 'points', header: 'Points', cell: (row) => row.points, sortable: true, sortValue: (row) => row.points, align: 'end' }
];`
  },
  {
    id: 'quickFilters',
    code: `import type { QuickFilter } from '@forgekc/react';

const quickFilters: QuickFilter[] = [
  { id: 'platform', label: 'Platform team', filters: { team: 'Platform' } },
  { id: 'review', label: 'In review', filters: { status: 'Review' } }
];`
  },
  { id: 'markDone', code: `const markDone = async (rows: Task[]) => api.complete(rows.map((row) => row.id));` },
  {
    id: 'loadTasks',
    code: `// A function as \`data\` loads one page at a time; the table owns loading, empty and error state.
const loadTasks: DataTableLoader<Task> = async (query, { signal }) => {
  const params = new URLSearchParams({ page: String(query.page), size: String(query.pageSize) });
  const response = await fetch(\`/api/tasks?\${params}\`, { signal });
  if (!response.ok) throw new Error(response.statusText); // shows the error state
  const { items, total } = await response.json();
  return { rows: items as Task[], total };
};`
  }
];

const gantt: ExampleDatum[] = [
  {
    id: 'tasks',
    code: `import type { GanttTask } from '@forgekc/react/planning';

const tasks: GanttTask[] = [
  { id: 'design', name: 'Design', start: '2026-11-02', end: '2026-11-13', group: 'Discovery', progress: 100 },
  { id: 'build', name: 'Build', start: '2026-11-16', end: '2026-12-04', group: 'Delivery', progress: 40, dependsOn: ['design'], assignee: 'Ada Lovelace', href: '/projects/build' },
  { id: 'launch', name: 'Launch', start: '2026-12-07', end: '2026-12-07', milestone: true, dependsOn: ['build'] }
];`
  },
  { id: 'addLink', code: `const addLink = (from: string, to: string) => save({ from, to });` },
  { id: 'holidays', code: `const holidays = ['2026-12-25', '2026-12-26'];` }
];

const registry: Record<string, ExampleDatum[]> = {
  DataTable: dataTable,
  Gantt: gantt,
  DatePicker: [
    {
      id: 'presets',
      code: `import type { DateRangePreset } from '@forgekc/react';

const presets: DateRangePreset[] = [
  { label: 'This sprint', value: { start: '2026-12-01', end: '2026-12-14' } },
  { label: 'Next sprint', value: { start: '2026-12-15', end: '2026-12-28' } }
];`
    }
  ],
  Select: [
    {
      id: 'people',
      code: `const ada = { value: 'ada', label: 'Ada Lovelace' };
const people = [ada, { value: 'grace', label: 'Grace Hopper' }, { value: 'alan', label: 'Alan Turing' }];`
    },
    { id: 'tags', code: `const tags = [{ value: 'bug', label: 'Bug' }, { value: 'feature', label: 'Feature' }];` }
  ],
  Menu: [
    {
      id: 'items',
      code: `import type { MenuItem } from '@forgekc/react';

const items: MenuItem[] = [
  { id: 'rename', label: 'Rename', onSelect: () => rename() },
  { id: 'duplicate', label: 'Duplicate', onSelect: () => duplicate() },
  { type: 'separator' },
  { id: 'delete', label: 'Delete', variant: 'danger', onSelect: () => remove() }
];`
    }
  ],
  ListGroup: [
    {
      id: 'items',
      code: `const items = [
  { id: 'a', label: 'Fix the export rounding' },
  { id: 'b', label: 'Ship the billing page' },
  { id: 'c', label: 'Audit colour contrast' }
];`
    },
    {
      id: 'steps',
      code: `const steps = [
  { id: 'freeze', label: 'Freeze the branch' },
  { id: 'qa', label: 'Run the regression suite' },
  { id: 'ship', label: 'Publish the release' }
];`
    }
  ],
  Tabs: [
    {
      id: 'files',
      code: `const files = [
  { id: 'index', label: 'index.tsx', content: <Editor file="index.tsx" /> },
  { id: 'styles', label: 'styles.css', content: <Editor file="styles.css" /> }
];`
    }
  ],
  Hierarchy: [
    {
      id: 'root',
      code: `import type { HierarchyNode } from '@forgekc/react/diagrams';

const root: HierarchyNode = {
  id: 'ceo',
  label: 'Ada Lovelace',
  role: 'CEO',
  children: [
    { id: 'cto', label: 'Alan Turing', role: 'CTO' },
    { id: 'cfo', label: 'Grace Hopper', role: 'CFO' }
  ]
};`
    }
  ],
  Checkbox: [
    {
      id: 'channels',
      code: `const channels = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'push', label: 'Push' }
];`
    }
  ],
  Carousel: [
    {
      id: 'slides',
      code: `const slides = [
  { id: 'one', src: '/images/one.jpg', alt: 'The dashboard in light mode' },
  { id: 'two', src: '/images/two.jpg', alt: 'The dashboard in dark mode' }
];`
    }
  ],
  Charts: [
    {
      id: 'data',
      code: `const data = [
  { index: 'Mon', value: 120 },
  { index: 'Tue', value: 180 },
  { index: 'Wed', value: 150 }
];`
    }
  ]
};

/** Definitions the snippet uses, in registry order; empty when it declares or needs nothing. */
export function dataFor(component: string, snippet: string): ExampleDatum[] {
  return (registry[component] ?? []).filter((datum) => {
    if (new RegExp(`(?:const|let|function)\\s+${datum.id}\\b`).test(snippet)) return false;
    return new RegExp(`(?<![\\w.'"])${datum.id}(?![\\w'":])`).test(snippet);
  });
}
