import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import { Badge } from './Badge';
import type { QuickFilter } from './FilterBar';
import {
  DataTable,
  type DataTableColumn,
  type DataTableHandle,
  type DataTableLoader
} from './DataTable';

const meta = {
  title: 'Data Displays/DataTable',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Semantic table. Give it `data` (an array, or a function that loads one page) and it keeps the page, sort, filters, loading and error state itself. Sorting, filters, selection, grid, cell editing, responsive cards, virtualization, actions that call your API and persistence are options.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Person = { id: string; name: string; age: number; status: 'active' | 'invited' };

const people: Person[] = [
  { id: 'ada', name: 'Ada Lovelace', age: 36, status: 'active' },
  { id: 'grace', name: 'Grace Hopper', age: 41, status: 'active' },
  { id: 'alan', name: 'Alan Turing', age: 31, status: 'invited' },
  { id: 'edsger', name: 'Edsger Dijkstra', age: 28, status: 'active' },
  { id: 'barbara', name: 'Barbara Liskov', age: 45, status: 'invited' }
];

const columns: DataTableColumn<Person>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: (row) => row.name,
    sortable: true,
    sortValue: (row) => row.name,
    priority: 1
  },
  {
    id: 'age',
    header: 'Age',
    cell: (row) => row.age,
    sortable: true,
    sortValue: (row) => row.age,
    align: 'end',
    priority: 4
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge variant={row.status === 'active' ? 'success' : 'warning'}>{row.status}</Badge>
    ),
    priority: 2
  }
];

const many: Person[] = Array.from({ length: 25 }, (_, index) => ({
  id: `person-${index + 1}`,
  name: `Person ${String(index + 1).padStart(2, '0')}`,
  age: 20 + index,
  status: 'active' as const
}));

export const Base: Story = {
  render: () => <DataTable columns={columns} data={people} getRowId={(row) => row.id} caption="People" />
};

export const SortedByAge: Story = {
  render: () => (
    <DataTable
      columns={columns}
      data={people}
      getRowId={(row) => row.id}
      caption="People"
      defaultQuery={{ sort: { columnId: 'age', direction: 'desc' } }}
    />
  )
};

const statusColumns: DataTableColumn<Person>[] = columns.map((column) =>
  column.id === 'status' ? { ...column, sortable: true, sortValue: (row) => row.status } : column
);

/** Shift+click adds a sort level; the popover edits the levels and each header shows its number. */
export const MultiSort: Story = {
  render: () => (
    <DataTable
      columns={statusColumns}
      data={people}
      getRowId={(row) => row.id}
      caption="People by status, then age"
      multiSort
      defaultQuery={{
        sorts: [
          { columnId: 'status', direction: 'asc' },
          { columnId: 'age', direction: 'desc' }
        ]
      }}
    />
  )
};

export const Paginated: Story = {
  render: () => (
    <DataTable
      columns={columns}
      data={many}
      getRowId={(row) => row.id}
      caption="People"
      defaultQuery={{ pageSize: 10 }}
      pagination={{ sizes: [10, 20, 50] }}
    />
  )
};

export const Empty: Story = {
  render: () => (
    <DataTable columns={columns} data={[] as Person[]} getRowId={(row) => row.id} caption="People" />
  )
};

/** A mock API: the table calls it for every page, sort and search, and aborts the previous call. */
const loadPeople: DataTableLoader<Person> = (query, { signal }) =>
  new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      const needle = query.globalFilter.trim().toLowerCase();
      const source = many
        .filter((row) => !needle || row.name.toLowerCase().includes(needle))
        .sort((a, b) => {
          if (!query.sort) return 0;
          const factor = query.sort.direction === 'asc' ? 1 : -1;
          return (
            String(a[query.sort.columnId as keyof Person]).localeCompare(
              String(b[query.sort.columnId as keyof Person])
            ) * factor
          );
        });
      resolve({
        rows: source.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
        total: source.length
      });
    }, 350);
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    });
  });

/** `data` is a function: there is no state to keep outside the table. */
export const ServerMode: Story = {
  render: () => (
    <DataTable
      caption="People (loaded from an API)"
      columns={columns}
      data={loadPeople}
      getRowId={(row) => row.id}
      pagination={{ sizes: [10, 20] }}
    />
  )
};

export const Loading: Story = {
  render: () => (
    <DataTable
      caption="People"
      columns={columns}
      data={() => new Promise<{ rows: Person[] }>(() => {})}
      getRowId={(row: Person) => row.id}
    />
  )
};

const filterColumns: DataTableColumn<Person>[] = [
  { ...columns[0]!, filterable: true },
  { ...columns[1]!, filterable: true },
  {
    ...columns[2]!,
    filterable: true,
    filterOptions: [
      { value: 'active', label: 'Active' },
      { value: 'invited', label: 'Invited' }
    ]
  }
];

/** Global search, per-column chips in the always-visible FilterBar and a saved preset. */
export const Filterable: Story = {
  render: () => (
    <DataTable
      columns={filterColumns}
      data={people}
      getRowId={(row) => row.id}
      caption="People"
      filtering={{
        saved: [{ id: 'active', name: 'Active only', filters: { status: 'active' } }]
      }}
    />
  )
};

type WorkItem = {
  id: string;
  name: string;
  team: string;
  status: 'Todo' | 'In progress' | 'Review' | 'Done';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  due: string;
  points: number;
  active: boolean;
};

const TEAMS = ['Platform', 'Design', 'Growth', 'Ops'];
const STATUSES: WorkItem['status'][] = ['Todo', 'In progress', 'Review', 'Done'];
const PRIORITIES: WorkItem['priority'][] = ['Low', 'Medium', 'High', 'Urgent'];
const ACTIONS = ['Review', 'Ship', 'Draft', 'Polish', 'Fix', 'Audit', 'Plan', 'Test', 'Document', 'Refine'];
const OBJECTS = [
  'onboarding flow',
  'billing export',
  'mobile navigation',
  'search filters',
  'API tokens',
  'empty states'
];
const DAY_MS = 24 * 60 * 60 * 1000;
const WORK_TODAY = new Date().toISOString().slice(0, 10);
const dayFromToday = (offset: number) =>
  new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10);

const workItems: WorkItem[] = Array.from({ length: 60 }, (_, index) => ({
  id: `work-${index + 1}`,
  name: `${ACTIONS[index % ACTIONS.length]} ${OBJECTS[Math.floor(index / ACTIONS.length)]}`,
  team: TEAMS[index % TEAMS.length]!,
  status: STATUSES[index % STATUSES.length]!,
  priority: PRIORITIES[index % PRIORITIES.length]!,
  due: dayFromToday((index % 25) - 12),
  points: [1, 2, 3, 5, 8][index % 5]!,
  active: index % 7 !== 0
}));

const workColumns: DataTableColumn<WorkItem>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: (row) => row.name,
    sortable: true,
    sortValue: (row) => row.name,
    priority: 1,
    filterType: 'text'
  },
  {
    id: 'team',
    header: 'Team',
    cell: (row) => <Badge variant="neutral">{row.team}</Badge>,
    sortable: true,
    sortValue: (row) => row.team,
    priority: 2,
    filterType: 'select',
    options: TEAMS.map((team) => ({ value: team, label: team }))
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge variant={row.status === 'Done' ? 'success' : row.status === 'Review' ? 'warning' : 'neutral'}>
        {row.status}
      </Badge>
    ),
    sortable: true,
    sortValue: (row) => row.status,
    priority: 2,
    filterType: 'select',
    options: STATUSES.map((status) => ({ value: status, label: status }))
  },
  {
    id: 'priority',
    header: 'Priority',
    cell: (row) => row.priority,
    sortable: true,
    sortValue: (row) => row.priority,
    priority: 3,
    filterType: 'select',
    options: PRIORITIES.map((priority) => ({ value: priority, label: priority }))
  },
  {
    id: 'due',
    header: 'Due',
    cell: (row) => row.due,
    sortable: true,
    sortValue: (row) => row.due,
    priority: 3,
    filterType: 'date'
  },
  {
    id: 'points',
    header: 'Points',
    cell: (row) => row.points,
    sortable: true,
    sortValue: (row) => row.points,
    align: 'end',
    priority: 4,
    filterType: 'number'
  },
  {
    id: 'active',
    header: 'Active',
    cell: (row) => (
      <Badge variant={row.active ? 'success' : 'neutral'}>{row.active ? 'Yes' : 'No'}</Badge>
    ),
    sortable: true,
    sortValue: (row) => (row.active ? 1 : 0),
    priority: 3,
    filterType: 'boolean'
  }
];

const workQuickFilters: QuickFilter[] = [
  {
    label: 'My items',
    state: {
      search: '',
      filters: [{ field: 'team', operator: 'is', value: 'Platform' }]
    }
  },
  {
    label: 'Overdue',
    state: {
      search: '',
      filters: [
        { field: 'due', operator: 'lt', value: WORK_TODAY },
        { field: 'status', operator: 'is-not', value: 'Done' }
      ]
    }
  }
];

/** The always-visible FilterBar with 60 work items and the "My items" and "Overdue" quick filters. */
export const FilterBarQuickFilters: Story = {
  render: () => (
    <DataTable
      caption="Work items"
      columnMenu
      columns={workColumns}
      data={workItems}
      getRowId={(row) => row.id}
      filterBar={{ quickFilters: workQuickFilters }}
      pagination={{ sizes: [10, 20, 50] }}
    />
  )
};

function SelectableGridDemo() {
  const [selected, setSelected] = useState<string[]>(['ada']);
  const [activated, setActivated] = useState('ada');

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <DataTable
        interaction="grid"
        selection={{ mode: 'multiple', value: selected, onChange: setSelected }}
        caption="Selectable people grid"
        columns={columns}
        data={people}
        getRowId={(row) => row.id}
        onRowActivate={(row) => setActivated(row.name)}
      />
      <p aria-live="polite">
        Last activated: <strong>{activated}</strong>
      </p>
    </div>
  );
}

/** APG Grid keyboard, checkboxes, range selection and Enter on a row. */
export const SelectableGrid: Story = { render: () => <SelectableGridDemo /> };

function EditableDemo() {
  const [rows, setRows] = useState<Person[]>(people);

  return (
    <DataTable
      interaction="cell-edit"
      caption="Editable people"
      columns={[
        { ...columns[0]!, editable: true },
        {
          ...columns[1]!,
          editable: true,
          validate: (value) => (value.trim() && Number.isFinite(Number(value)) ? null : 'Enter a number')
        },
        columns[2]!
      ]}
      data={rows}
      getRowId={(row) => row.id}
      onCellEdit={({ rowId, columnId, value }) =>
        setRows((current) =>
          current.map((person) => {
            if (person.id !== rowId) return person;
            if (columnId === 'age') return { ...person, age: Number(value) };
            return { ...person, name: value };
          })
        )
      }
    />
  );
}

/** F2/Enter/double click to edit, Enter/blur commits, Escape cancels and errors announce. */
export const Editable: Story = { render: () => <EditableDemo /> };

/** The same table inside a 22rem container: priorities turn it into a card list. */
export const Responsive: Story = {
  render: () => (
    <div style={{ inlineSize: '22rem' }}>
      <DataTable
        caption="People (responsive)"
        columns={columns}
        data={people}
        getRowId={(row) => row.id}
        selection="multiple"
        pagination={{ sizes: [5] }}
      />
    </div>
  )
};

/** Expansion, per-row menu and bulk actions over the same selection. */
export const DetailsAndActions: Story = {
  render: () => (
    <DataTable
      caption="People"
      columns={columns}
      data={people}
      getRowId={(row) => row.id}
      selection="multiple"
      expansion={{
        render: (row) => (
          <p>
            {row.name} is {row.age} years old and currently {row.status}.
          </p>
        )
      }}
      actions={{
        row: [
          { id: 'open', label: 'Open', run: () => {} },
          { id: 'remove', label: 'Remove', danger: true, run: () => {} }
        ],
        bulk: [{ id: 'archive', label: 'Archive selected', run: () => {} }]
      }}
    />
  )
};

function ActionsDemo() {
  const table = useRef<DataTableHandle>(null);
  const removedRef = useRef<string[]>([]);
  const load: DataTableLoader<Person> = (query, context) =>
    loadPeople(query, context).then((page) => ({
      rows: page.rows.filter((row) => !removedRef.current.includes(row.id)),
      total: (page.total ?? 0) - removedRef.current.length
    }));
  const remove = (ids: string[]) =>
    new Promise<void>((resolve) =>
      window.setTimeout(() => {
        removedRef.current = [...removedRef.current, ...ids];
        resolve();
      }, 400)
    );

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <DataTable
        ref={table}
        caption="Actions that call an API"
        columns={columns}
        data={load}
        getRowId={(row) => row.id}
        selection="multiple"
        actions={{
          row: [
            {
              id: 'remove',
              label: 'Remove',
              danger: true,
              confirm: { title: 'Remove this person?' },
              run: (row) => remove([row.id])
            }
          ],
          bulk: [
            {
              id: 'remove-selected',
              label: 'Remove selected',
              danger: true,
              run: (rows) => remove(rows.map((row) => row.id))
            }
          ]
        }}
      />
      <button type="button" onClick={() => table.current?.reload()}>
        Reload from outside
      </button>
    </div>
  );
}

/** A promise-returning action shows pending, then the table reloads by itself. */
export const ActionsThatCallAnApi: Story = { render: () => <ActionsDemo /> };

/** Filters that match nothing get their own state and a clear action. */
export const NoResults: Story = {
  render: () => (
    <DataTable
      caption="People"
      columns={columns}
      data={people}
      getRowId={(row) => row.id}
      defaultQuery={{ globalFilter: 'zzz' }}
    />
  )
};

/** A failed request keeps the retry action in the state block. */
export const ErrorState: Story = {
  render: () => (
    <DataTable
      caption="People"
      columns={columns}
      data={() => Promise.reject(new Error('The server did not answer.'))}
      getRowId={(row: Person) => row.id}
    />
  )
};

/** Skeleton rows keep the layout while the first page loads. */
export const SkeletonLoading: Story = {
  render: () => (
    <DataTable
      caption="People"
      columns={columns}
      data={() => new Promise<{ rows: Person[] }>(() => {})}
      getRowId={(row: Person) => row.id}
      states={{ loading: 'skeleton', skeletonRows: 4 }}
    />
  )
};

/** Sort, page size, filters and search survive a reload. */
export const Persisted: Story = {
  render: () => (
    <DataTable
      caption="People (remembered)"
      columns={filterColumns}
      data={many}
      getRowId={(row) => row.id}
      persist="story-people"
    />
  )
};

/** The API cannot count rows: it returns `nextCursor`, and the pager shows Previous and Next only. */
export const CursorPaging: Story = {
  render: () => (
    <DataTable
      caption="People (cursor paging)"
      columns={columns}
      getRowId={(row) => row.id}
      data={(query) =>
        new Promise((resolve) =>
          window.setTimeout(() => {
            const start = query.cursor ? Number(query.cursor) : 0;
            const next = start + query.pageSize;
            resolve({ rows: many.slice(start, next), nextCursor: next < many.length ? String(next) : null });
          }, 250)
        )
      }
    />
  )
};

/** The Columns menu shows, hides and reorders columns; one column is resizable and one is pinned. */
export const ColumnTools: Story = {
  render: () => (
    <DataTable
      caption="People (column tools)"
      columnMenu
      columns={[
        { ...columns[0]!, pin: 'start', resizable: true, width: '12rem' },
        { ...columns[1]!, resizable: true },
        columns[2]!,
        { id: 'id', header: 'Id', cell: (row) => row.id }
      ]}
      data={people}
      getRowId={(row) => row.id}
      persist="story-column-tools"
    />
  )
};

/** One row opens for editing: Save validates and calls `onRowEdit`; a rejected promise keeps the row open. */
export const RowEditing: Story = {
  render: () => (
    <DataTable
      caption="People (row editing)"
      interaction="row-edit"
      columns={[
        {
          ...columns[0]!,
          editable: true,
          validate: (value) => (value.trim() ? null : 'Name is required')
        },
        { ...columns[1]!, editable: true },
        columns[2]!
      ]}
      data={people}
      getRowId={(row) => row.id}
      onRowEdit={({ values }) =>
        new Promise<void>((resolve, reject) =>
          window.setTimeout(() => (values['name'] === 'fail' ? reject(new Error('The server refused it.')) : resolve()), 400)
        )
      }
    />
  )
};

/** `fill` takes the height of the parent: the rows scroll inside and the header stays visible. */
export const FillsTheContainer: Story = {
  render: () => (
    <div style={{ blockSize: '20rem' }}>
      <DataTable caption="People (fills 20rem)" columns={columns} data={many} getRowId={(row) => row.id} fill />
    </div>
  )
};

/** Page, size, sort and search live in the address, so the view can be shared. */
export const ViewInTheAddress: Story = {
  render: () => (
    <DataTable
      caption="People (view in the address)"
      columns={filterColumns}
      data={many}
      getRowId={(row) => row.id}
      persist={{ key: 'people', storage: 'url' }}
    />
  )
};
