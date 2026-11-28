'use client';

import { useState } from 'react';
import { Button, Form, FormField, Heading, Input, Select, Stack, Switch, Tabs, Textarea, useToast } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface SettingsValues {
  name: string;
  email: string;
  bio: string;
  emailNotifications: boolean;
  weeklyDigest: boolean;
  mentions: boolean;
  theme: string;
  density: string;
}

const DEFAULTS: SettingsValues = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  bio: '',
  emailNotifications: true,
  weeklyDigest: false,
  mentions: true,
  theme: 'system',
  density: 'comfortable'
};

/** `onSave` receives every value; persist them in your API or local storage. */
export default function Settings({
  initial = DEFAULTS,
  onSave
}: {
  initial?: SettingsValues;
  onSave?: (values: SettingsValues) => void | Promise<void>;
}) {
  const t = useTexts(texts);
  const toast = useToast();
  const [values, setValues] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const set = <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setAttempted(true);
    if (!values.name.trim()) return;
    await onSave?.(values);
    toast.success(t.saved);
  };

  const profile = (
    <Stack gap="md">
      <FormField label={t.name} required error={attempted && !values.name.trim() ? t.nameError : undefined}>
        <Input value={values.name} onChange={(value) => set('name', value)} autoComplete="name" />
      </FormField>
      <FormField label={t.email}>
        <Input type="email" value={values.email} onChange={(value) => set('email', value)} autoComplete="email" />
      </FormField>
      <FormField label={t.bio}>
        <Textarea value={values.bio} onChange={(value) => set('bio', value)} />
      </FormField>
    </Stack>
  );

  const notifications = (
    <Stack gap="md">
      <Switch label={t.emailNotifications} checked={values.emailNotifications} onChange={(value) => set('emailNotifications', value)} />
      <Switch label={t.weeklyDigest} checked={values.weeklyDigest} onChange={(value) => set('weeklyDigest', value)} />
      <Switch label={t.mentions} checked={values.mentions} onChange={(value) => set('mentions', value)} />
    </Stack>
  );

  const appearance = (
    <Stack gap="md">
      <Select
        label={t.theme}
        value={values.theme}
        onChange={(value) => set('theme', value ?? 'system')}
        options={[
          { value: 'system', label: t.system },
          { value: 'light', label: t.light },
          { value: 'dark', label: t.dark }
        ]}
      />
      <Select
        label={t.density}
        value={values.density}
        onChange={(value) => set('density', value ?? 'comfortable')}
        options={[
          { value: 'comfortable', label: t.comfortable },
          { value: 'compact', label: t.compact }
        ]}
      />
    </Stack>
  );

  return (
    <Stack gap="md" style={{ padding: '1.5rem', maxInlineSize: '40rem' }}>
      <Heading level={1} size="md">
        {t.title}
      </Heading>
      <Form onSubmit={save}>
        <Stack gap="lg">
          <Tabs
            aria-label={t.title}
            defaultValue="profile"
            items={[
              { id: 'profile', label: t.profileTab, content: profile },
              { id: 'notifications', label: t.notificationsTab, content: notifications },
              { id: 'appearance', label: t.appearanceTab, content: appearance }
            ]}
          />
          <div>
            <Button type="submit">{t.save}</Button>
          </div>
        </Stack>
      </Form>
    </Stack>
  );
}
