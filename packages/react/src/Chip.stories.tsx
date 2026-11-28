import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chip } from './Chip';

const meta = {
  title: 'Components/Chip',
  component: Chip,
  tags: ['autodocs'],
  args: { label: 'Design' }
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Outlined: Story = {};
export const Filled: Story = { args: { variant: 'filled' } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md', label: 'Backend' } };
export const Selected: Story = { args: { selected: true, label: 'Design' } };
export const Disabled: Story = { args: { disabled: true, label: 'Archived' } };
export const WithIcon: Story = { args: { icon: '★', label: 'Starred' } };
export const RemovableFilter: Story = {
  args: { label: 'Design', variant: 'outlined' },
  parameters: { docs: { description: { story: 'Pass onRemove to show the remove button.' } } }
};
export const SelectableChipGroup: Story = {
  args: { label: 'Design', defaultSelected: true, variant: 'outlined' }
};
export const Realistic: Story = {
  args: {
    label: 'High priority',
    variant: 'filled',
    size: 'sm',
    icon: '!',
    defaultSelected: true
  }
};
export const Removable: Story = {
  args: { label: 'Design' },
  render: (args) => <Chip {...args} onRemove={() => {}} />
};
