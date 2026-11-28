import type { Meta, StoryObj } from '@storybook/react-vite';
import { MultiSelect } from './MultiSelect';

const meta = {
  title: 'Components/MultiSelect',
  component: MultiSelect,
  tags: ['autodocs'],
  args: {
    label: 'Assignees',
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing' },
      { value: 'grace', label: 'Grace Hopper' }
    ]
  }
} satisfies Meta<typeof MultiSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = { args: { size: 'sm' } };

export const Large: Story = { args: { size: 'lg' } };

export const WithSelection: Story = { args: { defaultValue: ['ada'] } };

export const SelectAll: Story = {
  args: { selectAll: true, defaultValue: ['ada', 'alan'] }
};

export const LimitReached: Story = {
  args: { maxSelections: 2, defaultValue: ['ada', 'alan'] }
};

export const Invalid: Story = {
  args: { error: true, errorMessage: 'Choose at least one assignee.' }
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: ['ada'] }
};

export const WithHint: Story = {
  args: { hint: 'Use the arrow keys and Enter to add or remove people.' }
};

export const EmptyResult: Story = {
  args: { defaultValue: ['grace'], placeholder: 'Type to filter' }
};
