import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState } from './EmptyState';
import { Button } from './Button';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: { variant: 'no-data', description: 'No projects have been created yet.' }
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoData: Story = {};
export const NoResults: Story = {
  args: { variant: 'no-results', description: 'Try a different search term.' }
};
export const Error: Story = { args: { variant: 'error', description: 'Reload the page to try again.' } };
export const Offline: Story = { args: { variant: 'offline', description: 'Reconnect to sync.' } };
export const Custom: Story = {
  args: { variant: 'custom', title: 'All done', description: 'Nothing left in the queue.' }
};
export const WithTexts: Story = {
  args: { variant: 'no-data', texts: { noData: 'Nothing here yet' }, description: 'Create a project to begin.' }
};
export const Realistic: Story = {
  args: {
    variant: 'no-results',
    title: 'No tasks found',
    description: 'No tasks match owner Maya Chen and status In review.',
    texts: { noResults: 'No matching tasks' }
  }
};
export const WithActions: Story = {
  render: (args) => (
    <EmptyState
      {...args}
      variant="no-results"
      action={<Button size="sm">Clear filters</Button>}
      secondaryAction={<Button size="sm" variant="ghost">Reset search</Button>}
    />
  )
};
