'use client';

import { useState } from 'react';
import { Button, Card, EmptyState, Form, FormField, Heading, Input, Stack, Text } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface ForgotPasswordProps {
  /** Sends the reset link; the screen shows the same confirmation whether or not the account exists. */
  onSubmit?: (email: string) => Promise<void>;
  onBack?: () => void;
}

export default function ForgotPassword({ onSubmit, onBack }: ForgotPasswordProps) {
  const t = useTexts(texts);
  const [email, setEmail] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const invalid = !/^\S+@\S+\.\S+$/.test(email);

  const submit = async () => {
    setAttempted(true);
    if (invalid) return;
    setBusy(true);
    try {
      await onSubmit?.(email);
    } finally {
      setBusy(false);
      setSent(true);
    }
  };

  return (
    <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
      <Card style={{ inlineSize: 'min(100%, 26rem)' }} padding="lg">
        {sent ? (
          <EmptyState
            variant="custom"
            title={t.sentTitle}
            description={t.sentBody.replace('{email}', email)}
            action={<Button onClick={onBack}>{t.back}</Button>}
            secondaryAction={
              <Button variant="ghost" onClick={() => setSent(false)}>
                {t.again}
              </Button>
            }
          />
        ) : (
          <Form onSubmit={submit}>
            <Stack gap="md">
              <Heading level={1} size="md">
                {t.title}
              </Heading>
              <Text color="muted">{t.intro}</Text>
              <FormField label={t.email} required error={attempted && invalid ? t.emailError : undefined}>
                <Input type="email" value={email} onChange={setEmail} autoComplete="email" />
              </FormField>
              <Button type="submit" loading={busy} fullWidth>
                {t.submit}
              </Button>
              <Button variant="ghost" type="button" onClick={onBack}>
                {t.back}
              </Button>
            </Stack>
          </Form>
        )}
      </Card>
    </Stack>
  );
}
