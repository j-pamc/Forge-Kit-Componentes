'use client';

import { Card, Grid, Heading, Progress, Stack, Text } from '@forgekc/react';
import { Charts } from '@forgekc/react/charts';
import { useTexts } from '../../i18n';
import { texts } from './texts';

const WEEKLY = [120, 132, 128, 151, 160, 172, 190, 205].map((orders, index) => ({ week: `W${index + 1}`, orders }));

/** Replace the figures below with the values from your API. */
const KPIS = [
  { key: 'revenue', value: '$48.2k', change: '+8.1%' },
  { key: 'orders', value: '1,284', change: '+12.4%' },
  { key: 'customers', value: '312', change: '+4.7%' },
  { key: 'conversion', value: '3.9%', change: '-0.3%' }
] as const;

export default function Dashboard() {
  const t = useTexts(texts);
  return (
    <Stack gap="lg" style={{ padding: '1.5rem' }}>
      <Heading level={1} size="md">
        {t.title}
      </Heading>

      <Grid columns={{ base: 1, sm: 2, lg: 4 }} gap="md">
        {KPIS.map((kpi) => (
          <Card key={kpi.key} padding="md">
            <Stack gap="xs">
              <Text size="sm" color="muted">
                {t[kpi.key]}
              </Text>
              <Heading level={2} size="lg">
                {kpi.value}
              </Heading>
              <Text size="sm" color={kpi.change.startsWith('-') ? 'danger' : 'success'}>
                {kpi.change}
              </Text>
            </Stack>
          </Card>
        ))}
      </Grid>

      <Grid columns={{ base: 1, lg: 3 }} gap="md">
        <Card padding="md" style={{ gridColumn: 'span 2' }}>
          <Charts type="line" data={WEEKLY} x="week" y="orders" title={t.chartTitle} description={t.chartDescription} />
        </Card>
        <Card padding="md">
          <Stack gap="md">
            <Heading level={2} size="sm">
              {t.quotas}
            </Heading>
            <Progress label={t.storage} value={72} />
            <Progress label={t.seats} value={40} />
          </Stack>
        </Card>
      </Grid>

      <Card padding="md">
        <Stack gap="sm">
          <Heading level={2} size="sm">
            {t.activity}
          </Heading>
          {t.events.map((event) => (
            <Text key={event}>{event}</Text>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}
