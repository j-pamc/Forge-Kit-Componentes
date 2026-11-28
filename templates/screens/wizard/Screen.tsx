'use client';

import { useState } from 'react';
import { Button, Card, EmptyState, FormField, Heading, Input, RadioGroup, Select, Stack, Stepper, Text } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface WizardValues {
  name: string;
  email: string;
  company: string;
  size: string;
  plan: string;
}

export interface WizardProps {
  /** Called with every value when the last step is confirmed. */
  onFinish?: (values: WizardValues) => void | Promise<void>;
}

const EMPTY: WizardValues = { name: '', email: '', company: '', size: '', plan: 'free' };
const ORDER = ['account', 'company', 'plan', 'review'] as const;

export default function Wizard({ onFinish }: WizardProps) {
  const t = useTexts(texts);
  const [step, setStep] = useState<(typeof ORDER)[number]>('account');
  const [values, setValues] = useState(EMPTY);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = <K extends keyof WizardValues>(key: K, value: WizardValues[K]) => setValues((all) => ({ ...all, [key]: value }));

  const errors: Record<(typeof ORDER)[number], Partial<Record<keyof WizardValues, string>>> = {
    account: {
      name: values.name.trim() ? undefined : t.nameError,
      email: /^\S+@\S+\.\S+$/.test(values.email) ? undefined : t.emailError
    },
    company: {
      company: values.company.trim() ? undefined : t.companyError,
      size: values.size ? undefined : t.sizeError
    },
    plan: {},
    review: {}
  };
  const valid = !Object.values(errors[step]).some(Boolean);
  const shown = attempted ? errors[step] : {};
  const index = ORDER.indexOf(step);
  const last = index === ORDER.length - 1;

  const go = (to: number) => {
    setAttempted(false);
    setStep(ORDER[to]!);
  };

  const next = async () => {
    setAttempted(true);
    if (!valid) return;
    if (!last) return go(index + 1);
    setBusy(true);
    try {
      await onFinish?.(values);
      setDone(true);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setValues(EMPTY);
    setDone(false);
    go(0);
  };

  if (done) {
    return (
      <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
        <EmptyState
          variant="custom"
          title={t.doneTitle}
          description={t.doneBody.replace('{name}', values.name)}
          action={<Button onClick={restart}>{t.again}</Button>}
        />
      </Stack>
    );
  }

  const labels = { account: t.account, company: t.company, plan: t.plan, review: t.review };
  const sizes = [
    { value: 'small', label: t.small },
    { value: 'medium', label: t.medium },
    { value: 'large', label: t.large }
  ];
  const plans = [
    { value: 'free', label: t.free },
    { value: 'pro', label: t.pro },
    { value: 'team', label: t.team }
  ];

  return (
    <Stack gap="lg" style={{ padding: '1.5rem', maxInlineSize: '40rem', marginInline: 'auto' }}>
      <Stepper label={t.label} current={step} steps={ORDER.map((id) => ({ id, label: labels[id] }))} />
      <Card padding="lg">
        <Stack gap="md">
          <Heading level={1} size="md">
            {labels[step]}
          </Heading>
          {step === 'account' ? (
            <>
              <FormField label={t.name} required error={shown.name}>
                <Input value={values.name} onChange={(value) => set('name', value)} autoComplete="name" />
              </FormField>
              <FormField label={t.email} required error={shown.email}>
                <Input type="email" value={values.email} onChange={(value) => set('email', value)} autoComplete="email" />
              </FormField>
            </>
          ) : null}
          {step === 'company' ? (
            <>
              <FormField label={t.companyName} required error={shown.company}>
                <Input value={values.company} onChange={(value) => set('company', value)} autoComplete="organization" />
              </FormField>
              <Select
                label={t.size}
                required
                error={shown.size}
                value={values.size || undefined}
                onChange={(value) => set('size', value ?? '')}
                options={sizes}
              />
            </>
          ) : null}
          {step === 'plan' ? <RadioGroup label={t.planLabel} value={values.plan} onChange={(value) => set('plan', value)} options={plans} /> : null}
          {step === 'review' ? (
            <Stack gap="xs">
              <Text color="muted">{t.reviewIntro}</Text>
              <Text>
                {t.name}: {values.name}
              </Text>
              <Text>
                {t.email}: {values.email}
              </Text>
              <Text>
                {t.companyName}: {values.company}
              </Text>
              <Text>
                {t.size}: {sizes.find((item) => item.value === values.size)?.label}
              </Text>
              <Text>
                {t.plan}: {plans.find((item) => item.value === values.plan)?.label}
              </Text>
            </Stack>
          ) : null}
          <Stack direction="row" gap="sm" justify="between">
            <Button variant="ghost" onClick={() => go(index - 1)} disabled={index === 0}>
              {t.back}
            </Button>
            <Button onClick={next} loading={busy}>
              {last ? t.finish : t.next}
            </Button>
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
