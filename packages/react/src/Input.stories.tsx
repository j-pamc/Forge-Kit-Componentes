import type { Meta, StoryObj } from '@storybook/react-vite';
import { Input } from './Input';

const meta = {
  title: 'Forms/Input',
  component: Input,
  tags: ['autodocs'],
  args: { label: 'Project name', placeholder: 'e.g. Apollo' }
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A short free-text field with a label and a placeholder. */
export const Default: Story = {};

/** A saved value loaded into the field. */
export const WithValue: Story = { args: { defaultValue: 'Apollo' } };

/** A field that cannot be edited while the form is submitting. */
export const Disabled: Story = { args: { disabled: true } };

/** A value that can be read and copied but not changed. */
export const ReadOnly: Story = { args: { defaultValue: 'Apollo', readOnly: true } };

/** A missing or malformed value with a message under the field. */
export const Invalid: Story = { args: { error: 'Project name is required' } };

/** A field that must be filled before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense filter bars. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for a form field. */
export const Large: Story = { args: { size: 'lg' } };

/** A password field with the built-in strength meter. */
export const PasswordWithStrength: Story = {
  args: { label: 'Password', type: 'password', strength: true, hint: 'At least 8 characters' }
};

/** A phone number collected with a fixed-format mask. */
export const Masked: Story = {
  args: { label: 'Phone', mask: '+244 999 999 999', unmask: true, hint: 'Include the country code' }
};

/** A long text answer that grows with its content. */
export const Multiline: Story = {
  args: {
    label: 'Notes',
    multiline: true,
    rows: 4,
    autoResize: true,
    maxRows: 10,
    showCount: true,
    maxLength: 280
  }
};

/** A project website field with a floating label, add-ons, a counter and a hint. */
export const Realistic: Story = {
  args: {
    label: 'Project website',
    type: 'url',
    floatLabel: true,
    addonBefore: 'https://',
    addonAfter: '.com',
    defaultValue: 'forgekit',
    showCount: true,
    maxLength: 60,
    required: true,
    hint: 'Shown on the project card and public links.',
    size: 'md'
  }
};

/** Extra context under the field. */
export const WithHint: Story = { args: { hint: 'Shown in the workspace list' } };

/** A saved value the user can clear in one click. */
export const Clearable: Story = { args: { defaultValue: 'Apollo', clearable: true } };

/** A floating label that moves into the field on focus or value. */
export const FloatLabel: Story = {
  args: { label: 'Email', type: 'email', floatLabel: true, prefix: '@' }
};

/** Fixed text attached before and after the input. */
export const WithAddons: Story = {
  args: { label: 'Website', addonBefore: 'https://', addonAfter: '.com' }
};

/** A character counter for a field with a hard limit. */
export const WithCounter: Story = {
  args: { label: 'Bio', showCount: true, maxLength: 120, defaultValue: 'Short bio' }
};

/** A masked password without a strength meter. */
export const Password: Story = { args: { type: 'password', defaultValue: 'secret' } };
