import type { Meta, StoryObj } from '@storybook/react-vite';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Forms/Checkbox Field',
  component: Checkbox,
  tags: ['autodocs'],
  args: { label: 'Send me status notifications' }
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single opt-in the user can turn on or off. */
export const Default: Story = {};

/** An option that is already selected when the form opens. */
export const WithValue: Story = { args: { defaultChecked: true } };

/** A parent box for a partially selected group of options. */
export const Indeterminate: Story = { args: { indeterminate: true } };

/** A required consent or validation that failed; show the reason below the box. */
export const Invalid: Story = {
  args: { label: 'I accept the terms of service', error: 'Accept the terms to continue' }
};

/** An opt-in without which the form cannot be submitted. */
export const Required: Story = { args: { required: true } };

/** An option that cannot be changed, with the reason given nearby. */
export const Disabled: Story = { args: { disabled: true } };

/** Dense settings lists. */
export const Small: Story = { args: { size: 'sm', defaultChecked: true } };

/** The default size for standalone options. */
export const Medium: Story = { args: { size: 'md', defaultChecked: true } };

/** Touch-friendly settings on small screens. */
export const Large: Story = { args: { size: 'lg', defaultChecked: true } };

/** An option whose consequences need a short explanation. */
export const WithHint: Story = {
  args: { label: 'Include diagnostic reports', hint: 'Sent in the weekly digest, at most once a day.' }
};

/** A notification preference with a helpful hint and a checked default. */
export const Realistic: Story = {
  args: {
    label: 'Notify me when a task is assigned to me',
    hint: 'Included in the daily workspace digest.',
    defaultChecked: true,
    required: true,
    size: 'md'
  }
};
