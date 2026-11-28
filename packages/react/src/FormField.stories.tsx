import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FormField } from './FormField';
import { Input } from './Input';

const meta = {
  title: 'Forms/FormField',
  component: FormField,
  tags: ['autodocs'],
  args: { label: 'Project name', hint: 'Shown in the workspace list', children: null }
} satisfies Meta<typeof FormField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Label above the control, with the hint linked by aria-describedby. */
export const Vertical: Story = {};

/** Label beside the control for dense settings forms. */
export const Horizontal: Story = { args: { orientation: 'horizontal' } };

/** The required marker and `required` attribute are passed to the control. */
export const Required: Story = { args: { required: true } };

/** A string `error` marks the field invalid and shows the message. */
export const WithError: Story = { args: { error: 'Project name is required' } };

/** `errorMessage` takes precedence over an `error` string. */
export const WithErrorMessage: Story = {
  args: { error: 'Old message', errorMessage: 'Use a name of at least 3 characters.' }
};

/** Boolean error without a message: invalid state, no visible reason. */
export const Invalid: Story = { args: { error: true } };

/** Control attributes land on the child, not on the wrapper. */
export const WithName: Story = {
  args: {
    label: 'Account owner',
    name: 'owner',
    id: 'account-owner',
    autoComplete: 'name',
    inputMode: 'text',
    hint: 'Used for renewal reminders'
  }
};

/** Overrides the shared required marker text. */
export const CustomRequiredText: Story = {
  args: { required: true, texts: { required: 'mandatory' } }
};

/** No label and no hint: just the wrapper. */
export const Empty: Story = { args: { label: '', hint: '' } };

/** A CRM field with a name, hint, required marker and custom texts. */
export const Realistic: Story = {
  args: {
    label: 'Renewal contact',
    hint: 'We send the renewal reminder to this person.',
    name: 'renewalContact',
    id: 'renewal-contact',
    autoComplete: 'email',
    inputMode: 'email',
    required: true,
    orientation: 'horizontal',
    texts: { required: 'required' }
  }
};

/** The render-prop exposes the ids so any control can be associated. */
export const RenderProp: Story = {
  render: () => (
    <FormField label="Description" hint="Markdown is supported">
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          rows={3}
        />
      )}
    </FormField>
  )
};

/** A controlled message appears as soon as the value is empty. */
export const ControlledError: Story = {
  render: () => {
    const [value, setValue] = useState('');
    const error = value.trim() ? undefined : 'Type something first';
    return (
      <FormField label="Comment" error={error} required>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </FormField>
    );
  }
};
