import type { Meta, StoryObj } from '@storybook/react-vite';
import { Timeline } from './Timeline';

const meta = {
  title: 'Components/Timeline',
  component: Timeline,
  tags: ['autodocs'],
  args: {
    label: 'Project history',
    items: [
      { id: 'a', title: 'Apollo created', time: '2026-11-10', description: 'Maya Chen set the deadline.' },
      { id: 'b', title: 'Design approved', time: '2026-11-11' },
      { id: 'c', title: 'Build started', time: '2026-11-12', tone: 'success' }
    ]
  }
} satisfies Meta<typeof Timeline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Start: Story = {};
export const Alternate: Story = { args: { align: 'alternate' } };
export const Reversed: Story = { args: { reverse: true } };
export const Success: Story = {
  args: { items: [{ id: 'a', title: 'Payment received', time: '2026-11-10', tone: 'success' }] }
};
export const Warning: Story = {
  args: { items: [{ id: 'a', title: 'Delayed at customs', time: '2026-11-10', tone: 'warning' }] }
};
export const Danger: Story = {
  args: { items: [{ id: 'a', title: 'Delivery failed', time: '2026-11-10', tone: 'danger' }] }
};
export const WithIcon: Story = {
  args: {
    items: [
      { id: 'a', title: 'Order placed', time: '2026-11-10', icon: 'check' },
      { id: 'b', title: 'Shipped', time: '2026-11-12', icon: 'alert' }
    ]
  }
};
export const WithoutTime: Story = {
  args: { items: [{ id: 'a', title: 'Draft created', description: 'No date recorded yet.' }] }
};
export const Realistic: Story = {
  args: {
    label: 'Apollo activity',
    align: 'start',
    items: [
      { id: 'created', title: 'Project created', time: '2026-11-02', description: 'Maya Chen, owner.' },
      { id: 'scope', title: 'Scope agreed', time: '2026-11-06', icon: 'check', tone: 'success' },
      { id: 'delay', title: 'API delayed', time: '2026-11-16', tone: 'warning', description: 'Waiting on the vendor.' },
      { id: 'blocked', title: 'Build blocked', time: '2026-11-20', tone: 'danger' },
      { id: 'resume', title: 'Build resumed', time: '2026-11-24', icon: 'check', tone: 'success' }
    ]
  }
};
