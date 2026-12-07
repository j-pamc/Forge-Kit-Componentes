'use client';

import { Badge, Text } from '@forgekc/react';
import { Charts } from '@forgekc/react/charts';

const kpis = [
  {
    id: 'users',
    label: 'Active users',
    value: '24,860',
    delta: '+12.4%',
    tone: 'success' as const,
    type: 'area' as const,
    values: [16.2, 17.4, 17.1, 19.3, 20.1, 21.8, 22.4, 24.9]
  },
  {
    id: 'revenue',
    label: 'Weekly revenue',
    value: '€48,230',
    delta: '+8.1%',
    tone: 'success' as const,
    type: 'line' as const,
    values: [38, 41, 39, 43, 42, 45, 46, 48]
  },
  {
    id: 'churn',
    label: 'Churn rate',
    value: '2.4%',
    delta: '-0.3%',
    tone: 'success' as const,
    type: 'bar' as const,
    values: [3.6, 3.4, 3.5, 3.1, 2.9, 2.8, 2.7, 2.4]
  }
];

const stackRows = [
  { week: 'W1', done: 18, progress: 9, backlog: 6 },
  { week: 'W2', done: 21, progress: 8, backlog: 5 },
  { week: 'W3', done: 19, progress: 11, backlog: 7 },
  { week: 'W4', done: 24, progress: 7, backlog: 4 },
  { week: 'W5', done: 22, progress: 10, backlog: 6 },
  { week: 'W6', done: 27, progress: 6, backlog: 3 }
];

const lineRows = [
  { week: 'W1', users: 16.2 },
  { week: 'W2', users: 17.4 },
  { week: 'W3', users: 17.1 },
  { week: 'W4', users: 19.3 },
  { week: 'W5', users: 20.1 },
  { week: 'W6', users: 21.8 },
  { week: 'W7', users: 22.4 },
  { week: 'W8', users: 24.9 }
];

const sourceRows = [
  { source: 'Direct', visits: 4200 },
  { source: 'Search', visits: 3100 },
  { source: 'Social', visits: 1850 },
  { source: 'Referral', visits: 900 }
];

const card = {
  display: 'grid',
  gap: 'var(--fkc-space-2)',
  minInlineSize: 0,
  padding: 'var(--fkc-space-4)',
  border: 'var(--fkc-stroke-1) solid var(--fkc-color-border)',
  borderRadius: 'var(--fkc-radius-lg)',
  background: 'var(--fkc-color-surface)'
} as const;

const valueRow = {
  display: 'flex',
  alignItems: 'baseline',
  gap: 'var(--fkc-space-2)',
  minInlineSize: 0
} as const;

const valueText = {
  fontSize: 'var(--fkc-text-xl)',
  fontWeight: 'var(--fkc-weight-semibold)'
} as const;

/** The Charts page preview: a compact dashboard built only from library components. */
export function ChartsDashboard() {
  return (
    <div style={{ display: 'grid', gap: 'var(--fkc-space-5)', inlineSize: '100%', minInlineSize: 0 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))',
          gap: 'var(--fkc-space-3)'
        }}
      >
        {kpis.map((kpi) => (
          <article key={kpi.id} style={card}>
            <Text size="sm" color="muted">
              {kpi.label}
            </Text>
            <div style={valueRow}>
              <span style={valueText}>{kpi.value}</span>
              <Badge variant={kpi.tone} size="sm">
                {kpi.delta}
              </Badge>
            </div>
            <Charts
              compact
              type={kpi.type}
              title={`${kpi.label} trend`}
              x="index"
              y="value"
              width={140}
              height={28}
              data={kpi.values.map((value, index) => ({ index, value }))}
            />
          </article>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: 'var(--fkc-space-4)'
        }}
      >
        <article style={card}>
          <Charts
            stacked
            type="bar"
            title="Sprint workload"
            description="Completed, in progress and backlog tasks for each of the last six weeks."
            x="week"
            y={['done', 'progress', 'backlog']}
            series={[
              { key: 'done', label: 'Done' },
              { key: 'progress', label: 'In progress' },
              { key: 'backlog', label: 'Backlog' }
            ]}
            axes={{ y: { label: 'Tasks' } }}
            height={220}
            data={stackRows}
          />
        </article>
        <article style={card}>
          <Charts
            type="line"
            title="Weekly active users"
            description="Active users grew from 16.2k in week one to 24.9k in week eight."
            x="week"
            y="users"
            series={[{ key: 'users', label: 'Users (thousands)' }]}
            axes={{ y: { label: 'Thousands' } }}
            formatValue={(value) => `${value}k`}
            height={220}
            data={lineRows}
          />
        </article>
        <article style={card}>
          <Charts
            type="donut"
            title="Traffic sources"
            description="Search brings the most visits after direct traffic."
            x="source"
            y="visits"
            formatValue={(value) => value.toLocaleString('en-US')}
            height={220}
            data={sourceRows}
          />
        </article>
      </div>
    </div>
  );
}
