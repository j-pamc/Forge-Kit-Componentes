'use client';

import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, FormField, Heading, Input, Stack, Text } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface LoginProps {
  /** Resolves when the credentials are valid and rejects otherwise. */
  onSubmit?: (credentials: { email: string; password: string; remember: boolean }) => Promise<void>;
  /** Called after a successful sign in. */
  onSuccess?: () => void;
  onForgotPassword?: () => void;
}

export default function Login({ onSubmit, onSuccess, onForgotPassword }: LoginProps) {
  const t = useTexts(texts);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const emailError = attempted && !/^\S+@\S+\.\S+$/.test(email) ? t.emailError : undefined;
  const passwordError = attempted && password.length < 8 ? t.passwordError : undefined;

  const submit = async () => {
    setAttempted(true);
    setFailed(false);
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return;
    setBusy(true);
    try {
      await onSubmit?.({ email, password, remember });
      onSuccess?.();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
      <Card style={{ inlineSize: 'min(100%, 26rem)' }} padding="lg">
        <Form onSubmit={submit}>
          <Stack gap="md">
            <Heading level={1} size="md">
              {t.title}
            </Heading>
            <Text color="muted">{t.intro}</Text>
            {failed ? <Alert variant="error" title={t.failedTitle} description={t.failed} /> : null}
            <FormField label={t.email} required error={emailError}>
              <Input type="email" value={email} onChange={setEmail} autoComplete="email" />
            </FormField>
            <FormField label={t.password} required error={passwordError} hint={t.passwordHint}>
              <Input type="password" value={password} onChange={setPassword} autoComplete="current-password" />
            </FormField>
            <Checkbox label={t.remember} checked={remember} onChange={setRemember} />
            <Button type="submit" loading={busy} fullWidth>
              {t.submit}
            </Button>
            <Button variant="ghost" type="button" onClick={onForgotPassword}>
              {t.forgot}
            </Button>
          </Stack>
        </Form>
      </Card>
    </Stack>
  );
}
