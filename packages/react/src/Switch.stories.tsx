import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './Switch';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: { label: 'Require review before merge', checked: true }
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A setting that is enabled. */
export const On: Story = {};

/** The same setting turned off. */
export const Off: Story = { args: { checked: false } };

/** A setting that breaks a policy, with a message under the control. */
export const Invalid: Story = {
  args: { checked: false, error: 'Review is required for protected projects' }
};

/** A locked setting that cannot be toggled. */
export const Disabled: Story = { args: { disabled: true } };

/** A setting whose change is being saved; toggling is blocked. */
export const Loading: Story = { args: { loading: true } };

/** Dense settings lists. */
export const Small: Story = { args: { size: 'sm' } };

/** The default size for a settings row. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly control on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** Labels that spell out the current state. */
export const WithStateLabels: Story = {
  args: { checked: false, onLabel: 'On', offLabel: 'Off' }
};

/** A project merge policy with an explanation and explicit state labels. */
export const Realistic: Story = {
  args: {
    label: 'Require review before merge',
    checked: true,
    hint: 'Applies to pull requests opened in this project.',
    onLabel: 'Required',
    offLabel: 'Optional',
    size: 'md'
  }
};
