import type { Meta, StoryObj } from '@storybook/react-vite';
import { Radio } from './Radio';

const meta = {
  title: 'Forms/Radio',
  component: Radio,
  tags: ['autodocs'],
  args: { label: 'Pro plan', name: 'plan', value: 'pro' }
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An unselected radio with a visible label and a native name/value pair. */
export const Default: Story = {};

/** The selected option in a group. */
export const Checked: Story = { args: { checked: true } };

/** An unavailable option. */
export const Disabled: Story = { args: { disabled: true } };

/** A disabled option that is still selected. */
export const DisabledChecked: Story = { args: { checked: true, disabled: true } };

/** The label can be omitted when an aria-label names the control. */
export const WithAriaLabel: Story = {
  args: { label: '', 'aria-label': 'Pro plan', checked: true }
};

/** aria-invalid exposes a failed validation to assistive technology. */
export const Invalid: Story = { args: { checked: false, 'aria-invalid': 'true' } };

/** A tip explains what the option includes. */
export const WithTooltip: Story = {
  args: { tooltip: 'Unlimited projects and shared workspaces' }
};

/** One option from a CRM billing plan with a saved choice. */
export const Realistic: Story = {
  args: {
    label: 'Team plan — shared workspaces, 10 seats',
    name: 'billingPlan',
    value: 'team',
    checked: true,
    tooltip: 'Recommended for teams with more than 10 collaborators.'
  }
};
