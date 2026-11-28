'use client';

import { Avatar, Badge, DataTable, Text, type DataTableColumn } from '@forgekc/react';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

interface Row {
  id: string;
  title: string;
  owner: string;
  status: string;
  points: number;
}

const IDS = ['FK-18', 'FK-24', 'FK-31', 'FK-42'];
const OWNERS = ['Ada', 'Grace', 'Alan', 'Lin'];
const STATUSES = ['done', 'progress', 'progress', 'todo'];

/** The highlights tile: a small, genuinely sortable and filterable table. */
export default function LandingDataTable({ locale }: { locale: Locale }) {
  const labels = useSiteChrome().t.landing.demo;
  const rows: Row[] = labels.tasks.map((title, index) => ({
    id: IDS[index] ?? `FK-${index}`,
    title,
    owner: OWNERS[index] ?? 'Ada',
    status: STATUSES[index] ?? 'todo',
    points: index + 1
  }));
  const statusLabel = (value: string) =>
    value === 'done' ? labels.done : value === 'progress' ? labels.inProgress : labels.todo;

  const columns: DataTableColumn<Row>[] = [
    {
      id: 'title',
      header: labels.task,
      cell: (row) => (
        <span className="landing-tile-table__task">
          <strong>{row.title}</strong>
          <Text as="span" size="xs" color="muted">
            {row.id}
          </Text>
        </span>
      ),
      sortable: true,
      sortValue: (row) => row.title
    },
    {
      id: 'owner',
      header: labels.owner,
      cell: (row) => (
        <span className="landing-tile-table__owner">
          <Avatar name={row.owner} size="sm" />
          {row.owner}
        </span>
      ),
      sortable: true,
      filterType: 'select',
      options: rows.map((row) => ({ value: row.owner, label: row.owner }))
    },
    {
      id: 'status',
      header: labels.status,
      cell: (row) => (
        <Badge size="sm" variant={row.status === 'done' ? 'success' : row.status === 'progress' ? 'info' : 'neutral'}>
          {statusLabel(row.status)}
        </Badge>
      ),
      sortable: true,
      filterType: 'select',
      options: [
        { value: 'todo', label: labels.todo },
        { value: 'progress', label: labels.inProgress },
        { value: 'done', label: labels.done }
      ]
    }
  ];

  return (
    <div className="landing-tile-table">
      <DataTable<Row>
        caption={`${labels.project} — ${labels.task}`}
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        pagination={false}
        filterBar={{ fields: ['title', 'status'] }}
        selection="multiple"
        view="table"
      />
    </div>
  );
}
