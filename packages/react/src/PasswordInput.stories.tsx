import type { Meta, StoryObj } from '@storybook/react-vite';
import { PasswordInput } from './PasswordInput';

const meta = {
  title: 'Components/PasswordInput',
  component: PasswordInput,
  tags: ['autodocs'],
  args: { label: 'Password', defaultValue: 'Example-pass-1' }
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const WithStrength: Story = { args: { strength: true } };
export const MinimumStrength: Story = {
  args: { strength: true, minStrength: 3, defaultValue: 'abcdefgh1' }
};
export const Invalid: Story = {
  args: { error: 'This password is not allowed.' }
};
export const Disabled: Story = { args: { disabled: true } };
export const Required: Story = { args: { required: true } };
export const WithHint: Story = {
  args: { hint: 'At least 12 characters with a number and a symbol.' }
};
export const CustomTexts: Story = {
  args: {
    texts: {
      show: 'Show',
      hide: 'Hide',
      strength: ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']
    }
  }
};
