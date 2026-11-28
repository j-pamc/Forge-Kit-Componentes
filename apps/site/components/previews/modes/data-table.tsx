'use client';

import { useState } from 'react';
import { Badge, DataTable, type DataTableColumn, type QuickFilter } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

type Task = {
  id: string;
  title: string;
  owner: string;
  team: 'Platform' | 'Growth' | 'Design';
  status: 'Todo' | 'In progress' | 'Review' | 'Done';
  priority: 1 | 2 | 3;
  points: number;
};

const OWNERS = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson', 'Linus Torvalds'];
const TEAMS: Task['team'][] = ['Platform', 'Growth', 'Design'];
const STATUSES: Task['status'][] = ['Todo', 'In progress', 'Review', 'Done'];
const TITLES = [
  'Polish search filters',
  'Ship the billing page',
  'Audit colour contrast',
  'Migrate the auth flow',
  'Write the release notes',
  'Fix the export rounding',
  'Design the empty states',
  'Load test the API',
  'Review the onboarding copy',
  'Archive old projects',
  'Tune the cache headers',
  'Add keyboard shortcuts'
];

const tasks: Task[] = TITLES.map((title, index) => ({
  id: `task-${index + 1}`,
  title,
  owner: OWNERS[index % OWNERS.length]!,
  team: TEAMS[index % TEAMS.length]!,
  status: STATUSES[index % STATUSES.length]!,
  priority: ((index % 3) + 1) as Task['priority'],
  points: [1, 2, 3, 5, 8][index % 5]!
}));

const many: Task[] = Array.from({ length: 400 }, (_, index) => ({
  ...tasks[index % tasks.length]!,
  id: `row-${index + 1}`,
  title: `${tasks[index % tasks.length]!.title} #${index + 1}`
}));

const PRIORITY = { 1: 'High', 2: 'Medium', 3: 'Low' } as const;
const tone = (status: Task['status']) =>
  status === 'Done' ? 'success' : status === 'Review' ? 'warning' : status === 'In progress' ? 'info' : 'neutral';

const columns: DataTableColumn<Task>[] = [
  { id: 'title', header: 'Task', cell: (row) => row.title, sortable: true, sortValue: (row) => row.title, width: '14rem', priority: 1 },
  { id: 'owner', header: 'Owner', cell: (row) => row.owner, sortable: true, sortValue: (row) => row.owner, width: '10rem', priority: 2 },
  {
    id: 'team',
    header: 'Team',
    cell: (row) => row.team,
    sortable: true,
    sortValue: (row) => row.team,
    filterable: true,
    filterType: 'select',
    options: TEAMS.map((team) => ({ value: team, label: team })),
    priority: 3
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => <Badge variant={tone(row.status)}>{row.status}</Badge>,
    sortable: true,
    sortValue: (row) => STATUSES.indexOf(row.status),
    filterable: true,
    filterType: 'select',
    options: STATUSES.map((status) => ({ value: status, label: status })),
    priority: 2
  },
  {
    id: 'priority',
    header: 'Priority',
    cell: (row) => PRIORITY[row.priority],
    sortable: true,
    sortValue: (row) => row.priority,
    priority: 4
  },
  { id: 'points', header: 'Points', cell: (row) => row.points, sortable: true, sortValue: (row) => row.points, align: 'end', priority: 5 }
];

const quickFilters: QuickFilter[] = [
  { label: 'Platform team', state: { search: '', filters: [{ field: 'team', operator: 'is', value: 'Platform' }] } },
  { label: 'In review', state: { search: '', filters: [{ field: 'status', operator: 'is', value: 'Review' }] } }
];

const id = (row: Task) => row.id;

function EditingTable() {
  const [rows, setRows] = useState(tasks);
  const editable = columns.map((column) =>
    column.id === 'title' || column.id === 'owner'
      ? { ...column, editable: true, editValue: (row: Task) => (column.id === 'title' ? row.title : row.owner) }
      : column
  );
  return (
    <DataTable
      caption="Sprint tasks"
      columns={editable}
      data={rows}
      getRowId={id}
      interaction="cell-edit"
      onCellEdit={({ rowId, columnId, value }) =>
        setRows((current) => current.map((row) => (row.id === rowId ? { ...row, [columnId]: value } : row)))
      }
    />
  );
}

/** One live table per DataTable section of the docs page, chosen by the mode id. */
export default function DataTableModePreview({ mode }: ModePreviewProps) {
  const table = (() => {
    switch (mode.id) {
      case 'multi-sort':
        return (
          <DataTable
            caption="Sprint tasks"
            columns={columns}
            data={tasks}
            getRowId={id}
            multiSort
            defaultQuery={{ sorts: [{ columnId: 'status', direction: 'asc' }, { columnId: 'points', direction: 'desc' }] }}
          />
        );
      case 'filters':
        return <DataTable caption="Sprint tasks" columns={columns} data={tasks} getRowId={id} filterBar={{ quickFilters }} />;
      case 'selection':
        return (
          <DataTable
            caption="Sprint tasks"
            columns={columns}
            data={tasks}
            getRowId={id}
            selection="multiple"
            actions={{
              row: [{ id: 'open', label: 'Open', run: () => {} }],
              bulk: [
                { id: 'done', label: 'Mark done', run: () => {} },
                { id: 'archive', label: 'Archive', danger: true, run: () => {} }
              ]
            }}
          />
        );
      case 'pagination':
        return (
          <DataTable
            caption="All tasks"
            columns={columns}
            data={many.slice(0, 60)}
            getRowId={id}
            pagination={{ sizes: [10, 25, 50] }}
          />
        );
      case 'editing':
        return <EditingTable />;
      case 'expansion':
        return (
          <DataTable
            caption="Sprint tasks"
            columns={columns}
            data={tasks}
            getRowId={id}
            expansion={{
              render: (row) => (
                <p>
                  {row.title} is owned by {row.owner} on the {row.team} team, estimated at {row.points} points.
                </p>
              )
            }}
          />
        );
      case 'virtual':
        return (
          <DataTable
            caption="400 tasks"
            columns={columns}
            data={many}
            getRowId={id}
            defaultQuery={{ pageSize: 400 }}
            pagination={{ sizes: [400], virtual: true }}
          />
        );
      case 'empty':
        return <DataTable caption="Sprint tasks" columns={columns} data={[] as Task[]} getRowId={id} />;
      case 'loading':
        return (
          <DataTable
            caption="Sprint tasks"
            columns={columns}
            data={() => new Promise<{ rows: Task[] }>(() => {})}
            getRowId={id}
            states={{ loading: 'skeleton', skeletonRows: 4 }}
          />
        );
      case 'error':
        return (
          <DataTable
            caption="Sprint tasks"
            columns={columns}
            data={() => Promise.reject(new Error('The server did not answer.'))}
            getRowId={id}
          />
        );
      default:
        return <DataTable caption="Sprint tasks" columns={columns} data={tasks} getRowId={id} />;
    }
  })();
  return <Preview name="data-table">{table}</Preview>;
}
