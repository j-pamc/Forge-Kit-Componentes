'use client';

import { Button, EmptyState, Progress, Stack, Text } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface MaintenanceProps {
  /** Expected time the service is back, shown as given. */
  backAt?: string;
  /** 0-100; pass `null` to hide the bar. */
  progress?: number | null;
  onRetry?: () => void;
  statusHref?: string;
}

export default function Maintenance({ backAt = '18:00', progress = 60, onRetry, statusHref }: MaintenanceProps) {
  const t = useTexts(texts);
  return (
    <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
      <Stack gap="lg" align="center" style={{ inlineSize: 'min(100%, 28rem)' }}>
        <EmptyState
          variant="custom"
          title={t.title}
          description={t.body}
          action={<Button onClick={onRetry}>{t.retry}</Button>}
          secondaryAction={
            statusHref ? (
              <Button variant="ghost" asChild>
                <a href={statusHref}>{t.status}</a>
              </Button>
            ) : undefined
          }
        />
        {progress === null ? null : (
          <Stack gap="xs" style={{ inlineSize: '100%' }}>
            <Progress value={progress} label={t.progress} />
            <Text color="muted" style={{ textAlign: 'center' }}>
              {t.back.replace('{time}', backAt)}
            </Text>
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}
