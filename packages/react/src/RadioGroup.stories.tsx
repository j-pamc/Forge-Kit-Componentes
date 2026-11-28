import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from './RadioGroup';

const meta = {
  title: 'Forms/RadioGroup',
  component: RadioGroup,
  tags: ['autodocs'],
  args: {
    label: 'Plan',
    defaultValue: 'basic',
    options: [
      { value: 'basic', label: 'Basic' },
      { value: 'pro', label: 'Pro' },
      { value: 'team', label: 'Team', disabled: true }
    ]
  }
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One choice from a short list, with a default selection. */
export const Default: Story = {};

/** A different saved choice selected when the form opens. */
export const WithValue: Story = { args: { defaultValue: 'pro' } };

/** A missing choice with a message under the group. */
export const Invalid: Story = { args: { error: 'Pick a plan' } };

/** A choice that must be made before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** A group whose choices are all locked. */
export const Disabled: Story = { args: { disabled: true } };

/** Dense settings forms. */
export const Small: Story = { args: { size: 'sm' } };

/** The default size for a short list of choices. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly choices on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** Two or three choices that fit on one row. */
export const Horizontal: Story = { args: { orientation: 'horizontal' } };

/** A billing plan with a saved choice, a hint and an unavailable tier. */
export const Realistic: Story = {
  args: {
    label: 'Billing plan',
    hint: 'You can change the plan later in project settings.',
    defaultValue: 'pro',
    required: true,
    size: 'md',
    options: [
      { value: 'basic', label: 'Basic — up to 3 projects' },
      { value: 'pro', label: 'Pro — unlimited projects' },
      { value: 'team', label: 'Team — shared workspaces', disabled: true }
    ]
  }
};
