'use client';

import { Badge, Button, Card, DataTable, Heading, Stack, Text, Timeline, useConfirm, useToast } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

const ITEMS = [
  { id: '1', name: 'Mechanical keyboard', qty: 1, price: '89.00' },
  { id: '2', name: 'USB-C cable', qty: 2, price: '12.50' },
  { id: '3', name: 'Desk mat', qty: 1, price: '24.00' }
];

export interface RecordDetailProps {
  id?: string;
  onBack?: () => void;
  onEdit?: () => void;
  onRefund?: () => void | Promise<void>;
}

export default function RecordDetail({ id = '#1042', onBack, onEdit, onRefund }: RecordDetailProps) {
  const t = useTexts(texts);
  const confirm = useConfirm();
  const toast = useToast();

  const refund = async () => {
    const ok = await confirm({ title: t.refundTitle, message: t.refundMessage, tone: 'danger' });
    if (!ok) return;
    await onRefund?.();
    toast.success(t.refunded);
  };

  return (
    <Stack gap="lg" style={{ padding: '1.5rem', maxInlineSize: '60rem', marginInline: 'auto' }}>
      <Button variant="ghost" onClick={onBack} style={{ alignSelf: 'flex-start' }}>
        ← {t.back}
      </Button>
      <Stack direction="row" gap="md" align="center" wrap>
        <Heading level={1} size="md" style={{ flex: '1 1 12rem' }}>
          {t.title.replace('{id}', id)}
        </Heading>
        <Badge variant="success" dot>
          {t.status}
        </Badge>
        <Button variant="outline" onClick={onEdit}>
          {t.edit}
        </Button>
        <Button variant="danger" onClick={refund}>
          {t.refund}
        </Button>
      </Stack>
      <Stack gap="lg">
        <Card padding="lg" header={<Heading level={2} size="sm">{t.summary}</Heading>}>
          <Stack gap="sm">
            <Text><Text as="span" color="muted">{t.customer}: </Text>Ada Lovelace</Text>
            <Text><Text as="span" color="muted">{t.date}: </Text>2026-11-20</Text>
            <Text><Text as="span" color="muted">{t.payment}: </Text>Visa ·· 4242</Text>
            <Text><Text as="span" color="muted">{t.total}: </Text>138.00</Text>
          </Stack>
        </Card>
        <Card padding="lg" header={<Heading level={2} size="sm">{t.items}</Heading>}>
          <DataTable
            caption={t.items}
            getRowId={(row) => row.id}
            data={ITEMS}
            columns={[
              { id: 'name', header: t.item, cell: (row) => row.name, priority: 1 },
              { id: 'qty', header: t.qty, cell: (row) => row.qty, priority: 2 },
              { id: 'price', header: t.price, cell: (row) => row.price, priority: 3 }
            ]}
          />
        </Card>
      </Stack>
      <Card padding="lg" header={<Heading level={2} size="sm">{t.history}</Heading>}>
        <Timeline
          label={t.history}
          items={[
            { id: 'c', title: t.created, time: '2026-11-20 09:12' },
            { id: 'p', title: t.paid, time: '2026-11-20 09:13', tone: 'success' },
            { id: 's', title: t.shipped, time: '2026-11-21 14:40', tone: 'success' }
          ]}
        />
      </Card>
    </Stack>
  );
}
