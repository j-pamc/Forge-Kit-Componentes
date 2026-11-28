import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';
import { Button } from './Button';

const meta = {
  title: 'Feedback/Alert',
  component: Alert,
  tags: ['autodocs'],
  args: { variant: 'info', title: 'Draft saved', description: 'Your changes are stored until you submit.' }
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Success: Story = {
  args: { variant: 'success', title: 'Project saved', description: 'All changes are stored.' }
};
export const Warning: Story = {
  args: { variant: 'warning', title: 'Two tasks are overdue', description: 'Review the workload before Friday.' }
};
export const Error: Story = {
  args: { variant: 'error', title: 'Could not save', description: 'Check the highlighted fields.' }
};
export const Dismissible: Story = {
  args: { dismissible: true, title: 'Draft restored', description: 'Your unsaved changes were recovered.' }
};
export const Banner: Story = {
  args: { variant: 'banner', tone: 'info', title: 'Apollo 2.0 is available', description: 'See what changed.' }
};
export const BannerWarning: Story = {
  args: {
    variant: 'banner',
    tone: 'warning',
    title: 'Your trial ends in 3 days',
    description: 'Add a card to keep the workspace active.'
  }
};
export const BannerDismissible: Story = {
  args: {
    variant: 'banner',
    tone: 'success',
    title: 'Changes saved',
    description: 'You can dismiss this notice.',
    dismissible: true,
    persist: 'save-notice'
  }
};
export const WithLabel: Story = {
  args: {
    variant: 'banner',
    label: 'Workspace announcement',
    title: 'Scheduled maintenance',
    description: 'The API is read-only from 22:00 to 23:00.'
  }
};
export const Realistic: Story = {
  args: {
    variant: 'banner',
    tone: 'warning',
    title: 'Trial ends in 3 days',
    description: 'Add a payment method to keep Apollo active.',
    dismissible: true,
    persist: 'apollo-trial',
    label: 'Billing notice'
  }
};
export const WithAction: Story = {
  render: (args) => <Alert {...args} action={<Button variant="ghost">Retry</Button>} />
};
export const BannerWithAction: Story = {
  render: (args) => (
    <Alert
      {...args}
      variant="banner"
      action={<Button variant="ghost">See what changed</Button>}
    />
  )
};
