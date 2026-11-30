'use client';

import { Avatar, Badge, Button, Card, Divider, Grid, Heading, Stack, Text, Timeline } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface ProfileProps {
  name?: string;
  email?: string;
  skills?: string[];
  onEdit?: () => void;
  onMessage?: () => void;
}

export default function Profile({
  name = 'Ada Lovelace',
  email = 'ada@example.com',
  skills = ['Design systems', 'Accessibility', 'Prototyping'],
  onEdit,
  onMessage
}: ProfileProps) {
  const t = useTexts(texts);
  return (
    <Stack gap="lg" style={{ padding: '1.5rem', maxInlineSize: '56rem', marginInline: 'auto' }}>
      <Card padding="lg">
        <Stack direction="row" gap="lg" align="center" wrap>
          <Avatar name={name} size="lg" status="online" />
          <Stack gap="xs" style={{ flex: '1 1 14rem', minInlineSize: 0 }}>
            <Heading level={1} size="md">
              {name}
            </Heading>
            <Text color="muted">
              {t.role} · {t.location}
            </Text>
          </Stack>
          <Stack direction="row" gap="sm" wrap style={{ flex: '0 1 15rem', justifyContent: 'flex-end' }}>
            <Button variant="outline" onClick={onMessage}>
              {t.message}
            </Button>
            <Button onClick={onEdit}>{t.edit}</Button>
          </Stack>
        </Stack>
      </Card>
      <Grid columns={{ base: 1, md: 2 }} gap="lg">
        <Card padding="lg" header={<Heading level={2} size="sm">{t.about}</Heading>}>
          <Stack gap="md">
            <Text>{t.aboutBody}</Text>
            <Divider />
            <Heading level={3} size="sm">
              {t.skills}
            </Heading>
            <Stack direction="row" gap="xs" wrap>
              {skills.map((skill) => (
                <Badge key={skill} variant="primary">
                  {skill}
                </Badge>
              ))}
            </Stack>
          </Stack>
        </Card>
        <Card padding="lg" header={<Heading level={2} size="sm">{t.details}</Heading>}>
          <Stack gap="sm">
            <Text>
              <Text as="span" color="muted">{t.email}: </Text>
              {email}
            </Text>
            <Text>
              <Text as="span" color="muted">{t.team}: </Text>
              Design system
            </Text>
            <Text>
              <Text as="span" color="muted">{t.joined}: </Text>
              2023-03-14
            </Text>
          </Stack>
        </Card>
      </Grid>
      <Card padding="lg" header={<Heading level={2} size="sm">{t.activity}</Heading>}>
        <Timeline
          label={t.activity}
          items={[
            { id: 'a', title: t.activity1, time: t.today, tone: 'success' },
            { id: 'b', title: t.activity2, time: t.yesterday },
            { id: 'c', title: t.activity3, time: t.lastMonth }
          ]}
        />
      </Card>
    </Stack>
  );
}
