import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListGroup } from './ListGroup';

const meta = {
  title: 'Components/ListGroup',
  component: ListGroup,
  tags: ['autodocs'],
  args: {
    label: 'Projects',
    items: [
      { id: 'apollo', title: 'Apollo', description: '3 open tasks' },
      { id: 'borealis', title: 'Borealis', description: 'On hold' },
      { id: 'cetus', title: 'Cetus', description: 'Shipped last week' }
    ]
  }
} satisfies Meta<typeof ListGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bordered: Story = {};
export const Plain: Story = { args: { variant: 'plain' } };
export const Flush: Story = { args: { variant: 'flush' } };
export const Small: Story = { args: { size: 'sm' } };
export const Selected: Story = { args: { defaultSelected: 'borealis' } };
export const Disabled: Story = {
  args: {
    items: [
      { id: 'apollo', title: 'Apollo', description: '3 open tasks' },
      { id: 'borealis', title: 'Borealis', description: 'On hold', disabled: true },
      { id: 'cetus', title: 'Cetus', description: 'Shipped last week' }
    ]
  }
};
export const WithLinks: Story = {
  args: {
    label: 'Shortcuts',
    items: [
      { id: 'tasks', title: 'My tasks', description: 'Assigned to you', href: '/tasks' },
      { id: 'reports', title: 'Reports', description: 'Weekly export', href: '/reports' }
    ]
  }
};
export const Realistic: Story = {
  args: {
    label: 'Workspace projects',
    variant: 'bordered',
    size: 'md',
    defaultSelected: 'apollo',
    items: [
      { id: 'apollo', title: 'Apollo', description: 'Maya Chen · 3 open tasks' },
      { id: 'borealis', title: 'Borealis', description: 'On hold · owner unknown', disabled: true },
      { id: 'cetus', title: 'Cetus', description: 'Shipped 20 November · 12 tasks' }
    ]
  }
};
export const Ordered: Story = {
  args: {
    label: 'Steps',
    ordered: true,
    items: [
      { id: 'plan', title: 'Plan', description: 'Agree the scope' },
      { id: 'build', title: 'Build', description: 'Ship the first version' },
      { id: 'review', title: 'Review', description: 'Check with the team' }
    ]
  }
};
export const Reorderable: Story = {
  args: {
    label: 'Team',
    reorderable: true,
    items: [
      { id: 'ada', title: 'Ada', description: 'Engineering' },
      { id: 'grace', title: 'Grace', description: 'Operations' },
      { id: 'linus', title: 'Linus', description: 'Platform', disabled: true }
    ]
  }
};
export const ReorderableWithControls: Story = {
  args: {
    label: 'Queue',
    reorderable: true,
    reorderControls: true,
    defaultSelected: 'grace',
    items: [
      { id: 'ada', title: 'Ada', description: 'First in line' },
      { id: 'grace', title: 'Grace', description: 'Selected' },
      { id: 'linus', title: 'Linus', description: 'Last in line' }
    ]
  }
};
