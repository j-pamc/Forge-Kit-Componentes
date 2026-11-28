import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';

const meta = {
  title: 'Data/FilterBar',
  component: FilterBar,
  tags: ['autodocs'],
  args: {
    fields: [
      { id: 'task', label: 'Task', type: 'text' },
      {
        id: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'todo', label: 'To do' },
          { value: 'doing', label: 'In progress' },
          { value: 'done', label: 'Done' }
        ]
      },
      {
        id: 'assignee',
        label: 'Assignee',
        type: 'select',
        options: [
          { value: 'ada', label: 'Ada Lovelace' },
          { value: 'grace', label: 'Grace Hopper' },
          { value: 'sam', label: 'Sam Okafor' }
        ]
      },
      { id: 'points', label: 'Points', type: 'number' },
      { id: 'due', label: 'Due date', type: 'date' },
      { id: 'active', label: 'Active', type: 'boolean' }
    ],
    count: 24
  }
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No filters yet: search, the field menu and the result count are visible. */
export const Default: Story = {};

/** Active search and two editable chips, with a matching result count. */
export const WithActiveFilters: Story = {
  args: {
    defaultValue: {
      search: 'apollo',
      filters: [
        { field: 'status', operator: 'is', value: 'doing' },
        { field: 'points', operator: 'gte', value: 3 }
      ]
    },
    count: 7
  }
};

/** One-click toggles for the views people use most. */
export const QuickFilters: Story = {
  args: {
    quickFilters: [
      { label: 'My tasks', state: { filters: [{ field: 'assignee', operator: 'is', value: 'ada' }] } },
      { label: 'Due this week', state: { filters: [{ field: 'status', operator: 'is', value: 'todo' }] } }
    ]
  }
};

/** Saved states in the presets menu. */
export const WithPresets: Story = {
  args: {
    presets: [
      { name: 'My open tasks', state: { filters: [{ field: 'assignee', operator: 'is', value: 'ada' }] } },
      { name: 'This month', state: { search: '', filters: [] } }
    ]
  }
};

/** The traditional panel form, using the same state as the chips form. */
export const Panel: Story = {
  args: {
    variant: 'panel',
    defaultValue: {
      search: 'apollo',
      filters: [{ field: 'status', operator: 'is', value: 'doing' }]
    }
  }
};

/** A panel that starts collapsed behind its summary. */
export const PanelCollapsed: Story = { args: { variant: 'panel', defaultCollapsed: true } };

/** A panel that commits every edit instead of waiting for Apply. */
export const PanelLive: Story = { args: { variant: 'panel', applyOnChange: true } };

/** A query with no matches still reports a count of zero. */
export const NoResults: Story = {
  args: { defaultValue: { search: 'nothing-matches', filters: [] }, count: 0 }
};

/** No fields to add: the Add button is disabled. */
export const EmptyFields: Story = { args: { fields: [], count: 0 } };

/** Panel mode with five CRM fields, quick filters, a saved view and a result count. */
export const Realistic: Story = {
  args: {
    variant: 'panel',
    'aria-label': 'Filter accounts',
    count: 18,
    fields: [
      { id: 'account', label: 'Account', type: 'text' },
      {
        id: 'stage',
        label: 'Stage',
        type: 'select',
        options: [
          { value: 'new', label: 'New' },
          { value: 'qualified', label: 'Qualified' },
          { value: 'won', label: 'Won' }
        ]
      },
      {
        id: 'owner',
        label: 'Owner',
        type: 'select',
        options: [
          { value: 'ada', label: 'Ada Lovelace' },
          { value: 'sam', label: 'Sam Okafor' }
        ]
      },
      { id: 'value', label: 'Deal value', type: 'number' },
      { id: 'renewal', label: 'Renewal date', type: 'date' }
    ],
    defaultValue: {
      search: 'acme',
      filters: [{ field: 'stage', operator: 'is', value: 'qualified' }]
    },
    quickFilters: [
      { label: 'My accounts', state: { filters: [{ field: 'owner', operator: 'is', value: 'ada' }] } },
      { label: 'Closing soon', state: { filters: [{ field: 'stage', operator: 'is', value: 'qualified' }] } }
    ],
    presets: [
      { name: 'Enterprise pipeline', state: { filters: [{ field: 'value', operator: 'gte', value: 50000 }] } }
    ],
    texts: { search: 'Search accounts', add: 'Add filter', results: '{count} accounts', apply: 'Apply' }
  }
};
