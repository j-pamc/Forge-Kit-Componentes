'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Checkbox,
  DataTable,
  Dialog,
  Divider,
  EmptyState,
  FormField,
  Heading,
  Input,
  Progress,
  Resizable,
  Select,
  Switch,
  Text,
  useConfirm,
  useToast,
  type DataTableColumn
} from '@forgekc/react';
import { WORKSPACE_SECTION_LABELS, type WorkspaceSection } from './sections';

type TaskStatus = 'todo' | 'in-progress' | 'done';
type Task = { id: string; title: string; status: TaskStatus; owner: string; due: string };

const INITIAL_TASKS: Task[] = [
  { id: 'T-201', title: 'Ship the workspace shell', status: 'done', owner: 'Ada Lovelace', due: '2026-11-12' },
  { id: 'T-202', title: 'Wire the shortcut engine', status: 'done', owner: 'Grace Hopper', due: '2026-11-13' },
  { id: 'T-203', title: 'Resizable list and detail panes', status: 'in-progress', owner: 'Alan Turing', due: '2026-11-14' },
  { id: 'T-204', title: 'Review the DataTable budget', status: 'in-progress', owner: 'Ada Lovelace', due: '2026-11-15' },
  { id: 'T-205', title: 'Keyboard map for the splitter', status: 'todo', owner: 'Grace Hopper', due: '2026-11-18' },
  { id: 'T-206', title: 'Team permissions screen', status: 'todo', owner: 'Alan Turing', due: '2026-11-20' },
  { id: 'T-207', title: 'Breadcrumb route labels', status: 'done', owner: 'Ada Lovelace', due: '2026-11-10' },
  { id: 'T-208', title: 'Dark mode pass on the shell', status: 'todo', owner: 'Grace Hopper', due: '2026-11-22' }
];

const STATUS_VARIANT = {
  done: 'success',
  'in-progress': 'info',
  todo: 'neutral'
} as const;

const STATUS_OPTIONS = [
  { value: 'todo', label: 'Todo' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' }
];

export function Workspace({ section }: { section: WorkspaceSection }) {
  return (
    <section className={section === 'tasks' ? 'demo-screen demo-screen--fill' : 'demo-screen'}>
      <Heading level={1} size="md">
        {WORKSPACE_SECTION_LABELS[section]}
      </Heading>
      <Text color="muted">
        Plan the sprint, keep the team aligned and ship the Apollo release.
      </Text>
      <Divider />
      {section === 'overview' ? <Overview /> : null}
      {section === 'tasks' ? <TasksWorkspace /> : null}
      {section === 'team' ? <Team /> : null}
      {section === 'settings' ? <Settings /> : null}
    </section>
  );
}

function Overview() {
  return (
    <>
      <Alert
        variant="info"
        title="Six days to the release"
        description="The sprint is on track. Review the open tasks and unblock the team."
      />
      <Progress value={72} showValue label="Release readiness" />
      <div className="demo-row" style={{ marginBlockStart: '1rem' }}>
        <AvatarGroup>
          <Avatar name="Ada Lovelace" status="online" />
          <Avatar name="Grace Hopper" status="busy" />
          <Avatar name="Alan Turing" />
        </AvatarGroup>
        <Badge variant="info">Sprint 24</Badge>
        <Badge variant="success">On track</Badge>
      </div>
      <div className="demo-grid">
        <div className="demo-card">
          <Text as="span" color="muted">
            Tasks closed
          </Text>
          <Text as="span" size="2xl">
            <strong>3 / 8</strong>
          </Text>
          <Progress value={38} label="Tasks closed" />
        </div>
        <div className="demo-card">
          <Text as="span" color="muted">
            In progress
          </Text>
          <Text as="span" size="2xl">
            <strong>2</strong>
          </Text>
          <Text color="muted">Two tasks are moving in this sprint.</Text>
        </div>
        <div className="demo-card">
          <Text as="span" color="muted">
            Team online
          </Text>
          <Text as="span" size="2xl">
            <strong>2 / 3</strong>
          </Text>
          <AvatarGroup>
            <Avatar name="Ada Lovelace" status="online" />
            <Avatar name="Grace Hopper" status="busy" />
            <Avatar name="Alan Turing" />
          </AvatarGroup>
        </div>
      </div>
      <div className="demo-grid">
        <div className="demo-card">
          <Text as="span">
            <strong>Jump into the work</strong>
          </Text>
          <div className="demo-row">
            <Button asChild>
              <Link href="/workspace/tasks">Open the task list</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/workspace/settings">Workspace settings</Link>
            </Button>
          </div>
        </div>
        <div className="demo-card">
          <Text as="span">
            <strong>Shortcuts</strong>
          </Text>
          <Text color="muted">
            Mod+\ toggles the sidebar and F8 focuses notifications.
          </Text>
        </div>
        <div className="demo-card">
          <Text as="span">
            <strong>Resizable layout</strong>
          </Text>
          <Text color="muted">
            Open Tasks and drag the separator, or use the arrow keys while it is focused.
          </Text>
        </div>
      </div>
    </>
  );
}

function TasksWorkspace() {
  const toast = useToast();
  const confirm = useConfirm();
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStatus, setNewStatus] = useState<TaskStatus>('todo');
  const selected = tasks.find((task) => task.id === selectedId) ?? null;

  const select = (task: Task) => {
    setSelectedId(task.id);
  };

  const openEdit = (task: Task) => {
    setEditTitle(task.title);
    setEditOpen(true);
  };

  const save = () => {
    if (!selected) return;
    setTasks((current) =>
      current.map((task) => (task.id === selected.id ? { ...task, title: editTitle } : task))
    );
    setEditOpen(false);
    toast.success('Task updated');
  };

  const create = () => {
    const title = newTitle.trim();
    if (!title) return;
    const next =
      tasks.reduce((max, task) => Math.max(max, Number(task.id.replace(/\D/g, '')) || 0), 200) + 1;
    const task: Task = {
      id: `T-${next}`,
      title,
      status: newStatus,
      owner: 'You',
      due: new Date().toISOString().slice(0, 10)
    };
    setTasks((current) => [task, ...current]);
    setSelectedId(task.id);
    setCreateOpen(false);
    setNewTitle('');
    toast.success('Task created');
  };

  const remove = async (task: Task) => {
    const ok = await confirm({
      title: 'Delete task?',
      message: `Delete ${task.id}? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger'
    });
    if (!ok) return;
    setTasks((current) => current.filter((item) => item.id !== task.id));
    setSelectedId(null);
    toast.success('Task deleted');
  };

  const columns: DataTableColumn<Task>[] = [
    {
      id: 'id',
      header: 'Id',
      cell: (task) => task.id,
      sortable: true,
      sortValue: (task) => task.id,
      priority: 4
    },
    {
      id: 'title',
      header: 'Task',
      cell: (task) => task.title,
      sortable: true,
      sortValue: (task) => task.title,
      priority: 1
    },
    {
      id: 'status',
      header: 'Status',
      cell: (task) => <Badge variant={STATUS_VARIANT[task.status]}>{task.status}</Badge>,
      sortable: true,
      sortValue: (task) => task.status,
      filterable: true,
      priority: 2,
      filterOptions: STATUS_OPTIONS
    },
    {
      id: 'owner',
      header: 'Owner',
      cell: (task) => task.owner,
      sortable: true,
      sortValue: (task) => task.owner,
      filterable: true,
      priority: 3
    },
    {
      id: 'due',
      header: 'Due',
      cell: (task) => task.due,
      sortable: true,
      sortValue: (task) => task.due,
      priority: 5
    }
  ];

  return (
    <div className="demo-tasks">
      <div className="demo-row" style={{ marginBlockEnd: '0.75rem' }}>
        <Button
          onClick={() => {
            setNewTitle('');
            setNewStatus('todo');
            setCreateOpen(true);
          }}
        >
          New task
        </Button>
        <Text as="span" color="muted">
          {tasks.length} tasks · select a row to open the detail pane
        </Text>
      </div>
      <Resizable
        className="demo-tasks__split"
        defaultSize={58}
        min={30}
        max={75}
        persist="demo-workspace-split"
        separatorLabel="Resize the task list and details"
        start={
          <div className="demo-pane">
            <DataTable
              interaction="grid"
              selection={{
                mode: 'single',
                value: selectedId ? [selectedId] : [],
                onChange: (ids) => setSelectedId(ids[0] ?? null)
              }}
              caption="Workspace tasks"
              data={tasks}
              getRowId={(task) => task.id}
              defaultQuery={{ pageSize: 5 }}
              onRowActivate={select}
              columns={columns}
            />
          </div>
        }
        end={
          <div className="demo-pane">
            {selected ? (
              <TaskDetail
                task={selected}
                onEdit={() => openEdit(selected)}
                onDelete={() => void remove(selected)}
              />
            ) : (
              <EmptyState
                variant="custom"
                title="Select a task"
                description="Choose a row in the list to see its details. The split position is stored locally."
                action={
                  <Button
                    size="sm"
                    onClick={() => {
                      const first = tasks[0];
                      if (first) select(first);
                    }}
                  >
                    Select the first task
                  </Button>
                }
              />
            )}
          </div>
        }
      />

      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit task"
        footer={
          <>
            <Button onClick={save}>Save</Button>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <FormField label="Task title">
          <Input value={editTitle} onChange={setEditTitle} />
        </FormField>
      </Dialog>

      <Dialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New task"
        footer={
          <>
            <Button onClick={create} disabled={!newTitle.trim()}>
              Create task
            </Button>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <FormField label="Task title" required>
          <Input
            value={newTitle}
            onChange={setNewTitle}
            placeholder="e.g. Review the release notes"
          />
        </FormField>
        <Select
          label="Status"
          value={newStatus}
          onChange={(value) => setNewStatus((value as TaskStatus) ?? 'todo')}
          options={STATUS_OPTIONS}
        />
      </Dialog>
    </div>
  );
}

function TaskDetail({
  task,
  onEdit,
  onDelete
}: {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="demo-card">
      <div className="demo-row">
        <Heading level={2} size="sm">
          {task.title}
        </Heading>
        <Badge variant={STATUS_VARIANT[task.status]}>{task.status}</Badge>
      </div>
      <Text color="muted">
        {task.id} · due {task.due}
      </Text>
      <div className="demo-row">
        <Avatar name={task.owner} size="sm" />
        <Text as="span">{task.owner}</Text>
      </div>
      <Divider />
      <div className="demo-row">
        <Button size="sm" onClick={onEdit}>
          Edit task
        </Button>
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete task
        </Button>
      </div>
    </div>
  );
}

function Team() {
  const members = [
    { name: 'Ada Lovelace', role: 'Engineering lead', status: 'online' as const },
    { name: 'Grace Hopper', role: 'Platform', status: 'busy' as const },
    { name: 'Alan Turing', role: 'Design systems', status: 'offline' as const }
  ];

  return (
    <div className="demo-grid">
      {members.map((member) => (
        <div className="demo-card" key={member.name}>
          <div className="demo-row">
            <Avatar name={member.name} status={member.status} />
            <div>
              <Text as="span"><strong>{member.name}</strong></Text>
              <Text color="muted">{member.role}</Text>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Settings() {
  const toast = useToast();
  const [notifications, setNotifications] = useState(true);
  const [digest, setDigest] = useState(false);
  const [density, setDensity] = useState('comfortable');

  return (
    <div className="demo-card">
      <Switch
        label="Send notifications for assigned tasks"
        checked={notifications}
        onChange={setNotifications}
      />
      <Checkbox label="Include the weekly digest" checked={digest} onChange={setDigest} />
      <Select
        label="Table density"
        value={density}
        onChange={(value) => setDensity(value ?? 'comfortable')}
        options={[
          { value: 'comfortable', label: 'Comfortable' },
          { value: 'compact', label: 'Compact' }
        ]}
        hint="Applies to the task list"
      />
      <div className="demo-row">
        <Button onClick={() => toast.success('Workspace settings saved')}>Save settings</Button>
      </div>
    </div>
  );
}