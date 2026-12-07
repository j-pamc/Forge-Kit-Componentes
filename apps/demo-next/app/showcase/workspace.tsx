'use client';

import { useRef, useState } from 'react';
import {
  Accordion,
  Alert,
  Avatar,
  AvatarGroup,
  Badge,
  Breadcrumb,
  Button,
  Checkbox,
  Code,
  DataTable,
  DatePicker,
  Dialog,
  Divider,
  Drawer,
  EmptyState,
  ErrorBoundary,
  FieldGroup,
  Form,
  FormField,
  Heading,
  Icon,
  Input,
  Kbd,
  Label,
  Link,
  Menu,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  Select,
  Skeleton,
  Spacer,
  Switch,
  Tabs,
  Text,
  Tooltip,
  useConfirm,
  useToast,
  type MenuItem
} from '@forgekc/react';

const STRESS_OPTIONS = Array.from({ length: 5000 }, (_, index) => ({
  value: `stress-${index}`,
  label: `Item ${index + 1}`
}));

const ASSIGNEES = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'grace', label: 'Grace Hopper' },
  { value: 'alan', label: 'Alan Turing' }
];

type Task = { id: string; title: string; status: 'todo' | 'in-progress' | 'done' };

const TASKS: Task[] = [
  { id: 'T-101', title: 'Ship the date kit', status: 'done' },
  { id: 'T-102', title: 'Review the menu keyboard map', status: 'in-progress' },
  { id: 'T-103', title: 'Write the Angular adapter spec', status: 'todo' }
];

/** Throws once per crash request, then recovers when the boundary resets. */
function ActivityContent({ crashKey }: { crashKey: number }) {
  const consumed = useRef(false);
  if (crashKey > 0 && !consumed.current) {
    consumed.current = true; // throw-once: Retry in the fallback recovers
    throw new Error('Simulated render failure in <ActivityContent>');
  }
  return (
    <ul className="demo-list">
      {TASKS.map((task) => (
        <li key={task.id}>
          <Badge variant={task.status === 'done' ? 'success' : task.status === 'in-progress' ? 'info' : 'neutral'}>
            {task.status}
          </Badge>{' '}
          <Text as="span">
            {task.id} — {task.title}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export function Workspace() {
  const toast = useToast();
  const confirm = useConfirm();
  const [tasks, setTasks] = useState<Task[]>(() => TASKS.map((task) => ({ ...task })));

  // form state (validated after the first submit attempt)
  const [attempted, setAttempted] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assignee, setAssignee] = useState('');
  const [reviewers, setReviewers] = useState<string[]>(['ada']);
  const [notify, setNotify] = useState(true);
  const [due, setDue] = useState<string | null>(null);
  const [sprint, setSprint] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  const [accepted, setAccepted] = useState(false);

  const nameError = attempted && !name.trim() ? 'Project name is required' : undefined;
  const assigneeError = attempted && !assignee.trim() ? 'Choose an assignee' : undefined;
  const termsError = attempted && !accepted ? 'Accept the terms to continue' : undefined;

  // screen state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('Apollo');
  const [editDirty, setEditDirty] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [onlyMine, setOnlyMine] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [page, setPage] = useState(3);
  const [pageSize, setPageSize] = useState(20);
  const [crashKey, setCrashKey] = useState(0);
  const [rememberMe, setRememberMe] = useState(false);
  const [visibility, setVisibility] = useState('private');

  const activeFilters = [
    filterQuery.trim(),
    filterAssignee,
    filterStatus !== 'all' ? filterStatus : '',
    onlyMine ? 'mine' : '',
    includeArchived ? 'archived' : ''
  ].filter(Boolean).length;

  const clearFilters = () => {
    setFilterQuery('');
    setFilterAssignee('');
    setFilterStatus('all');
    setOnlyMine(false);
    setIncludeArchived(false);
  };

  const menuItems: MenuItem[] = [
    { id: 'edit', label: 'Edit project', onSelect: () => setEditOpen(true) },
    { id: 'duplicate', label: 'Duplicate', onSelect: () => toast.info('Project duplicated') },
    { type: 'separator', id: 'sep' },
    {
      id: 'delete',
      label: 'Delete project',
      variant: 'danger',
      onSelect: async () => {
        const ok = await confirm({
          message: 'Delete the Apollo project? This cannot be undone.',
          tone: 'danger'
        });
        if (ok) {
          toast.success({
            title: 'Project deleted',
            action: { kind: 'undo', onClick: () => toast.info('Project restored') }
          });
        }
      }
    }
  ];

  const contextItems: MenuItem[] = [
    { id: 'copy', label: 'Copy link', onSelect: () => toast.info('Link copied') },
    { id: 'pin', label: 'Pin to top', onSelect: () => toast.info('Pinned') },
    { id: 'archive', label: 'Archive', variant: 'danger', onSelect: () => toast.warning('Archived') }
  ];

  const exportReport = () =>
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 700)),
      {
        loading: 'Exporting the report…',
        success: () => 'Report exported',
        error: () => 'Export failed'
      }
    );

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Home', href: '/' },
          { label: 'Projects', href: '/' },
          { label: 'Apollo' }
        ]}
      />

      <div className="demo-row" style={{ alignItems: 'center' }}>
        <AvatarGroup>
          <Avatar name="Ada Lovelace" status="online" />
          <Avatar name="Grace Hopper" status="busy" />
          <Avatar name="Alan Turing" />
        </AvatarGroup>
        <Badge variant="info">Sprint 24</Badge>
        <Badge variant="warning">At risk</Badge>
        <Text color="muted" as="span">
          Last change 2 minutes ago · shortcut <Kbd keys={['Mod', 'K']} platform="mac" />
        </Text>
        <Spacer />
        <Menu
          items={menuItems}
          trigger={<Button variant="secondary">Actions</Button>}
        />
      </div>

      <Divider />

      <Tabs
        defaultValue="details"
        items={[
          {
            id: 'details',
            label: 'Details',
            content: (
              <>
                <Heading level={2} size="sm">
                  Project details
                </Heading>
                <Alert
                  variant="info"
                  title="Draft"
                  description="Changes are stored locally until you submit the form."
                />
                <Text color="muted">
                  Set the project details, the people involved and the dates before you create the
                  project.
                </Text>
                <Form onSubmit={() => {
                  setAttempted(true);
                  if (name.trim() && accepted) {
                    toast.success({ title: 'Project created', description: name });
                  }
                }}>
                  <FormField label="Project name" required error={nameError} hint="Shown in the workspace list">
                    <Input value={name} onChange={setName} placeholder="e.g. Apollo" />
                  </FormField>
                  <FormField label="Description">
                    <Input multiline value={description} onChange={setDescription} rows={3} maxLength={280} showCount />
                  </FormField>
                  <FieldGroup label="Assignment">
                    <Select
                      label="Priority"
                      value={priority}
                      onChange={(value) => setPriority(value ?? 'medium')}
                      hint="Used in the board view"
                      options={[
                        { value: 'low', label: 'Low' },
                        { value: 'medium', label: 'Medium' },
                        { value: 'high', label: 'High', disabled: true }
                      ]}
                    />
                    <Select
                      editable
                      label="Assignee"
                      options={ASSIGNEES}
                      value={assignee}
                      onChange={(next) => setAssignee(next ?? "")}
                      onSelect={(option) => setAssignee(option.label)}
                      error={assigneeError}
                      hint="Type to filter the list"
                    />
                    <Select
                      editable
                      label="Reviewers"
                      options={ASSIGNEES}
                      multiple
                      value={reviewers}
                      onChange={setReviewers}
                      hint="Search and add more than one person"
                    />
                    <Select
                      editable
                      label="Stress test: 5,000 options"
                      options={STRESS_OPTIONS}
                      hint="Windowed list: only the visible rows are in the DOM"
                    />
                  </FieldGroup>
                  <DatePicker label="Due date" value={due} onChange={setDue} />
                  <DatePicker mode="range" label="Sprint window" value={sprint} onChange={setSprint} />
                  <Checkbox
                    label="Send me status notifications"
                    checked={notify}
                    onChange={setNotify}
                  />
                  <RadioGroup
                    label="Visibility"
                    value={visibility}
                    onChange={setVisibility}
                    options={[
                      { value: 'private', label: 'Private' },
                      { value: 'team', label: 'Team' }
                    ]}
                  />
                  <Checkbox
                    label="I accept the contribution terms"
                    checked={accepted}
                    onChange={setAccepted}
                    error={termsError}
                  />
                  <Switch
                    label="Require review before merge"
                    checked={rememberMe}
                    onChange={setRememberMe}
                    onLabel="On"
                    offLabel="Off"
                  />
                  <div className="demo-row">
                    <Button type="submit">Create project</Button>
                    <Button variant="ghost" type="button" onClick={() => setAttempted(false)}>
                      Reset
                    </Button>
                  </div>
                </Form>
              </>
            )
          },
          {
            id: 'activity',
            label: 'Activity',
            badge: TASKS.length,
            content: (
              <>
                <Heading level={2} size="sm">
                  Activity
                </Heading>
                <div className="demo-row" style={{ alignItems: 'center' }}>
                  <Progress shape="spinner" size="sm" />
                  <Text as="span" color="muted">
                    Syncing with the remote tracker
                  </Text>
                  <Spacer />
                  <Button variant="outline" size="sm" onClick={() => setLoading((was) => !was)}>
                    {loading ? 'Stop loading' : 'Preview loading'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setEmpty((was) => !was)}>
                    {empty ? 'Show results' : 'Preview empty'}
                  </Button>
                </div>
                <Progress value={65} showValue label="Sprint progress" />
                {loading ? (
                  <Skeleton preset="card" lines={2} />
                ) : empty ? (
                  <EmptyState
                    variant="no-results"
                    description="No activity matches the current filters."
                    action={<Button size="sm" onClick={() => setEmpty(false)}>Clear filters</Button>}
                  />
                ) : (
                  <ErrorBoundary resetKeys={[crashKey]}>
                    <ActivityContent crashKey={crashKey} />
                  </ErrorBoundary>
                )}
                <div className="demo-row">
                  <Button variant="danger" size="sm" onClick={() => setCrashKey((key) => key + 1)}>
                    Preview the error state
                  </Button>
                  <Text as="span" color="muted">
                    The error fallback keeps the rest of the page usable.
                  </Text>
                </div>
              </>
            )
          },
          {
            id: 'settings',
            label: 'Settings',
            content: (
              <>
                <Heading level={2} size="sm">
                  Settings
                </Heading>
                <Accordion
                  headingLevel={4}
                  defaultValue="general"
                  items={[
                    { id: 'general', title: 'General', content: <Text>Workspace name, avatar and locale.</Text> },
                    { id: 'members', title: 'Members', content: <Text>Invite people and set roles.</Text> },
                    { id: 'danger', title: 'Danger zone', content: <Text>Transfer or delete the workspace.</Text> }
                  ]}
                />
              </>
            )
          }
        ]}
      />

      <Divider />

      <Heading level={2} size="sm">
        Screen tools
      </Heading>
      <Text color="muted">
        Overlays and feedback: <Code>Dialog</Code> (dirty), <Code>Drawer</Code>,{' '}
        <Code>Dialog</Code> through <Code>useConfirm()</Code>, <Code>Toast</Code>,{' '}
        <Code>Popover</Code> and <Code>Tooltip</Code>.
      </Text>
      <div className="demo-row">
        <Button onClick={() => setEditOpen(true)}>Edit project</Button>
        <Button variant="outline" onClick={() => setFiltersOpen(true)}>
          Open filters
        </Button>
        <Button
          variant="danger"
          onClick={async () => {
            const ok = await confirm({ message: 'Archive Apollo?', tone: 'danger' });
            if (ok) toast.success('Archived');
          }}
        >
          Archive…
        </Button>
        <Button variant="secondary" onClick={() => toast.success({ title: 'Project saved', description: 'All changes are stored.', action: { kind: 'undo', onClick: () => toast.info('Change undone') } })}>
          Notify success
        </Button>
        <Button variant="secondary" onClick={() => toast.error('Could not reach the server')}>
          Notify error
        </Button>
        <Button variant="secondary" onClick={exportReport}>
          Export report…
        </Button>
        <Popover title="Members" trigger={<Button variant="ghost">Popover</Button>}>
          <p>
            <AvatarGroup>
              <Avatar name="Ada Lovelace" />
              <Avatar name="Grace Hopper" />
            </AvatarGroup>
          </p>
          <Text color="muted">Light focus, Escape closes and returns to the trigger.</Text>
        </Popover>
        <Tooltip
          content={
            <>
              Keyboard shortcut <Kbd keys={['Mod', 'K']} platform="mac" />
            </>
          }
          trigger={<Button variant="ghost">Tooltip</Button>}
        />
      </div>

      <Heading level={2} size="sm">
        Task board
      </Heading>
      <Menu trigger="contextmenu" items={contextItems}>
        <div className="demo-card">
          <Text as="span">
            <Icon name="home" size="sm" /> Right-click (or Shift+F10) this card for the{' '}
            <Code>Menu</Code>
          </Text>
          <div className="demo-row">
            {TASKS.map((task) => (
              <Badge key={task.id} variant={task.status === 'done' ? 'success' : 'neutral'}>
                {task.id}
              </Badge>
            ))}
            <Button size="sm" variant="ghost">
              Open board
            </Button>
          </div>
        </div>
      </Menu>

      <DataTable
        interaction="cell-edit"
        selection="multiple"
        caption="Tasks"
        data={tasks}
        getRowId={(task) => task.id}
        defaultQuery={{ pageSize: 5 }}
        onRowActivate={(task) => toast.info(`Opened ${task.id}`)}
        onCellEdit={({ rowId, columnId, value }) => {
          if (columnId !== 'title') return;
          setTasks((current) =>
            current.map((task) => (task.id === rowId ? { ...task, title: value } : task))
          );
        }}
        expansion={{
          render: (task) => (
            <Text as="p" color="muted">
              {task.title} — {task.status}. Use the row menu for Open and Delete, or the checkboxes
              for bulk actions.
            </Text>
          )
        }}
        actions={{
        row: [
          { id: 'open', label: 'Open', run: (task) => void toast.info(`Opened ${task.id}`) },
          {
            id: 'delete',
            label: 'Delete',
            danger: true,
            confirm: {
              title: 'Delete task?',
              message: 'This removes the task from the board.',
              confirmLabel: 'Delete'
            },
            run: (task) => {
              setTasks((current) => current.filter((item) => item.id !== task.id));
              toast.success('Task deleted');
            }
          }
        ],
        bulk: [
          {
            id: 'archive',
            label: 'Archive selected',
            run: (rows) => void toast.success(`${rows.length} tasks archived`)
          }
        ]
        }}
        columns={[
          {
            id: 'id',
            header: 'Id',
            cell: (task) => <Code>{task.id}</Code>,
            sortable: true,
            sortValue: (task) => task.id,
            filterable: true,
            priority: 4
          },
          {
            id: 'title',
            header: 'Task',
            cell: (task) => task.title,
            sortable: true,
            sortValue: (task) => task.title,
            filterable: true,
            editable: true,
            priority: 1
          },
          {
            id: 'status',
            header: 'Status',
            cell: (task) => (
              <Badge variant={task.status === 'done' ? 'success' : task.status === 'in-progress' ? 'info' : 'neutral'}>
                {task.status}
              </Badge>
            ),
            sortable: true,
            sortValue: (task) => task.status,
            filterable: true,
            priority: 2,
            options: [
              { value: 'todo', label: 'Todo' },
              { value: 'in-progress', label: 'In progress' },
              { value: 'done', label: 'Done' }
            ]
          }
        ]}
      />


      <div className="demo-row" style={{ marginTop: '1rem' }}>
        <Label>Tip</Label>
        <Text as="span" color="muted">
          Press <Kbd keys={['Shift', 'F10']} /> anywhere on the card — the context menu is never
          the only path: <Link href="/">the toolbar above</Link> has the same actions.
        </Text>
        <Spacer />
        <Text as="span" color="muted">
          <Icon name="info" size="sm" /> Keyboard and screen-reader checks are part of the release.
        </Text>
      </div>

      <Pagination
        total={120}
        page={page}
        pageSize={pageSize}
        onChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        pageSizeOptions={[20, 50, 100]}
        showTotal
      />

      {/* overlays (portalled/native) */}
      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit project"
        dirty={editDirty}
        footer={
          <>
            <Button
              onClick={() => {
                setEditDirty(false);
                setEditOpen(false);
                toast.success('Project updated');
              }}
            >
              Save
            </Button>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <FormField label="Project name">
          <Input
            value={editName}
            onChange={(value) => {
              setEditName(value);
              setEditDirty(true);
            }}
          />
        </FormField>
        <Text color="muted">
          Closing with unsaved changes asks for confirmation (<Code>dialog.confirmClose</Code>).
        </Text>
      </Dialog>

      <Drawer open={filtersOpen} onOpenChange={setFiltersOpen} title="Filters" size="xl" resizable persist>
        <Text color="muted">Narrow the board. The filters combine and apply together.</Text>
        <FormField label="Search" hint="Task id or title">
          <Input
            value={filterQuery}
            onChange={setFilterQuery}
            placeholder="T-101 or date kit"
          />
        </FormField>
        <Select
          label="Assignee"
          value={filterAssignee}
          onChange={(value) => setFilterAssignee(value ?? '')}
          options={[{ value: '', label: 'Anyone' }, ...ASSIGNEES]}
        />
        <RadioGroup
          label="Status"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: 'all', label: 'All' },
            { value: 'open', label: 'Open' },
            { value: 'done', label: 'Done' }
          ]}
        />
        <Checkbox label="Only my tasks" checked={onlyMine} onChange={setOnlyMine} />
        <Switch label="Include archived" checked={includeArchived} onChange={setIncludeArchived} />
        <Divider />
        <div className="demo-row demo-drawer-footer">
          <Button variant="ghost" onClick={clearFilters}>
            Clear
          </Button>
          <Button onClick={() => setFiltersOpen(false)}>
            Apply{activeFilters > 0 ? ` (${activeFilters})` : ''}
          </Button>
        </div>
      </Drawer>
    </>
  );
}
