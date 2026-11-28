import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnnouncementBar } from './AnnouncementBar';

const meta = {
  title: 'Components/AnnouncementBar',
  component: AnnouncementBar,
  tags: ['autodocs'],
  args: { children: 'Version 2 is available.' }
} satisfies Meta<typeof AnnouncementBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Success: Story = { args: { variant: 'success', children: 'Your changes were saved.' } };
export const Warning: Story = { args: { variant: 'warning', children: 'Your trial ends in 3 days.' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Billing failed.' } };
export const Dismissible: Story = {
  render: (args) => <AnnouncementBar {...args} dismissible onDismiss={() => {}} />
};
export const WithAction: Story = {
  render: (args) => (
    <AnnouncementBar {...args} dismissible action="See what changed" onDismiss={() => {}} />
  )
};
export const CustomLabel: Story = {
  args: { label: 'Release notice' }
};
export const StoredDismissal: Story = {
  render: (args) => (
    <AnnouncementBar {...args} dismissible storageKey="release-2" onDismiss={() => {}} />
  )
};
