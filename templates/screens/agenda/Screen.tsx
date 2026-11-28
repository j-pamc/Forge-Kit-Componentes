'use client';

import { useState } from 'react';
import { Button, Dialog, FormField, Input, Scheduler, Stack, useToast, type SchedulerEvent } from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface AgendaProps {
  /** Called when an event is created, moved or resized, with the event as it is now. */
  onChange?: (event: SchedulerEvent) => void | Promise<void>;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** `YYYY-MM-DD` of today shifted by `days`, in local time. */
function day(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function Agenda({ onChange }: AgendaProps) {
  const t = useTexts(texts);
  const toast = useToast();
  const [events, setEvents] = useState<SchedulerEvent[]>([
    { id: '1', title: t.standup, start: `${day(0)}T09:00`, end: `${day(0)}T09:30` },
    { id: '2', title: t.review, start: `${day(0)}T14:00`, end: `${day(0)}T15:30`, color: 'primary' },
    { id: '3', title: t.lunch, start: `${day(1)}T12:30`, end: `${day(1)}T13:30` },
    { id: '4', title: t.planning, start: `${day(2)}T10:00`, end: `${day(2)}T12:00`, color: 'success' }
  ]);
  const [range, setRange] = useState<{ start: string; end: string } | null>(null);
  const [title, setTitle] = useState('');

  const change = (id: string, start: string, end: string) => {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    const next = { ...event, start, end };
    setEvents((all) => all.map((item) => (item.id === id ? next : item)));
    void onChange?.(next);
  };

  const create = () => {
    if (!range || !title.trim()) return;
    const event: SchedulerEvent = { id: crypto.randomUUID(), title: title.trim(), start: range.start, end: range.end };
    setEvents((all) => [...all, event]);
    void onChange?.(event);
    setRange(null);
    setTitle('');
  };

  return (
    <div style={{ padding: '1rem', minInlineSize: 0 }}>
      <Scheduler
        label={t.label}
        events={events}
        defaultView="week"
        onEventMove={change}
        onEventResize={change}
        onEventCreate={(next) => setRange({ start: next.start, end: next.end })}
        onEventOpen={(id) => toast.info(t.opened.replace('{title}', events.find((item) => item.id === id)?.title ?? ''))}
      />
      <Dialog
        open={range !== null}
        onOpenChange={(open) => {
          if (!open) setRange(null);
        }}
        title={t.newTitle}
        footer={
          <>
            <Button onClick={create} disabled={!title.trim()}>
              {t.add}
            </Button>
            <Button variant="ghost" onClick={() => setRange(null)}>
              {t.cancel}
            </Button>
          </>
        }
      >
        <Stack gap="md">
          <FormField label={t.titleField} required>
            <Input value={title} onChange={setTitle} />
          </FormField>
        </Stack>
      </Dialog>
    </div>
  );
}
