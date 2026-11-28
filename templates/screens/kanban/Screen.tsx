'use client';

import { useState } from 'react';
import { Button, Dialog, FormField, Input, Stack, useToast } from '@forgekc/react';
import { Kanban, type KanbanCard, type KanbanColumn, type KanbanMove } from '@forgekc/react/planning';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface KanbanBoardProps {
  /** Called after a card moves, with the new position. Persist it in your API. */
  onMove?: (move: KanbanMove) => void | Promise<void>;
  /** Called with the card that was added. */
  onAdd?: (card: KanbanCard) => void | Promise<void>;
}

export default function KanbanBoard({ onMove, onAdd }: KanbanBoardProps) {
  const t = useTexts(texts);
  const toast = useToast();

  const columns: KanbanColumn[] = [
    { id: 'todo', title: t.todo },
    { id: 'doing', title: t.doing, limit: 3 },
    { id: 'review', title: t.review },
    { id: 'done', title: t.done }
  ];
  const [cards, setCards] = useState<KanbanCard[]>([
    { id: '1', columnId: 'todo', title: t.card1, description: t.description, priority: 'high', labels: ['design'] },
    { id: '2', columnId: 'todo', title: t.card2, priority: 'medium', labels: ['api'] },
    { id: '3', columnId: 'doing', title: t.card3, assignee: 'AL', dueDate: '2026-12-05' },
    { id: '4', columnId: 'review', title: t.card4, assignee: 'GH', priority: 'low' },
    { id: '5', columnId: 'doing', title: t.card5, priority: 'urgent', labels: ['bug'] },
    { id: '6', columnId: 'done', title: t.card6 }
  ]);
  const [adding, setAdding] = useState<string | null>(null);
  const [title, setTitle] = useState('');

  const move = async (change: KanbanMove) => {
    setCards((all) => {
      const card = all.find((item) => item.id === change.cardId);
      if (!card) return all;
      const rest = all.filter((item) => item.id !== change.cardId);
      const target = rest.filter((item) => item.columnId === change.toColumnId);
      const before = target[change.index];
      const next = { ...card, columnId: change.toColumnId };
      const at = before ? rest.indexOf(before) : rest.length;
      return [...rest.slice(0, at), next, ...rest.slice(at)];
    });
    await onMove?.(change);
    toast.success(t.moved);
  };

  const add = async () => {
    if (!title.trim() || !adding) return;
    const card: KanbanCard = { id: crypto.randomUUID(), columnId: adding, title: title.trim() };
    setCards((all) => [...all, card]);
    await onAdd?.(card);
    setAdding(null);
    setTitle('');
  };

  return (
    <div style={{ padding: '1rem', blockSize: '100%', minInlineSize: 0 }}>
      <Kanban label={t.label} columns={columns} cards={cards} onMove={move} onCardAdd={(columnId) => setAdding(columnId)} />
      <Dialog
        open={adding !== null}
        onOpenChange={(open) => {
          if (!open) setAdding(null);
        }}
        title={t.addTitle}
        footer={
          <>
            <Button onClick={add} disabled={!title.trim()}>
              {t.add}
            </Button>
            <Button variant="ghost" onClick={() => setAdding(null)}>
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
