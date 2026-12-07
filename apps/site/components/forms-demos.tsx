'use client';

import { useState } from 'react';
import { Button, Code, FieldGroup, Form, FormField, Input, Select, Stack, Text } from '@forgekc/react';

const plans = [
  { value: 'free', label: 'Free' },
  { value: 'team', label: 'Team' },
  { value: 'business', label: 'Business' }
];

const fieldStyle = {
  inlineSize: '100%',
  padding: 'var(--fkc-space-2) var(--fkc-space-3)',
  border: '1px solid var(--fkc-color-control-border)',
  borderRadius: 'var(--fkc-radius-md)',
  background: 'var(--fkc-color-bg)',
  color: 'var(--fkc-color-text)',
  font: 'inherit'
} as const;

/** Layer 1: the field itself renders the label, the hint and the error. */
export function FieldsDemo() {
  const [email, setEmail] = useState('ada@');
  const [plan, setPlan] = useState('team');

  return (
    <div className="site-preview">
      <Stack gap="md">
        <Input
          label="Email"
          hint="We never share it"
          error={email.includes('@') ? undefined : 'Enter an email with @'}
          required
          value={email}
          onChange={setEmail}
        />
        <Select
          label="Plan"
          hint="You can change it later"
          options={plans}
          value={plan}
          onChange={(value) => setPlan(value ?? 'team')}
        />
      </Stack>
    </div>
  );
}

/** Layer 2: Form owns submission, the summary and the double-submit guard. */
export function FormSubmitDemo() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(0);

  const nameError = name.trim() ? undefined : 'Enter a project name';
  const emailError = email.includes('@') ? undefined : 'Enter an email with @';

  const save = async () => {
    setSaving(true);
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    setSaved((count) => count + 1);
    setSaving(false);
  };

  return (
    <div className="site-preview">
      <Form onSubmit={save}>
        <Stack gap="md">
          <FormField label="Project name" hint="Shown in the sidebar" error={nameError} required>
            <Input value={name} onChange={setName} />
          </FormField>
          <FormField label="Owner email" error={emailError} required>
            <Input type="email" value={email} onChange={setEmail} />
          </FormField>
          <Button type="submit">Create project</Button>
        </Stack>
      </Form>
      <Text size="sm" color="muted">
        Submit while the fields are empty to see the summary and the focus move. Once both are valid, submit
        twice quickly: the counter rises once, because Form ignores the second submit while the promise is pending.
        {saving ? ' Saving…' : ` Submitted ${saved} time${saved === 1 ? '' : 's'}.`}
      </Text>
    </div>
  );
}

/** Layer 3: FormField wires a control that does not take label, hint and error itself. */
export function FormFieldDemo() {
  const [phone, setPhone] = useState('');
  const [attempted, setAttempted] = useState(false);
  const digits = phone.replace(/\D/g, '').length;
  const error = attempted && digits < 9 ? 'Enter at least 9 digits' : undefined;

  return (
    <div className="site-preview">
      <Stack gap="md">
        <FormField label="Phone" hint="Include the country code" error={error} required>
          {(field) => (
            <input
              id={field.id}
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-describedby={field.describedBy}
              aria-invalid={field.invalid || undefined}
              required={field.required}
              style={fieldStyle}
            />
          )}
        </FormField>
        <Stack direction="row" gap="sm">
          <Button variant="outline" onClick={() => setAttempted(true)}>
            Show error
          </Button>
          <Text size="sm" color="muted">
            This is a native input; FormField supplies its label, hint, error and ARIA.
          </Text>
        </Stack>
      </Stack>
    </div>
  );
}

/** FieldGroup: a fieldset and legend around related controls. */
export function FieldGroupDemo() {
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [attempted, setAttempted] = useState(false);
  const error =
    attempted && (!street.trim() || !city.trim()) ? 'Enter a street and a city' : undefined;

  return (
    <div className="site-preview">
      <Stack gap="md">
        <FieldGroup label="Billing address" error={error}>
          <Stack gap="sm">
            <Input label="Street" value={street} onChange={setStreet} />
            <Input label="City" value={city} onChange={setCity} />
          </Stack>
        </FieldGroup>
        <Button variant="outline" onClick={() => setAttempted(true)}>
          Show group error
        </Button>
      </Stack>
    </div>
  );
}

const comparison: Array<{ situation: string; use: string; why: string }> = [
  {
    situation: 'One control with a label, a hint and an error',
    use: 'Input, Select, Checkbox…',
    why: 'The library field already renders the frame and carries a name for collection.'
  },
  {
    situation: 'Several controls submit together',
    use: 'Form',
    why: 'It collects values by name, validates, submits and shows the error summary.'
  },
  {
    situation: 'Your own control must join the collected values',
    use: 'useFormField({ name, value, onChange })',
    why: 'Registers the value with Form and brings validate() errors back to the control.'
  },
  {
    situation: 'Your own control needs a label, hint and error',
    use: 'FormField',
    why: 'Wraps one control with the frame and the ARIA; it does not collect or submit values.'
  },
  {
    situation: 'Several controls answer one question',
    use: 'FieldGroup',
    why: 'A fieldset and a legend name the group; an optional group error is linked to the fieldset.'
  },
  {
    situation: 'One control, no submit',
    use: 'The control on its own',
    why: 'Neither Form nor FormField adds anything the library field already does.'
  }
];

/** The "use X when" table for the Forms guide. */
export function FormsComparison() {
  return (
    <div className="site-api-scroll" role="region" aria-label="When to use each forms layer" tabIndex={0}>
      <table className="site-api-table">
        <caption className="fkc-visually-hidden">When to use each forms layer</caption>
        <thead>
          <tr>
            <th scope="col">Situation</th>
            <th scope="col">Use</th>
            <th scope="col">Why</th>
          </tr>
        </thead>
        <tbody>
          {comparison.map((row) => (
            <tr key={row.situation}>
              <th scope="row">{row.situation}</th>
              <td>
                <Code>{row.use}</Code>
              </td>
              <td>{row.why}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
