import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toggler } from './Toggler';

const meta = {
  title: 'Components/Toggler',
  component: Toggler,
  tags: ['autodocs'],
  args: { children: 'Bold' }
} satisfies Meta<typeof Toggler>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Outline: Story = {};
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Filled: Story = { args: { variant: 'filled' } };
export const Pressed: Story = { args: { defaultPressed: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };
