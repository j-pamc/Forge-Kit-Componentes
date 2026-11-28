import type { Meta, StoryObj } from '@storybook/react-vite';
import { Combobox } from './Combobox';

const people = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'edsger', label: 'Edsger Dijkstra' }
];

const meta = {
  title: 'Forms/Combobox',
  component: Combobox,
  tags: ['autodocs'],
  args: { label: 'Assignee', options: people }
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LocalFilter: Story = {};
export const MinChars: Story = { args: { minChars: 2 } };
export const AllowCustomValue: Story = { args: { allowCustomValue: true } };
export const Multiple: Story = {
  args: { multiple: true, label: 'Reviewers', defaultValues: ['ada', 'grace'], placeholder: 'Search people…' }
};
export const WithError: Story = { args: { error: 'Pick an assignee' } };
export const Remote: Story = {
  args: {
    options: undefined,
    onSearch: (query: string) =>
      people.filter((person) => person.label.toLowerCase().includes(query.toLowerCase()))
  }
};
