'use client';

import { useState } from 'react';
import { Avatar, Badge, Button, Card, EmptyState, Heading, ListGroup, Stack, Text, useConfirm, useToast } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface InboxProps {
  /** Called when a message is archived or deleted. Persist it in your API. */
  onRemove?: (id: string, how: 'archive' | 'delete') => void | Promise<void>;
}

export default function Inbox({ onRemove }: InboxProps) {
  const t = useTexts(texts);
  const confirm = useConfirm();
  const toast = useToast();

  const [messages, setMessages] = useState([
    { id: '1', from: t.from1, subject: t.subject1, body: t.body1, time: t.time1, unread: true },
    { id: '2', from: t.from2, subject: t.subject2, body: t.body2, time: t.time2, unread: true },
    { id: '3', from: t.from3, subject: t.subject3, body: t.body3, time: t.time3, unread: false },
    { id: '4', from: t.from4, subject: t.subject4, body: t.body4, time: t.time4, unread: false }
  ]);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = messages.find((message) => message.id === openId);
  const unread = messages.filter((message) => message.unread).length;

  const read = (id: string) => {
    setOpenId(id);
    setMessages((all) => all.map((message) => (message.id === id ? { ...message, unread: false } : message)));
  };

  const drop = async (id: string, how: 'archive' | 'delete') => {
    if (how === 'delete' && !(await confirm({ title: t.removeTitle, message: t.removeMessage, tone: 'danger' }))) return;
    setMessages((all) => all.filter((message) => message.id !== id));
    setOpenId(null);
    await onRemove?.(id, how);
    if (how === 'archive') toast.success(t.archived);
  };

  if (messages.length === 0) {
    return (
      <Stack align="center" justify="center" style={{ minBlockSize: '100%', padding: '2rem 1rem' }}>
        <EmptyState variant="custom" title={t.empty} description={t.emptyBody} />
      </Stack>
    );
  }

  return (
    <Stack direction="row" gap="md" wrap style={{ padding: '1rem', alignItems: 'flex-start' }}>
      <Stack gap="sm" style={{ flex: '1 1 16rem', minInlineSize: 0 }}>
        <Stack direction="row" gap="sm" align="center">
          <Heading level={1} size="sm">
            {t.list}
          </Heading>
          {unread > 0 ? (
            <Badge variant="primary" count={unread} aria-label={`${unread} ${t.unread}`} />
          ) : null}
        </Stack>
        <ListGroup
          label={t.list}
          selected={openId ?? undefined}
          onSelect={read}
          items={messages.map((message) => ({
            id: message.id,
            title: message.subject,
            description: `${message.from} · ${message.time}`,
            icon: <Avatar name={message.from} size="sm" />,
            trailing: message.unread ? <Badge variant="primary" dot aria-label={t.unread} /> : undefined
          }))}
        />
      </Stack>
      <Card padding="lg" style={{ flex: '2 1 20rem', minInlineSize: 0 }}>
        {open ? (
          <Stack gap="md">
            <Heading level={2} size="md">
              {open.subject}
            </Heading>
            <Text color="muted">
              {open.from} · {open.time}
            </Text>
            <Text>{open.body}</Text>
            <Stack direction="row" gap="sm" wrap>
              <Button variant="outline" onClick={() => drop(open.id, 'archive')}>
                {t.archive}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setMessages((all) => all.map((message) => (message.id === open.id ? { ...message, unread: true } : message)));
                  setOpenId(null);
                }}
              >
                {t.markUnread}
              </Button>
              <Button variant="danger" onClick={() => drop(open.id, 'delete')}>
                {t.remove}
              </Button>
            </Stack>
          </Stack>
        ) : (
          <Text color="muted">{t.pick}</Text>
        )}
      </Card>
    </Stack>
  );
}
