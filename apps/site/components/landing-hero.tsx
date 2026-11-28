'use client';

import { useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  DataTable,
  Icon,
  Select,
  Text,
  ToastProvider,
  useToast,
  type DataTableColumn,
  type SelectOption
} from '@forgekc/react';
import { Charts } from '@forgekc/react/charts';
import type { SiteTexts } from '@/lib/locales';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

interface Task {
  id: string;
  title: string;
  owner: string;
  status: string;
  points: number;
}

const IDS = ['FK-18', 'FK-24', 'FK-31', 'FK-42'];
const OWNERS = ['Ada', 'Grace', 'Alan', 'Lin'];
const STATUSES = ['done', 'progress', 'progress', 'todo'];
const POINTS = [3, 5, 2, 1];

const VELOCITY = [12, 15, 14, 18, 17, 21, 20, 24].map((value, i) => ({ i, value }));

type Labels = SiteTexts['landing']['demo'];

function HeroCard({ labels }: { labels: Labels }) {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const tasks: Task[] = labels.tasks.map((title, index) => ({
    id: IDS[index] ?? `FK-${index}`,
    title,
    owner: OWNERS[index] ?? 'Ada',
    status: STATUSES[index] ?? 'todo',
    points: POINTS[index] ?? 0
  }));

  const options: SelectOption[] = [
    { value: 'all', label: labels.all },
    { value: 'todo', label: labels.todo },
    { value: 'progress', label: labels.inProgress },
    { value: 'done', label: labels.done }
  ];
  const labelOf = (value: string) =>
    value === 'done' ? labels.done : value === 'progress' ? labels.inProgress : labels.todo;
  const rows = status === 'all' ? tasks : tasks.filter((task) => task.status === status);

  const columns: DataTableColumn<Task>[] = [
    {
      id: 'title',
      header: labels.task,
      cell: (task) => (
        <span className="landing-hero-card__task">
          <strong>{task.title}</strong>
          <Text as="span" size="xs" color="muted">
            {task.id}
          </Text>
        </span>
      ),
      sortable: true,
      sortValue: (task) => task.title
    },
    {
      id: 'owner',
      header: labels.owner,
      cell: (task) => task.owner,
      sortable: true,
      filterType: 'select',
      options: tasks.map((task) => ({ value: task.owner, label: task.owner }))
    },
    {
      id: 'status',
      header: labels.status,
      cell: (task) => labelOf(task.status),
      sortable: true,
      filterType: 'select',
      options: options.slice(1)
    },
    {
      id: 'points',
      header: labels.points,
      cell: (task) => String(task.points),
      sortable: true,
      align: 'end'
    }
  ];

  return (
    <div className="landing-hero-card">
      <div className="landing-hero-card__head">
        <div className="landing-hero-card__identity">
          <Avatar name="Ada Lovelace" status="online" />
          <span>
            <Text as="span" className="landing-hero-card__project">
              {labels.project}
            </Text>
            <Text as="span" size="xs" color="muted">
              {labels.workspace}
            </Text>
          </span>
        </div>
        <Badge variant="info" size="sm">
          {labels.sprint}
        </Badge>
      </div>

      <div className="landing-hero-card__toolbar">
        <Select
          aria-label={labels.status}
          size="sm"
          value={status}
          onChange={(value) => setStatus(value ?? 'all')}
          options={options}
        />
        <Text as="span" size="xs" color="muted">
          {rows.length} / {tasks.length}
        </Text>
      </div>

      <DataTable<Task>
        caption={`${labels.project} — ${labels.task}`}
        columns={columns}
        data={rows}
        getRowId={(task) => task.id}
        pagination={false}
        filterBar={{ fields: ['title', 'owner'] }}
        view="table"
      />

      <div className="landing-hero-card__foot">
        <span className="landing-hero-card__spark">
          <Text as="span" size="xs" color="muted">
            {labels.velocity}
          </Text>
          <Charts
            compact
            type="line"
            title={`${labels.velocity} — ${labels.project}`}
            x="i"
            y="value"
            width={168}
            height={32}
            data={VELOCITY}
          />
        </span>
        <Button
          size="sm"
          icon={<Icon name="check" size="sm" />}
          onClick={() => toast.success(labels.saved)}
        >
          {labels.save}
        </Button>
      </div>
    </div>
  );
}

/** A live project card: real table, select, sparkline and toast, not a picture. */
export default function LandingHero({ locale }: { locale: Locale }) {
  const labels = useSiteChrome().t.landing.demo;
  return (
    <ToastProvider position="bottom-right">
      <HeroCard labels={labels} />
    </ToastProvider>
  );
}
