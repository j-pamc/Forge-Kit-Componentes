import type { DocsPageDef } from '../docs';

const collectCode = `'use client';

import { useRef, useState } from 'react';
import {
  Button,
  CheckboxGroup,
  Form,
  FormField,
  Input,
  Select,
  Slider,
  Stack,
  Text,
  useFormField,
  type FormHelpers,
  type FormValues
} from '@forgekc/react';

const defaultValues: FormValues = {
  name: 'Ada Lovelace',
  contact: { email: 'ada@example.com' },
  role: 'developer',
  skills: ['react'],
  experience: 3
};

const roles = [
  { value: 'developer', label: 'Developer' },
  { value: 'designer', label: 'Designer' },
  { value: 'manager', label: 'Manager' }
];

const skillOptions = [
  { value: 'react', label: 'React' },
  { value: 'a11y', label: 'Accessibility' },
  { value: 'css', label: 'CSS' }
];

const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');
const listOf = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);
const contactOf = (values: FormValues): FormValues => {
  const contact = values.contact;
  return contact !== null && typeof contact === 'object' && !Array.isArray(contact)
    ? (contact as FormValues)
    : {};
};

const jsonStyle = {
  margin: 0,
  padding: 'var(--fkc-space-3)',
  borderRadius: 'var(--fkc-radius-sm)',
  background: 'var(--fkc-color-surface-sunken)',
  whiteSpace: 'pre-wrap',
  font: 'inherit'
} as const;

/** Live proof that named library controls and a useFormField control are all collected. */
export function CollectValuesDemo() {
  const [values, setValues] = useState<FormValues>(defaultValues);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitted, setSubmitted] = useState<FormValues | null>(null);
  const helpersRef = useRef<FormHelpers | null>(null);
  const [experience, setExperience] = useState(3);

  const validate = (current: FormValues) => {
    const next: Record<string, string | undefined> = {};
    if (!textOf(current.name).trim()) next.name = 'Name is required';
    if (!textOf(contactOf(current).email).includes('@')) {
      next['contact.email'] = 'Enter an email with @';
    }
    if (!textOf(current.role)) next.role = 'Choose a role';
    if (listOf(current.skills).length === 0) next.skills = 'Pick at least one skill';
    if (!Number(current.experience)) next.experience = 'Experience must be at least 1 year';
    setErrors(next);
    return next;
  };

  const reset = () => {
    helpersRef.current?.reset();
    setValues(defaultValues);
    setErrors({});
    setSubmitted(null);
    setExperience(3);
  };

  return (
    <div className="site-preview">
      <Stack gap="md">
        <Form
          defaultValues={defaultValues}
          values={values}
          onValuesChange={setValues}
          validate={validate}
          onSubmit={(current, helpers) => {
            helpersRef.current = helpers;
            setSubmitted(current);
          }}
        >
          <Stack gap="md">
            <Input
              label="Name"
              name="name"
              error={errors.name}
              value={textOf(values.name)}
              onChange={(next) => setValues((prev) => ({ ...prev, name: next }))}
            />
            <Input
              label="Contact email"
              type="email"
              name="contact.email"
              error={errors['contact.email']}
              value={textOf(contactOf(values).email)}
              onChange={(next) =>
                setValues((prev) => ({ ...prev, contact: { ...contactOf(prev), email: next } }))
              }
            />
            <Select
              label="Role"
              name="role"
              options={roles}
              error={errors.role}
              value={textOf(values.role)}
              onChange={(next: string | undefined) =>
                setValues((prev) => ({ ...prev, role: next ?? '' }))
              }
            />
            <CheckboxGroup
              label="Skills"
              name="skills"
              options={skillOptions}
              error={errors.skills}
              value={listOf(values.skills)}
              onChange={(next) => setValues((prev) => ({ ...prev, skills: next }))}
            />
            <ExperienceSlider value={experience} onChange={setExperience} />
            <Stack direction="row" gap="sm">
              <Button type="submit">Submit</Button>
              <Button type="button" variant="outline" onClick={reset}>
                Reset
              </Button>
            </Stack>
          </Stack>
        </Form>
        {submitted ? (
          <div>
            <Text as="p" size="sm" color="muted">
              Values received by onSubmit:
            </Text>
            <pre style={jsonStyle}>{JSON.stringify(submitted, null, 2)}</pre>
          </div>
        ) : (
          <Text size="sm" color="muted">
            Submit to see the collected values. Clear a field and submit again to see validation errors
            on the field and in the summary.
          </Text>
        )}
      </Stack>
    </div>
  );
}

/** A library Slider is a custom control, so it joins the Form with useFormField. */
function ExperienceSlider({
  value,
  onChange
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const field = useFormField({
    name: 'experience',
    value,
    onChange,
    label: 'Years of experience'
  });

  return (
    <Slider
      id={field.id}
      tabIndex={-1}
      label="Years of experience"
      hint="A custom control joined with useFormField"
      min={0}
      max={20}
      value={value}
      error={field.error}
      showValue
      onChange={(next) => onChange(Number(next))}
    />
  );
}`;

const customCode = `'use client';

import { useRef, useState } from 'react';
import {
  Button,
  CheckboxGroup,
  Form,
  FormField,
  Input,
  Select,
  Slider,
  Stack,
  Text,
  useFormField,
  type FormHelpers,
  type FormValues
} from '@forgekc/react';

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
}

/** One control, used twice below: plain in useFormField, framed by FormField. */
function StarRating({
  value,
  onChange,
  label,
  id,
  invalid,
  describedBy
}: StarRatingProps) {
  return (
    <div
      id={id}
      tabIndex={-1}
      role="group"
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      style={{ display: 'flex', gap: 'var(--fkc-space-1)' }}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={\`\${star} star\${star === 1 ? '' : 's'}\`}
          aria-pressed={value === star}
          onClick={() => onChange(star)}
          style={{
            border: 0,
            background: 'transparent',
            cursor: 'pointer',
            fontSize: '1.5rem',
            padding: 0
          }}
        >
          {value >= star ? '★' : '☆'}
        </button>
      ))}
    </div>
  );
}

/** The hook must run inside a Form; this child is rendered inside one. */
function RatingJoinedToForm({
  value,
  onChange
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const field = useFormField({ name: 'rating', value, onChange, label: 'Rating' });
  return (
    <div>
      <StarRating
        id={field.id}
        value={value}
        onChange={onChange}
        label="Rating"
        invalid={field.invalid}
        describedBy={field.describedBy}
      />
      {field.error ? (
        <span id={field.errorId} style={{ color: 'var(--fkc-color-danger)' }}>
          {field.error}
        </span>
      ) : null}
    </div>
  );
}

export function CustomControlDemo() {
  const [rating, setRating] = useState(0);
  const [framedRating, setFramedRating] = useState(0);
  const [showError, setShowError] = useState(false);
  const [submitted, setSubmitted] = useState<FormValues | null>(null);
  const framedError = showError && framedRating === 0 ? 'Pick a rating' : undefined;

  return (
    <div className="site-preview">
      <Stack gap="lg">
        <Form
          validate={(current) => ({
            rating: Number(current.rating) > 0 ? undefined : 'Pick a rating'
          })}
          onSubmit={(current) => setSubmitted(current)}
        >
          <Stack gap="sm">
            <Text size="sm" color="muted">
              useFormField joins the rating to Form under the name rating.
            </Text>
            <RatingJoinedToForm value={rating} onChange={setRating} />
            <Button type="submit">Check value</Button>
            {submitted ? (
              <Text size="sm">Collected on submit: {JSON.stringify(submitted)}</Text>
            ) : null}
          </Stack>
        </Form>

        <FormField label="Rating" hint="One to five stars" error={framedError}>
          {(frame) => (
            <StarRating
              id={frame.id}
              value={framedRating}
              onChange={setFramedRating}
              label="Rating"
              invalid={frame.invalid}
              describedBy={frame.describedBy}
            />
          )}
        </FormField>
        <Button variant="outline" onClick={() => setShowError(true)}>
          Show FormField error
        </Button>
      </Stack>
    </div>
  );
}`;

export const page: DocsPageDef = {
  slug: 'forms',
  title: 'Forms',
  intro: `Form = the whole form: it collects values by \`name\`, validates, submits and shows the error summary.
FormField = the label/hint/error frame around ONE control; library fields (Input, Select, Checkbox…) already include it.
So you only use FormField to wrap a control of your own.`,
  sections: [
    {
      id: 'collect',
      title: '1. Form collects the values',
      body: 'Every control with a name joins automatically: Input, Select and the Checkbox group need no extra wiring. Dotted names build nested objects (contact.email) and a checkbox group becomes an array (skills). A Slider is a custom control, so it joins with useFormField({ name, value, onChange }). validate(values) returns errors by name: they appear on the fields and in the summary, and the submit is blocked. On success onSubmit receives the collected values and helpers; Reset restores defaultValues. The live demo below is the whole example, including the Reset button and the JSON panel.',
      code: collectCode
    },
    {
      id: 'custom',
      title: '2. One control, joined two ways',
      body: 'The star rating is the same component twice. Inside Form, useFormField registers its value under rating and brings validate() errors back to it. Outside Form, FormField supplies the label, hint, error and ARIA for the identical control. FormField is a frame around one control; it does not collect values or submit anything. The hook must run inside Form, so the joined rating is a small child component rendered inside it.',
      code: customCode
    },
    {
      id: 'choosing',
      title: 'Which one do I need?',
      body: 'Use a library field on its own for a single control. Add Form when controls submit together and you want validation, collected values and an error summary. Use FormField only for a control that does not take label, hint and error itself, or when you need to register such a control with a Form.'
    }
  ]
};
