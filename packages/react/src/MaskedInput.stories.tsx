import type { Meta, StoryObj } from '@storybook/react-vite';
import { MaskedInput } from './MaskedInput';

const meta = {
  title: 'Forms/MaskedInput',
  component: MaskedInput,
  tags: ['autodocs'],
  args: { label: 'Phone', mask: '(999) 999-9999' }
} satisfies Meta<typeof MaskedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithHint: Story = { args: { hint: 'Include the area code' } };
export const WithError: Story = { args: { error: 'Phone number is incomplete' } };
export const Required: Story = { args: { required: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };
export const DateMask: Story = { args: { label: 'Date', mask: '99/99/9999' } };
export const RawFormValue: Story = { args: { name: 'phone', unmask: true } };
