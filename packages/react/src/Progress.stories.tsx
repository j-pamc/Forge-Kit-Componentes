import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from './Progress';

const meta = {
  title: 'Feedback/Progress',
  component: Progress,
  tags: ['autodocs'],
  args: { value: 40, label: 'Sprint progress' }
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bar: Story = {};
export const WithValue: Story = { args: { showValue: true } };
export const Success: Story = { args: { variant: 'success', value: 100, showValue: true } };
export const Danger: Story = { args: { variant: 'danger', value: 15, showValue: true } };
export const Indeterminate: Story = { args: { indeterminate: true } };
export const Segments: Story = {
  args: { value: 3, max: 4, showValue: true, label: 'Release steps' }
};
export const Circle: Story = { args: { shape: 'circle' } };
export const Ring: Story = { args: { shape: 'ring', value: 60, showValue: true } };
export const Spinner: Story = { args: { shape: 'spinner', size: 'md', label: 'Saving…' } };
export const SpinnerSmall: Story = { args: { shape: 'spinner', size: 'sm', label: 'Loading…' } };
export const SpinnerLarge: Story = { args: { shape: 'spinner', size: 'lg', label: 'Please wait…' } };
export const Realistic: Story = {
  args: {
    value: 68,
    max: 100,
    label: 'Apollo release',
    showValue: true,
    variant: 'success',
    shape: 'bar',
    size: 'md'
  }
};
