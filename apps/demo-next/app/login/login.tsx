'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Button,
  Checkbox,
  Form,
  FormField,
  Heading,
  Input,
  Text,
  useToast
} from '@forgekc/react';

export function Login() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);

  const emailError = attempted && !email.includes('@') ? 'Enter a valid email' : undefined;
  const passwordError =
    attempted && password.length < 4 ? 'Use at least 4 characters' : undefined;

  const submit = async () => {
    setAttempted(true);
    if (!email.includes('@') || password.length < 4) return;
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 400));
    setBusy(false);
    toast.success('Welcome back');
    router.push('/workspace');
  };

  return (
    <div className="demo-auth">
      <div className="demo-auth__intro">
        <Text as="span" color="primary">
          ForgeKC
        </Text>
        <Heading level={1} size="lg">
          Sign in to Apollo
        </Heading>
        <Text color="muted">
          Sign in to pick up where you left off. Use the sample account to explore the workspace.
        </Text>
      </div>

      <Form onSubmit={submit} className="demo-auth__form">
        <Alert
          variant="info"
          title="Sample account"
          description="ada@example.com / forgekc — no data leaves this browser."
        />
        <FormField label="Email" required error={emailError}>
          <Input
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            placeholder="ada@example.com"
          />
        </FormField>
        <FormField label="Password" required error={passwordError} hint="At least 4 characters">
          <Input
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="forgekc"
          />
        </FormField>
        <Checkbox label="Keep me signed in" checked={remember} onChange={setRemember} />
        <Button type="submit" loading={busy} fullWidth>
          Sign in
        </Button>
        <Text as="span" color="muted">
          <Link href="/">Back to Apollo</Link> · <Link href="/workspace">Explore the workspace</Link>
        </Text>
      </Form>
    </div>
  );
}
