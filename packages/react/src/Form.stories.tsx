import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Form } from './Form';
import { FormField } from './FormField';
import { Input } from './Input';
import { Button } from './Button';
import { Alert } from './Alert';

const meta = {
  title: 'Forms/Form',
  component: Form,
  tags: ['autodocs']
} satisfies Meta<typeof Form>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [name, setName] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [done, setDone] = useState(false);
  const error = attempted && !name.trim() ? 'Project name is required' : undefined;
  return (
    <Form
      onSubmit={() => {
        setAttempted(true);
        if (name.trim()) setDone(true);
      }}
    >
      <FormField label="Project name" required error={error}>
        <Input value={name} onChange={setName} />
      </FormField>
      <Button type="submit">Create project</Button>
      {done ? <Alert variant="success" title="Project created" /> : null}
    </Form>
  );
}

/** An empty form; submitting is always prevented (SPA principle, ADR-0004). */
export const Default: Story = { args: { children: 'Project details for Apollo.' } };

/** Values written into named controls by `name` on mount. */
export const WithValues: Story = {
  args: {
    defaultValues: { name: 'Apollo rollout', owner: 'Ada Lovelace', priority: 'high' },
    children: 'Edit the saved values in place.'
  }
};

/** Overrides for the error-summary and failed-submit texts. */
export const WithTexts: Story = {
  args: {
    texts: { errorSummary: 'Fix these fields', submitFailed: 'Could not save the project' },
    children: 'Submitting shows the custom summary when validation fails.'
  }
};

/** Double-submit protection is on by default; this turns it off. */
export const AllowDoubleSubmit: Story = {
  args: { preventDoubleSubmit: false, children: 'Repeated submits are allowed here.' }
};

/** Ask the browser to confirm before leaving a dirty form. */
export const ConfirmOnLeave: Story = {
  args: { confirmOnLeave: true, children: 'Edit a field, then try to navigate away.' }
};

/** A form with no fields yet. */
export const Empty: Story = { args: { children: '' } };

/** A CRM project form with saved values, custom messages and leave protection. */
export const Realistic: Story = {
  args: {
    defaultValues: { project: 'Apollo rollout', owner: 'ada', priority: 'high', budget: 120000 },
    texts: { errorSummary: 'Please review the highlighted fields', submitFailed: 'Could not save the project' },
    confirmOnLeave: true,
    preventDoubleSubmit: true,
    children: 'New project · Owner: Ada Lovelace · Priority: High · Budget: 120,000'
  }
};

/** Submitting empty shows the error summary and focuses the first invalid field. */
export const ValidationAndSummary: Story = { render: () => <Demo /> };

/** A working form with a named field and a submit button. */
export const SpaSubmission: Story = {
  render: () => (
    <Form onSubmit={() => {}}>
      <FormField label="Name">
        <Input />
      </FormField>
      <Button type="submit">Submit</Button>
    </Form>
  )
};
