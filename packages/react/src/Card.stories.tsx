import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';

const meta = {
  title: 'Components/Card',
  component: Card,
  tags: ['autodocs'],
  args: {
    header: 'Project Apollo',
    footer: 'Updated 2 hours ago',
    children: 'Three open tasks and one blocked.'
  }
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Outlined: Story = { args: { variant: 'outlined' } };
export const Elevated: Story = { args: { variant: 'elevated' } };
export const Filled: Story = { args: { variant: 'filled' } };
export const NoPadding: Story = { args: { padding: 'none' } };
export const SmallPadding: Story = { args: { padding: 'sm' } };
export const MediumPadding: Story = { args: { padding: 'md' } };
export const LargePadding: Story = { args: { padding: 'lg' } };
export const WithMedia: Story = { args: { media: 'Sprint burndown chart' } };
export const WithActions: Story = { args: { actions: 'Open project' } };
export const Realistic: Story = {
  args: {
    variant: 'elevated',
    padding: 'lg',
    header: 'Apollo',
    children: 'Three open tasks and one blocked. Lead: Maya Chen.',
    footer: 'Due 11 December',
    actions: 'Open project'
  }
};
