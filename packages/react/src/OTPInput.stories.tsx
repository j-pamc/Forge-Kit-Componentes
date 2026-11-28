import type { Meta, StoryObj } from '@storybook/react-vite';
import { OTPInput } from './OTPInput';

const meta = {
  title: 'Components/OTPInput',
  component: OTPInput,
  tags: ['autodocs'],
  args: { label: 'Verification code', length: 6 }
} satisfies Meta<typeof OTPInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Six digit boxes for a numeric one-time code. */
export const Numeric: Story = {};

/** A code already entered, ready to be submitted. */
export const WithValue: Story = { args: { defaultValue: '482913' } };

/** A code that may contain letters as well as digits. */
export const Alphanumeric: Story = { args: { type: 'alphanumeric' } };

/** An expired or incorrect code with a message under the boxes. */
export const Invalid: Story = { args: { error: 'That code has expired.' } };

/** A code that must be entered before the form can continue. */
export const Required: Story = { args: { required: true } };

/** Verification disabled while another check is running. */
export const Disabled: Story = { args: { disabled: true } };

/** Dense login forms. */
export const Small: Story = { args: { size: 'sm' } };

/** The default box size for a sign-in page. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly boxes on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** Boxes that hide the entered characters. */
export const Masked: Story = { args: { mask: true } };

/** A two-factor code with six digits, a hint and a full-width group. */
export const Realistic: Story = {
  args: {
    label: 'Two-factor code',
    length: 6,
    type: 'numeric',
    defaultValue: '482913',
    hint: 'Enter the 6-digit code from your authenticator app.',
    required: true,
    fullWidth: true,
    size: 'md'
  }
};
