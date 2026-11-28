import type { Meta, StoryObj } from '@storybook/react-vite';
import { Gantt } from './Gantt';

/**
 * A twelve-task release across three phases, with month groups, finish-to-start dependencies,
 * a milestone and three overdue tasks (today is 2026-11-27).
 */
const meta = {
  title: 'Components/Gantt',
  component: Gantt,
  tags: ['autodocs'],
  args: {
    label: 'Apollo release plan',
    defaultScale: 'week',
    showTable: true,
    showProgress: true,
    maxHeight: 440,
    today: '2026-11-27',
    tasks: [
      {
        id: 'research',
        name: 'Customer research',
        group: 'Discovery',
        start: '2026-11-02',
        end: '2026-11-06',
        progress: 100,
        color: 1,
        assignee: 'Maya Chen'
      },
      {
        id: 'interviews',
        name: 'User interviews',
        group: 'Discovery',
        start: '2026-11-09',
        end: '2026-11-20',
        progress: 90,
        color: 1,
        assignee: 'Maya Chen',
        dependsOn: ['research']
      },
      {
        id: 'journey',
        name: 'Journey map',
        group: 'Design',
        start: '2026-11-16',
        end: '2026-11-20',
        progress: 80,
        color: 2,
        assignee: 'Leo Martins',
        dependsOn: ['interviews']
      },
      {
        id: 'visual',
        name: 'Visual design',
        group: 'Design',
        start: '2026-11-18',
        end: '2026-11-25',
        progress: 75,
        color: 3,
        assignee: 'Leo Martins',
        dependsOn: ['journey']
      },
      {
        id: 'prototype',
        name: 'Interactive prototype',
        group: 'Design',
        start: '2026-11-23',
        end: '2026-12-02',
        progress: 35,
        color: 4,
        assignee: 'Leo Martins',
        dependsOn: ['visual']
      },
      {
        id: 'api',
        name: 'API contract',
        group: 'Delivery',
        start: '2026-11-16',
        end: '2026-11-20',
        progress: 40,
        color: 5,
        assignee: 'Priya Nair',
        dependsOn: ['journey']
      },
      {
        id: 'frontend',
        name: 'Frontend build',
        group: 'Delivery',
        start: '2026-11-24',
        end: '2026-12-08',
        progress: 15,
        color: 6,
        assignee: 'Sam Okafor',
        dependsOn: ['prototype', 'api']
      },
      {
        id: 'content',
        name: 'Help centre content',
        group: 'Delivery',
        start: '2026-11-23',
        end: '2026-12-04',
        progress: 20,
        color: 8,
        assignee: 'Noah Kim',
        dependsOn: ['interviews']
      },
      {
        id: 'docs',
        name: 'Release notes',
        group: 'Delivery',
        start: '2026-12-07',
        end: '2026-12-11',
        progress: 0,
        color: 8,
        assignee: 'Noah Kim',
        dependsOn: ['api', 'content']
      },
      {
        id: 'qa',
        name: 'QA and accessibility',
        group: 'Delivery',
        start: '2026-12-09',
        end: '2026-12-14',
        progress: 0,
        color: 7,
        assignee: 'Rina Sato',
        dependsOn: ['frontend', 'docs']
      },
      {
        id: 'launch',
        name: 'Launch',
        group: 'Release',
        start: '2026-12-16',
        end: '2026-12-16',
        milestone: true,
        color: 'success',
        assignee: 'Maya Chen',
        dependsOn: ['qa']
      },
      {
        id: 'retro',
        name: 'Retrospective',
        group: 'Release',
        start: '2026-12-18',
        end: '2026-12-18',
        color: 2,
        assignee: 'Sam Okafor',
        dependsOn: ['launch']
      }
    ]
  }
} satisfies Meta<typeof Gantt>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The one functional Gantt: the toolbar changes the scale, table and today position. */
export const Timeline: Story = {};

/** The complete accessible table, a working-day calendar and the critical path together. */
export const CriticalPath: Story = {
  args: {
    defaultScale: 'week',
    showCritical: true,
    calendar: { workingDays: [1, 2, 3, 4, 5], holidays: ['2026-11-27'] }
  }
};

export const Empty: Story = { args: { tasks: [] } };

export const DayScale: Story = { args: { defaultScale: 'day' } };
export const WeekScale: Story = { args: { defaultScale: 'week' } };
export const MonthScale: Story = { args: { defaultScale: 'month' } };
export const QuarterScale: Story = { args: { defaultScale: 'quarter' } };
export const YearScale: Story = { args: { defaultScale: 'year' } };

/** The table lists each task's predecessors in Depends on; the timeline draws the links. */
export const Dependencies: Story = { args: { showTable: true, showCritical: false, label: 'Dependencies' } };

/** Milestones are diamonds; the release chain runs from kickoff to the public launch. */
export const Milestones: Story = {
  args: {
    label: 'Release milestones',
    defaultScale: 'month',
    showTable: true,
    tasks: [
      {
        id: 'kickoff',
        name: 'Kickoff',
        group: 'Release',
        start: '2026-11-02',
        end: '2026-11-02',
        milestone: true,
        color: 'success',
        assignee: 'Maya Chen'
      },
      {
        id: 'design-freeze',
        name: 'Design freeze',
        group: 'Release',
        start: '2026-11-20',
        end: '2026-11-20',
        milestone: true,
        color: 2,
        assignee: 'Leo Martins',
        dependsOn: ['kickoff']
      },
      {
        id: 'private-beta',
        name: 'Private beta opens',
        group: 'Release',
        start: '2026-12-04',
        end: '2026-12-04',
        milestone: true,
        color: 4,
        assignee: 'Sam Okafor',
        dependsOn: ['design-freeze']
      },
      {
        id: 'public-launch',
        name: 'Public launch',
        group: 'Release',
        start: '2026-12-16',
        end: '2026-12-16',
        milestone: true,
        color: 'success',
        assignee: 'Maya Chen',
        dependsOn: ['private-beta']
      }
    ]
  }
};

/** No change handler is passed, so bars cannot be moved, linked or created: the plan is only read. */
export const ReadOnly: Story = { args: { label: 'Release plan (read-only)', showTable: true, showProgress: true } };
