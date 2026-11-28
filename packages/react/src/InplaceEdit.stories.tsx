import type { Meta, StoryObj } from '@storybook/react-vite';
import { InplaceEdit } from './InplaceEdit';

const meta = {
  title: 'Components/InplaceEdit',
  component: InplaceEdit,
  tags: ['autodocs'],
  args: { label: 'Project name', defaultValue: 'Apollo rollout' }
} satisfies Meta<typeof InplaceEdit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An uncontrolled value: click it to edit, Enter saves, Escape cancels. */
export const Default: Story = {};

/** Empty display state with a prompt. */
export const Placeholder: Story = {
  args: { defaultValue: '', placeholder: 'Set a project name' }
};

/** A controlled value supplied by the host. */
export const WithValue: Story = { args: { value: 'Apollo rollout' } };

/** The display button cannot be activated. */
export const Disabled: Story = { args: { disabled: true } };

/** Blur cancels the draft and restores the value. */
export const CancelOnBlur: Story = { args: { saveOnBlur: false } };

/** A textarea with Ctrl+Enter to confirm. */
export const Multiline: Story = {
  args: { defaultValue: 'First line\nSecond line', multiline: true }
};

/** An external error message marks the value invalid. */
export const Error: Story = { args: { defaultValue: '', error: 'A project name is required' } };

/** Invalid state without a message. */
export const Invalid: Story = { args: { error: true } };

/** Overrides for the Edit, Editing, Saved and Invalid texts. */
export const CustomTexts: Story = {
  args: {
    texts: { edit: 'Rename', editing: 'Renaming…', saved: 'Renamed', canceled: 'Cancelled' }
  }
};

/** A tip explains why the field is read-only in this view. */
export const WithTooltip: Story = {
  args: { disabled: true, tooltip: 'Only the account owner can rename this project.' }
};

/** A CRM client name with a saved value, a prompt and custom announcements. */
export const Realistic: Story = {
  args: {
    label: 'Client name',
    defaultValue: 'Acme Corporation',
    placeholder: 'Enter the client name',
    texts: { edit: 'Edit client', saved: 'Client name saved', canceled: 'Edit cancelled' },
    tooltip: 'This name appears on every deal for the account.'
  }
};
