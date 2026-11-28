'use client';

import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, FormField, Heading, Input, Stack, Text } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface RegisterProps {
  /** Resolves when the account is created and rejects otherwise. */
  onSubmit?: (account: { name: string; email: string; password: string }) => Promise<void>;
  onSuccess?: () => void;
  onSignIn?: () => void;
}

const EMAIL = /^\S+@\S+\.\S+$/;

export default function Register({ onSubmit, onSuccess, onSignIn }: RegisterProps) {
  const t = useTexts(texts);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const errors = {
    name: !name.trim() ? t.nameError : undefined,
    email: !EMAIL.test(email) ? t.emailError : undefined,
    password: password.length < 8 ? t.passwordError : undefined,
    confirm: confirm !== password ? t.confirmError : undefined,
    terms: !terms ? t.termsError : undefined
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = <K extends keyof typeof errors>(key: K) => (attempted ? errors[key] : undefined);

  const submit = async () => {
    setAttempted(true);
    setFailed(false);
    if (!valid) return;
    setBusy(true);
    try {
      await onSubmit?.({ name, email, password });
      onSuccess?.();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
      <Card style={{ inlineSize: 'min(100%, 28rem)' }} padding="lg">
        <Form onSubmit={submit}>
          <Stack gap="md">
            <Heading level={1} size="md">
              {t.title}
            </Heading>
            <Text color="muted">{t.intro}</Text>
            {failed ? <Alert variant="error" title={t.failedTitle} description={t.failed} /> : null}
            <FormField label={t.name} required error={show('name')}>
              <Input value={name} onChange={setName} autoComplete="name" />
            </FormField>
            <FormField label={t.email} required error={show('email')}>
              <Input type="email" value={email} onChange={setEmail} autoComplete="email" />
            </FormField>
            <FormField label={t.password} required error={show('password')} hint={t.passwordHint}>
              <Input type="password" value={password} onChange={setPassword} autoComplete="new-password" />
            </FormField>
            <FormField label={t.confirm} required error={show('confirm')}>
              <Input type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
            </FormField>
            <FormField error={show('terms')}>
              <Checkbox label={t.terms} checked={terms} onChange={setTerms} />
            </FormField>
            <Button type="submit" loading={busy} fullWidth>
              {t.submit}
            </Button>
            <Button variant="ghost" type="button" onClick={onSignIn}>
              {t.haveAccount}
            </Button>
          </Stack>
        </Form>
      </Card>
    </Stack>
  );
}
