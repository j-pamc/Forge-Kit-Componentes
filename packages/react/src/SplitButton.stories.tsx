import type { Meta, StoryObj } from '@storybook/react-vite';
import { SplitButton } from './SplitButton';

const meta = {
  title: 'Components/SplitButton',
  component: SplitButton,
  tags: ['autodocs'],
  args: {
    label: 'Save',
    items: [
      { id: 'draft', label: 'Save as draft', onSelect: () => {} },
      { id: 'copy', label: 'Save a copy', onSelect: () => {} }
    ]
  }
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };
export const Disabled: Story = { args: { disabled: true } };
export const WithDisabledItem: Story = {
  args: {
    items: [
      { id: 'draft', label: 'Save as draft', onSelect: () => {} },
      { id: 'copy', label: 'Save a copy', onSelect: () => {}, disabled: true }
    ]
  }
};
