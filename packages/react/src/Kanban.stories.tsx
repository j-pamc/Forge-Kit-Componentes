import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';
import { Kanban } from './Kanban';

const meta = {
  title: 'Components/Kanban',
  component: Kanban,
  tags: ['autodocs'],
  args: {
    label: 'Sprint board',
    columns: [
      { id: 'todo', title: 'To do' },
      { id: 'doing', title: 'Doing', limit: 3 },
      { id: 'review', title: 'Review', limit: 2 },
      { id: 'done', title: 'Done' }
    ],
    items: [
      {
        id: 'a',
        columnId: 'todo',
        title: 'Write onboarding spec',
        description: 'Cover the keyboard path',
        assignee: 'Ana Silva',
        priority: 'medium',
        labels: ['docs', 'a11y']
      },
      {
        id: 'b',
        columnId: 'doing',
        title: 'Build signup form',
        description: 'React implementation',
        assignee: 'Bruno Costa',
        priority: 'high',
        dueDate: '2027-01-15'
      },
      {
        id: 'c',
        columnId: 'done',
        title: 'Set up project board',
        assignee: 'Carla Dias',
        priority: 'low'
      }
    ]
  }
} satisfies Meta<typeof Kanban>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default board; use it when the team can drag and move cards freely. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default board for an editable sprint.' } } }
};

/** At the WIP limit; use a limit to stop a column growing without review. */
export const AtLimit: Story = {
  args: {
    columns: [
      { id: 'todo', title: 'To do' },
      { id: 'doing', title: 'Doing', limit: 2 },
      { id: 'done', title: 'Done' }
    ],
    items: [
      { id: 'a', columnId: 'todo', title: 'Write spec' },
      { id: 'b', columnId: 'doing', title: 'Build component' },
      { id: 'c', columnId: 'doing', title: 'Review pull request' }
    ]
  },
  parameters: { docs: { description: { story: 'Use a WIP limit to flag a column that is full.' } } }
};

/** Swimlanes; use them when work is split across teams or surfaces. */
export const WithLanes: Story = {
  args: {
    lanes: [
      { id: 'web', title: 'Web' },
      { id: 'api', title: 'API' }
    ],
    items: [
      { id: 'a', columnId: 'todo', laneId: 'web', title: 'Page layout' },
      { id: 'b', columnId: 'doing', laneId: 'web', title: 'Form validation' },
      { id: 'c', columnId: 'todo', laneId: 'api', title: 'Endpoint' },
      { id: 'd', columnId: 'done', laneId: 'api', title: 'Schema' }
    ]
  },
  parameters: { docs: { description: { story: 'Use lanes to separate work by team or surface.' } } }
};

/** Compact density; use it when many columns must fit on one screen. */
export const Compact: Story = {
  args: { density: 'compact' },
  parameters: { docs: { description: { story: 'Use compact density for a dense planning view.' } } }
};

/** Card metadata; use assignees, priorities, labels and dates to make cards scannable. */
export const WithCardMeta: Story = {
  args: {
    items: [
      {
        id: 'a',
        columnId: 'todo',
        title: 'Write spec',
        description: 'Cover the keyboard path and the drag announcements in the component spec',
        assignee: 'Ana Silva',
        dueDate: '2027-01-01',
        priority: 'high',
        labels: ['docs', 'a11y']
      },
      { id: 'b', columnId: 'doing', title: 'Build component', priority: 'medium', labels: ['react'] }
    ]
  },
  parameters: { docs: { description: { story: 'Add metadata when cards need ownership and due dates.' } } }
};

/** Empty board; use it for a new sprint with no cards yet. */
export const Empty: Story = {
  args: { items: [] },
  parameters: { docs: { description: { story: 'Show an empty board for a sprint that has not started.' } } }
};

/** Loading board; use a skeleton while cards are being fetched. */
export const Loading: Story = {
  args: { loading: true },
  parameters: { docs: { description: { story: 'Use the loading state instead of an empty board during fetch.' } } }
};

/** Read-only board; use it for a sprint snapshot that must not be edited. */
export const ReadOnly: Story = {
  args: { readOnly: true },
  parameters: { docs: { description: { story: 'Disable moves when the board is a shared snapshot.' } } }
};

/** No undo; use it when moves are already persisted elsewhere. */
export const WithoutUndo: Story = {
  args: { undo: false },
  parameters: { docs: { description: { story: 'Hide undo when the consumer handles reversals.' } } }
};

/** Sprint board with WIP limits, lanes, owners, priorities and due dates. */
export const Realistic: Story = {
  args: {
    label: 'Sprint 24 â€” CRM release',
    lanes: [
      { id: 'web', title: 'Web app' },
      { id: 'api', title: 'API' }
    ],
    columns: [
      { id: 'todo', title: 'To do', color: '#64748b' },
      { id: 'doing', title: 'Doing', limit: 3, color: '#2563eb' },
      { id: 'review', title: 'Review', limit: 2, color: '#d97706' },
      { id: 'done', title: 'Done', color: '#16a34a' }
    ],
    items: [
      {
        id: 't1',
        columnId: 'todo',
        laneId: 'web',
        title: 'Account overview page',
        description: 'Show the account team and open deals',
        assignee: 'Ana Silva',
        priority: 'high',
        labels: ['frontend', 'crm'],
        dueDate: '2026-12-08'
      },
      {
        id: 't2',
        columnId: 'doing',
        laneId: 'web',
        title: 'Contact import dialog',
        description: 'CSV mapping and validation',
        assignee: 'Bruno Costa',
        priority: 'urgent',
        labels: ['frontend'],
        dueDate: '2026-12-02'
      },
      {
        id: 't3',
        columnId: 'doing',
        laneId: 'api',
        title: 'Deal search endpoint',
        description: 'Fuzzy search with paging',
        assignee: 'Carla Dias',
        priority: 'medium',
        labels: ['backend'],
        dueDate: '2026-12-05'
      },
      {
        id: 't4',
        columnId: 'review',
        laneId: 'api',
        title: 'Activity timeline',
        description: 'Return events in chronological order',
        assignee: 'Diogo Lopes',
        priority: 'low',
        labels: ['backend']
      },
      {
        id: 't5',
        columnId: 'done',
        laneId: 'web',
        title: 'Navigation refresh',
        assignee: 'Ana Silva',
        priority: 'medium',
        labels: ['frontend']
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a team sprint with WIP limits.' } } }
};

/** Filter bar composition for teams that need to slice the board by title and column. */
export const WithFilterBar: Story = {
  render: (args) => (
    <Kanban
      {...args}
      filterBar={
        <FilterBar
          fields={[
            { id: 'title', label: 'Title', type: 'text', get: (card: { title: string }) => card.title },
            {
              id: 'column',
              label: 'Column',
              type: 'select',
              options: [
                { value: 'todo', label: 'To do' },
                { value: 'doing', label: 'Doing' },
                { value: 'done', label: 'Done' }
              ],
              get: (card: { columnId: string }) => card.columnId
            }
          ]}
        />
      }
    />
  ),
  parameters: { docs: { description: { story: 'Use a filter bar when the board holds more cards than fit on screen.' } } }
};
