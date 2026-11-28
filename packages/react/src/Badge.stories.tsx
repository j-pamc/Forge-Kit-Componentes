import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: { children: 'In review' }
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};
export const Primary: Story = { args: { variant: 'primary', children: 'Owner' } };
export const Success: Story = { args: { variant: 'success', children: 'Paid' } };
export const Warning: Story = { args: { variant: 'warning', children: 'At risk' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Failed' } };
export const Info: Story = { args: { variant: 'info', children: 'New' } };
export const Small: Story = { args: { size: 'sm', children: 'Draft' } };
export const Medium: Story = { args: { size: 'md', children: 'Active' } };
export const Dot: Story = { args: { dot: true, children: 'Online' } };
export const StatusColumn: Story = { args: { variant: 'info', children: 'In review', dot: true } };
export const CountOnIcon: Story = { args: { count: 3, max: 9 } };
export const Realistic: Story = {
  args: { variant: 'success', size: 'sm', dot: true, children: 'Paid' }
};
export const Removable: Story = {
  args: { children: 'Filter' },
  render: (args) => <Badge {...args} removable onRemove={() => {}} />
};
