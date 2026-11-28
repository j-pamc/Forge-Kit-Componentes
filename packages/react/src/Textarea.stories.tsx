import type { Meta, StoryObj } from '@storybook/react-vite';
import { Textarea } from './Textarea';

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  tags: ['autodocs'],
  args: { label: 'Description', rows: 4 }
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithCount: Story = { args: { maxLength: 120, showCount: true } };
export const WithError: Story = { args: { error: 'Describe the change first' } };
export const AutoResize: Story = { args: { autoResize: true, rows: 3 } };
export const Disabled: Story = { args: { disabled: true } };
