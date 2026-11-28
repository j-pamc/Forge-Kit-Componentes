'use client';

import { Button, EmptyState, Stack } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface ErrorScreenProps {
  /** `not-found` for a missing page, `error` for a failure while rendering. */
  kind?: 'not-found' | 'error';
  onRetry?: () => void;
  onHome?: () => void;
}

export default function ErrorScreen({ kind = 'not-found', onRetry, onHome }: ErrorScreenProps) {
  const t = useTexts(texts);
  const missing = kind === 'not-found';
  return (
    <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
      <EmptyState
        variant={missing ? 'no-results' : 'error'}
        title={missing ? t.notFoundTitle : t.errorTitle}
        description={missing ? t.notFoundBody : t.errorBody}
        action={missing ? <Button onClick={onHome}>{t.home}</Button> : <Button onClick={onRetry}>{t.retry}</Button>}
        secondaryAction={missing ? undefined : <Button variant="ghost" onClick={onHome}>{t.home}</Button>}
      />
    </Stack>
  );
}
