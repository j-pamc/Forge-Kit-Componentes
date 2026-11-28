'use client';

import { useState } from 'react';
import {
  Badge,
  Button,
  DataTable,
  Dialog,
  FormField,
  Heading,
  Input,
  Stack,
  useConfirm,
  useToast,
  type DataTableColumn
} from '@forgekc/react';
import { useTexts } from '../../i18n';
import { texts } from './texts';

export interface Project {
  id: string;
  name: string;
  owner: string;
  status: 'active' | 'paused' | 'archived';
  updated: string;
}

const SAMPLE: Project[] = [
  { id: 'p1', name: 'Apollo', owner: 'Ada Lovelace', status: 'active', updated: '2026-11-24' },
  { id: 'p2', name: 'Borealis', owner: 'Grace Hopper', status: 'active', updated: '2026-11-22' },
  { id: 'p3', name: 'Cascade', owner: 'Alan Turing', status: 'paused', updated: '2026-11-18' },
  { id: 'p4', name: 'Delta', owner: 'Katherine Johnson', status: 'archived', updated: '2026-10-30' },
  { id: 'p5', name: 'Ember', owner: 'Ada Lovelace', status: 'active', updated: '2026-11-26' }
];

const TONE = { active: 'success', paused: 'warning', archived: 'neutral' } as const;

/** Replace `initial` and the create and delete handlers with calls to your API. */
export default function CrudList({ initial = SAMPLE }: { initial?: Project[] }) {
  const t = useTexts(texts);
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState(initial);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');

  const create = () => {
    setRows((all) => [
      { id: `p${Date.now()}`, name, owner, status: 'active', updated: new Date().toISOString().slice(0, 10) },
      ...all
    ]);
    setOpen(false);
    setName('');
    setOwner('');
    toast.success(t.created);
  };

  const remove = async (row: Project) => {
    if (!(await confirm({ title: t.removeTitle, message: t.removeBody, tone: 'danger' }))) return;
    setRows((all) => all.filter((item) => item.id !== row.id));
    toast.success(t.removed);
  };

  const columns: DataTableColumn<Project>[] = [
    { id: 'name', header: t.name, cell: (row) => row.name, sortable: true, sortValue: (row) => row.name, priority: 1 },
    { id: 'owner', header: t.owner, cell: (row) => row.owner, sortable: true, sortValue: (row) => row.owner, priority: 3 },
    {
      id: 'status',
      header: t.status,
      cell: (row) => <Badge variant={TONE[row.status]}>{t[row.status]}</Badge>,
      sortable: true,
      sortValue: (row) => row.status,
      filterable: true,
      filterType: 'select',
      options: (['active', 'paused', 'archived'] as const).map((value) => ({ value, label: t[value] })),
      priority: 2
    },
    { id: 'updated', header: t.updated, cell: (row) => row.updated, sortable: true, sortValue: (row) => row.updated, priority: 4 }
  ];

  return (
    <Stack gap="md" style={{ padding: '1.5rem' }}>
      <Stack direction="row" align="center" justify="between" wrap>
        <Heading level={1} size="md">
          {t.title}
        </Heading>
        <Button onClick={() => setOpen(true)}>{t.add}</Button>
      </Stack>

      <DataTable
        caption={t.caption}
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        actions={{ row: [{ id: 'delete', label: t.remove, danger: true, run: remove }] }}
      />

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t.dialogTitle}
        footer={
          <>
            <Button onClick={create} disabled={!name.trim()}>
              {t.save}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t.cancel}
            </Button>
          </>
        }
      >
        <Stack gap="md">
          <FormField label={t.nameField} required>
            <Input value={name} onChange={setName} />
          </FormField>
          <FormField label={t.ownerField}>
            <Input value={owner} onChange={setOwner} />
          </FormField>
        </Stack>
      </Dialog>
    </Stack>
  );
}
