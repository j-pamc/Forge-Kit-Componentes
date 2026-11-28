'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Chip,
  ConfirmProvider,
  DataTable,
  Heading,
  Icon,
  NumberInput,
  Progress,
  Switch,
  Text,
  type BadgeVariant,
  type DataTableColumn,
  type DataTableHandle,
  type DataTableQuery,
  type DataTableSort,
  type DataTableSortDirection,
  type QuickFilter
} from '@forgekc/react';
import {
  CURRENT_OWNER,
  PRIORITY_RANK,
  PROJECT_TODAY,
  STATUS_RANK,
  TASK_OWNERS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TEAMS,
  dueInfo,
  projectTasks,
  type ProjectPriority,
  type ProjectStatus,
  type ProjectTask
} from '@/lib/samples/projects';

const STATUS_OPTIONS = TASK_STATUSES.map((status) => ({ value: status, label: status }));
const PRIORITY_OPTIONS = TASK_PRIORITIES.map((priority) => ({ value: priority, label: priority }));
const TEAM_OPTIONS = TASK_TEAMS.map((team) => ({ value: team, label: team }));
const OWNER_OPTIONS = TASK_OWNERS.map((owner) => ({ value: owner.name, label: owner.name }));

const STATUS_TONE: Record<ProjectStatus, BadgeVariant> = {
  Todo: 'neutral',
  'In progress': 'info',
  Review: 'warning',
  Done: 'success'
};

const PRIORITY_TONE: Record<ProjectPriority, BadgeVariant> = {
  Low: 'neutral',
  Medium: 'info',
  High: 'warning',
  Urgent: 'danger'
};

const QUICK_FILTERS: QuickFilter[] = [
  {
    label: 'My tasks',
    state: {
      search: '',
      filters: [{ field: 'owner', operator: 'is', value: CURRENT_OWNER.name }]
    }
  },
  {
    label: 'Overdue',
    state: {
      search: '',
      filters: [
        { field: 'due', operator: 'lt', value: PROJECT_TODAY },
        { field: 'status', operator: 'is-not', value: 'Done' }
      ]
    }
  },
  {
    label: 'High priority',
    state: {
      search: '',
      filters: [{ field: 'priority', operator: 'in', value: ['High', 'Urgent'] }]
    }
  }
];

const csvCell = (value: string | number | boolean | readonly string[]): string => {
  const text = Array.isArray(value) ? value.join('|') : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** The showcase's searchable/filterable text of a task, used to export what the user sees. */
const TASK_FIELDS: Record<string, (task: ProjectTask) => string> = {
  id: (task) => task.id,
  title: (task) => task.title,
  owner: (task) => task.owner.name,
  team: (task) => task.team,
  status: (task) => task.status,
  priority: (task) => task.priority,
  due: (task) => task.due,
  points: (task) => String(task.points),
  progress: (task) => String(task.progress),
  tags: (task) => task.tags.join(' '),
  active: (task) => String(task.active)
};

/** Applies the table's current search and chips before CSV export (the same view, not every row). */
function matchesQuery(task: ProjectTask, query: DataTableQuery): boolean {
  const needle = query.globalFilter.trim().toLowerCase();
  if (
    needle &&
    !Object.values(TASK_FIELDS).some((value) => value(task).toLowerCase().includes(needle))
  ) {
    return false;
  }
  for (const [field, raw] of Object.entries(query.filters)) {
    if (!raw) continue;
    const text = TASK_FIELDS[field]?.(task);
    if (text === undefined) continue;
    const parts = /^([a-z-]+):(.*)$/.exec(raw);
    const operator = parts?.[1] ?? 'contains';
    const body = decodeURIComponent(parts?.[2] ?? raw);
    if (operator === 'contains' && !text.toLowerCase().includes(body.toLowerCase())) return false;
    if (operator === 'is' && text !== body) return false;
    if (operator === 'is-not' && text === body) return false;
    if (operator === 'in' && !body.split('|').includes(text)) return false;
    if (operator === 'lt' && !(text < body)) return false;
    if (operator === 'gt' && !(text > body)) return false;
    if (operator === 'between' && (text < body.split('|')[0]! || text > body.split('|')[1]!)) return false;
    if (operator === 'empty' && text) return false;
    if (operator === 'not-empty' && !text) return false;
  }
  return true;
}

function DataTableShowcaseInner() {
  const table = useRef<DataTableHandle>(null);
  const [rows, setRows] = useState<ProjectTask[]>(() => [...projectTasks]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionEnabled, setSelectionEnabled] = useState(true);
  const [grouping, setGrouping] = useState(false);
  const [groupDirection, setGroupDirection] = useState<DataTableSortDirection>('asc');
  const [dense, setDense] = useState(false);
  const [virtualMode, setVirtualMode] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [sorts, setSorts] = useState<DataTableSort[]>([{ columnId: 'due', direction: 'asc' }]);
  // While grouping, the team is the first sort level and its direction is the group direction.
  const primarySorts = useMemo(
    () =>
      grouping
        ? [{ columnId: 'team', direction: groupDirection }, ...sorts.filter((sort) => sort.columnId !== 'team')]
        : sorts,
    [grouping, groupDirection, sorts]
  );

  const syncQuery = useCallback(
    (next: DataTableQuery) => {
      if (!virtualMode && next.pageSize !== pageSize) setPageSize(next.pageSize);
      if (!grouping) {
        setSorts(next.sorts);
      } else {
        const team = next.sorts.find((sort) => sort.columnId === 'team');
        if (team) setGroupDirection(team.direction);
        setSorts(next.sorts.filter((sort) => sort.columnId !== 'team'));
      }
    },
    [grouping, pageSize, virtualMode]
  );

  const updateTask = (rowId: string, patch: Partial<ProjectTask>) => {
    setRows((current) =>
      current.map((task) => {
        if (task.id !== rowId) return task;
        const next = { ...task, ...patch };
        if (patch.status === 'Done') next.progress = 100;
        return next;
      })
    );
  };

  const markDone = (ids: readonly string[]) => {
    const wanted = new Set(ids);
    setRows((current) =>
      current.map((task) =>
        wanted.has(task.id) ? { ...task, status: 'Done', progress: 100 } : task
      )
    );
    setSelectedIds([]);
  };

  const removeTasks = (ids: readonly string[]) => {
    const unwanted = new Set(ids);
    setRows((current) => current.filter((task) => !unwanted.has(task.id)));
    setSelectedIds([]);
  };

  const toggleSelection = (enabled: boolean) => {
    setSelectionEnabled(enabled);
    if (!enabled) setSelectedIds([]);
  };

  const toggleVirtual = (enabled: boolean) => {
    setVirtualMode(enabled);
    setPageSize(enabled ? 200 : 10);
  };

  const exportCsv = () => {
    const query = table.current?.getQuery();
    const source = query ? rows.filter((task) => matchesQuery(task, query)) : rows;
    const header = [
      'id',
      'title',
      'owner',
      'team',
      'status',
      'priority',
      'due',
      'story points',
      'progress',
      'tags',
      'active'
    ];
    const lines = [
      header.join(','),
      ...source.map((task) =>
        [
          task.id,
          task.title,
          task.owner.name,
          task.team,
          task.status,
          task.priority,
          task.due,
          task.points,
          task.progress,
          task.tags,
          task.active
        ]
          .map(csvCell)
          .join(',')
      )
    ];
    const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'forgekc-project-tasks.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: DataTableColumn<ProjectTask>[] = [
    {
      id: 'title',
      header: 'Task',
      cell: (task) => (
        <span className="site-showcase__title">
          <span>{task.title}</span>
          <Text as="span" size="xs" color="muted">
            {task.id}
          </Text>
        </span>
      ),
      sortable: true,
      sortValue: (task) => task.title,
      width: '16rem',
      resizable: true,
      pin: 'start',
      filterType: 'text',
      priority: 1
    },
    {
      id: 'owner',
      header: 'Owner',
      cell: (task) => (
        <span
          className="site-showcase__owner"
          title={`${task.owner.name} (${task.owner.initials})`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--fkc-space-2)' }}
        >
          <span style={{ flex: 'none' }}>
            <Avatar name={task.owner.name} size="sm" />
          </span>
          <span>{task.owner.name}</span>
        </span>
      ),
      sortable: true,
      sortValue: (task) => task.owner.name,
      width: '10rem',
      resizable: true,
      filterType: 'select',
      options: OWNER_OPTIONS,
      priority: 2
    },
    {
      id: 'team',
      header: 'Team',
      cell: (task) => (
        <Badge size="sm" variant="neutral">
          {task.team}
        </Badge>
      ),
      sortable: true,
      sortValue: (task) => task.team,
      filterType: 'select',
      options: TEAM_OPTIONS,
      priority: 2
    },
    {
      id: 'status',
      header: 'Status',
      cell: (task) => (
        <Badge size="sm" variant={STATUS_TONE[task.status]}>
          {task.status}
        </Badge>
      ),
      sortable: true,
      compare: (left, right) => STATUS_RANK[left.status] - STATUS_RANK[right.status],
      filterType: 'select',
      options: STATUS_OPTIONS,
      pin: 'end',
      priority: 2
    },
    {
      id: 'priority',
      header: 'Priority',
      cell: (task) => (
        <Badge size="sm" variant={PRIORITY_TONE[task.priority]}>
          {task.priority}
        </Badge>
      ),
      sortable: true,
      compare: (left, right) => PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority],
      filterType: 'select',
      options: PRIORITY_OPTIONS,
      priority: 3
    },
    {
      id: 'progress',
      header: 'Progress',
      cell: (task) => (
        <span className="site-showcase__progress">
          <Progress
            value={task.progress}
            showValue
            label={`${task.title}: ${task.progress}% complete`}
          />
        </span>
      ),
      sortable: true,
      sortValue: (task) => task.progress,
      align: 'end',
      width: '9rem',
      priority: 3
    },
    {
      id: 'due',
      header: 'Due',
      cell: (task) => {
        const due = dueInfo(task.due);
        return (
          <span
            className="site-showcase__due"
            data-overdue={due.overdue ? '' : undefined}
            title={task.due}
          >
            <Icon name={due.overdue ? 'alert' : 'calendar'} size="sm" />
            <span>{due.label}</span>
          </span>
        );
      },
      sortable: true,
      sortValue: (task) => task.due,
      filterType: 'date',
      resizable: true,
      priority: 3
    },
    {
      id: 'tags',
      header: 'Tags',
      cell: (task) => (
        <span className="site-showcase__tags">
          {task.tags.slice(0, 2).map((tag) => (
            <Chip key={tag} size="sm" label={tag} />
          ))}
          {task.tags.length > 2 ? (
            <Chip size="sm" variant="filled" label={`+${task.tags.length - 2}`} />
          ) : null}
        </span>
      ),
      filterable: false,
      priority: 4
    },
    {
      id: 'points',
      header: 'Points',
      cell: (task) => (
        <NumberInput
          aria-label={`Story points for ${task.title}`}
          className="site-showcase__editor site-showcase__points"
          size="sm"
          value={task.points}
          min={0}
          max={21}
          onChange={(value) => updateTask(task.id, { points: value ?? 0 })}
        />
      ),
      sortable: true,
      sortValue: (task) => task.points,
      align: 'end',
      width: '8rem',
      resizable: true,
      filterType: 'number',
      priority: 4
    },
    {
      id: 'active',
      header: 'Active',
      cell: (task) => (
        <Badge size="sm" variant={task.active ? 'success' : 'neutral'} dot>
          {task.active ? 'Active' : 'Paused'}
        </Badge>
      ),
      filterType: 'boolean',
      priority: 5
    }
  ];

  const groupCounts = useMemo(
    () =>
      TASK_TEAMS.map((team) => ({
        team,
        count: rows.filter((task) => task.team === team).length
      })),
    [rows]
  );

  return (
    <div className={`site-showcase${dense ? ' site-showcase--dense' : ''}`}>
      <div className="site-showcase__tour">
        <div className="site-showcase__tour-copy">
          <Text as="span" className="site-showcase__eyebrow">
            Feature tour
          </Text>
          <Text size="sm" color="muted">
            Flip a capability and watch the same 200 rows change.
          </Text>
        </div>
        <div className="site-showcase__toggles">
          <Switch
            size="sm"
            label="Selection"
            checked={selectionEnabled}
            onChange={toggleSelection}
          />
          <Switch size="sm" label="Grouping" checked={grouping} onChange={setGrouping} />
          <Switch size="sm" label="Dense" checked={dense} onChange={setDense} />
          <Switch
            size="sm"
            label="Virtual 200 rows"
            checked={virtualMode}
            onChange={toggleVirtual}
          />
        </div>
      </div>

      <div className="site-showcase__card">
        <div className="site-showcase__head">
          <div>
            <Text as="span" className="site-showcase__eyebrow">
              Live showcase
            </Text>
            <Heading level={3} size="sm">
              Project tasks
            </Heading>
            <Text size="sm" color="muted">
              Filter, sort by a column (Shift+click adds a sort level), group by team, edit in
              place, select rows for bulk actions, expand a row for its description, and export
              the result as CSV.
            </Text>
          </div>
        </div>

        {grouping ? (
          <div className="site-showcase__groups" role="group" aria-label="Team groups">
            <Text as="span" size="xs" color="muted">
              Grouped by team
            </Text>
            {groupCounts.map(({ team, count }) => (
              <Chip key={team} size="sm" variant="filled" label={`${team} · ${count}`} />
            ))}
          </div>
        ) : null}

        <DataTable<ProjectTask>
          ref={table}
          caption={grouping ? 'Project tasks grouped by team' : 'Project tasks'}
          columns={columns}
          data={rows}
          getRowId={(task) => task.id}
          query={{ sorts: primarySorts, pageSize }}
          multiSort
          onQueryChange={syncQuery}
          filterBar={{ quickFilters: QUICK_FILTERS }}
          filterBarEnd={
            <Button variant="ghost" size="sm" icon={<Icon name="download" size="sm" />} onClick={exportCsv}>
              <span className="fkc-data-table__btn-label">Export CSV</span>
            </Button>
          }
          filtering={{
            saved: [
              {
                id: 'due-soon',
                name: 'Due in 7 days',
                filters: { due: `between:${PROJECT_TODAY}|2026-12-03` }
              }
            ]
          }}
          columnMenu
          selection={
            selectionEnabled
              ? { mode: 'multiple', value: selectedIds, onChange: setSelectedIds }
              : 'none'
          }
          expansion={
            virtualMode
              ? undefined
              : {
                  render: (task) => (
                    <div className="site-showcase__details">
                      <Text size="sm">{task.description}</Text>
                      <div className="site-showcase__detail-meta">
                        <Text size="xs" color="muted">
                          Owner: {task.owner.name} ({task.owner.initials})
                        </Text>
                        <Text size="xs" color="muted">
                          Team: {task.team}
                        </Text>
                        <Text size="xs" color="muted">
                          Due: {task.due}
                        </Text>
                        <Text size="xs" color="muted">
                          Story points: {task.points}
                        </Text>
                      </div>
                    </div>
                  )
                }
          }
          actions={{
            bulk: [
              {
                id: 'done',
                label: 'Mark done',
                run: (rows) => markDone(rows.map((task) => task.id))
              },
              {
                id: 'delete',
                label: 'Delete',
                danger: true,
                confirm: {
                  title: 'Delete the selected tasks?',
                  message: 'The selected rows will be removed from the showcase.',
                  confirmLabel: 'Delete'
                },
                run: (rows) => removeTasks(rows.map((task) => task.id))
              }
            ],
            row: [
              {
                id: 'done',
                label: 'Mark done',
                run: (task) => markDone([task.id])
              },
              {
                id: 'delete',
                label: 'Delete',
                danger: true,
                confirm: {
                  title: 'Delete this task?',
                  message: 'The row will be removed from the showcase.',
                  confirmLabel: 'Delete'
                },
                run: (task) => removeTasks([task.id])
              }
            ]
          }}
          pagination={{ sizes: [10, 25, 50, 100], virtual: virtualMode }}
          view="auto"
          persist="site-datatable-showcase-v3"
          texts={{ selected: '{count} selected' }}
        />
      </div>
    </div>
  );
}

/** The DataTable docs preview: a realistic task table with every capability switched on. */
export function DataTableShowcase() {
  return (
    <ConfirmProvider>
      <DataTableShowcaseInner />
    </ConfirmProvider>
  );
}
