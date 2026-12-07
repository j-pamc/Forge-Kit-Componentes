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
export const Primary: Story = { args: { tone: 'primary', children: 'Owner' } };
export const Success: Story = { args: { tone: 'success', children: 'Paid' } };
export const Warning: Story = { args: { tone: 'warning', children: 'At risk' } };
export const Danger: Story = { args: { tone: 'danger', children: 'Failed' } };
export const Info: Story = { args: { tone: 'info', children: 'New' } };
export const Small: Story = { args: { size: 'sm', children: 'Draft' } };
export const Medium: Story = { args: { size: 'md', children: 'Active' } };
export const Dot: Story = { args: { dot: true, children: 'Online' } };
export const StatusColumn: Story = { args: { tone: 'info', children: 'In review', dot: true } };
export const CountOnIcon: Story = { args: { count: 3, max: 9 } };
export const Realistic: Story = {
  args: { tone: 'success', size: 'sm', dot: true, children: 'Paid' }
};
export const Removable: Story = {
  args: { children: 'Filter' },
  render: (args) => <Badge {...args} removable onRemove={() => {}} />
};
