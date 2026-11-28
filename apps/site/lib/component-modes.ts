/**
 * Client-safe component mode metadata: the migration snippets a component
 * page needs. The alias/redirect tables stay in `lib/catalog.ts` on the server.
 */

/**
 * One entry per numbered component mode. The page renders one live example
 * per entry, taken from the story named in `example`, with a migration
 * snippet. `preview` is only for modes whose Storybook args cannot describe
 * the interface (an element trigger, a composed part).
 */
export interface ComponentMode {
  /** Section id used by the old URL's hash. */
  id: string;
  title: string;
  /** Names the API still exports for this mode; shown as "Replaces". */
  replaces: string[];
  /** `mode` is a merged component; `part` lives inside the surviving component. */
  kind?: 'mode' | 'part';
  /** Story name whose literal args are the live example. */
  example?: string;
  /** Hand-made live example for modes that need JSX. */
  preview?: string;
  /** Code that moves a caller from the old name to this mode. */
  migration: string;
}

export const componentModes: Record<string, ComponentMode[]> = {
  Accordion: [
    {
      id: 'collapse',
      title: 'Collapsible panel',
      replaces: ['Collapse'],
      kind: 'part',
      preview: 'collapse',
      migration: '<Collapse trigger="Advanced settings">…</Collapse>'
    }
  ],
  Alert: [
    {
      id: 'banner',
      title: 'Announcement banner',
      replaces: ['AnnouncementBar'],
      example: 'Banner',
      migration: '<Alert variant="banner" tone="info" title="Version 2 is available." />'
    }
  ],
  Avatar: [
    {
      id: 'group',
      title: 'Stacked group',
      replaces: ['AvatarGroup'],
      kind: 'part',
      preview: 'avatar-group',
      migration: '<AvatarGroup max={3}><Avatar name="Ada Lovelace" /><Avatar name="Grace Hopper" /></AvatarGroup>'
    }
  ],
  Breadcrumb: [
    {
      id: 'pathname',
      title: 'Built from the pathname',
      replaces: ['AutoBreadcrumb'],
      example: 'Pathname',
      migration: "<Breadcrumb pathname=\"/workspace/tasks\" routes={{ '/workspace': 'Workspace' }} />"
    }
  ],
  Button: [
    {
      id: 'button-group',
      title: 'Group of buttons',
      replaces: ['ButtonGroup'],
      kind: 'part',
      preview: 'button-group',
      migration: '<ButtonGroup label="Text alignment"><Button>Left</Button><Button>Center</Button></ButtonGroup>'
    },
    {
      id: 'split-button',
      title: 'Split button',
      replaces: ['SplitButton'],
      kind: 'part',
      preview: 'split-button',
      migration: '<SplitButton label="Save" items={items} />'
    },
    {
      id: 'toggle',
      title: 'Two-state button',
      replaces: ['Toggler'],
      kind: 'part',
      preview: 'toggler',
      migration: '<Toggler defaultPressed={bold} onPressedChange={setBold}>Bold</Toggler>'
    }
  ],
  Carousel: [
    {
      id: 'gallery',
      title: 'Gallery',
      replaces: ['Galleria'],
      example: 'Gallery',
      migration: '<Carousel thumbnails fullscreen fit="contain" slides={slides} />'
    }
  ],
  Charts: [
    {
      id: 'compact',
      title: 'Compact sparkline',
      replaces: ['Sparkline'],
      example: 'Compact',
      migration: '<Charts compact type="line" title="Visits" data={data} x="index" y="value" />'
    }
  ],
  Checkbox: [
    {
      id: 'group',
      title: 'Group',
      replaces: ['CheckboxGroup'],
      kind: 'part',
      preview: 'checkbox-group',
      migration: '<CheckboxGroup label="Channels" value={values} onChange={setValues} options={channels} />'
    }
  ],
  Code: [
    {
      id: 'inline',
      title: 'Inline code',
      replaces: [],
      example: 'Inline',
      migration: 'Run <Code>pnpm install</Code> before the first build.'
    },
    {
      id: 'block',
      title: 'Code block with Copy',
      replaces: [],
      example: 'Block',
      migration: '<Code block language="tsx" copy>{source}</Code>'
    },
    {
      id: 'file-name',
      title: 'Block with a file name',
      replaces: [],
      example: 'WithFileName',
      migration: '<Code block language="tsx" title="app/layout.tsx" copy>{source}</Code>'
    },
    {
      id: 'tabs',
      title: 'Several snippets in tabs',
      replaces: [],
      example: 'Tabs',
      migration:
        "<Code tabs={[\n  { label: 'npm', language: 'bash', code: 'npm install @forgekc/react' },\n  { label: 'pnpm', language: 'bash', code: 'pnpm add @forgekc/react' }\n]} />"
    },
    {
      id: 'window',
      title: 'Window frame',
      replaces: [],
      example: 'WindowFrame',
      migration: '<Code block frame="window" language="tsx" title="App.tsx" copy>{source}</Code>'
    }
  ],
  DataTable: [
    {
      id: 'multi-sort',
      title: 'Sorting by several columns',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable\n  multiSort\n  columns={columns}\n  data={tasks}\n  getRowId={(row) => row.id}\n  defaultQuery={{ sorts: [{ columnId: 'status', direction: 'asc' }, { columnId: 'points', direction: 'desc' }] }}\n/>"
    },
    {
      id: 'filters',
      title: 'Filters and quick filters',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable columns={columns} data={tasks} getRowId={(row) => row.id} filterBar={{ quickFilters }} />"
    },
    {
      id: 'selection',
      title: 'Selection and bulk actions',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable\n  selection=\"multiple\"\n  columns={columns}\n  data={tasks}\n  getRowId={(row) => row.id}\n  actions={{ bulk: [{ id: 'done', label: 'Mark done', run: markDone }] }}\n/>"
    },
    {
      id: 'pagination',
      title: 'Pagination and page size',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable columns={columns} data={tasks} getRowId={(row) => row.id} pagination={{ sizes: [10, 25, 50] }} />"
    },
    {
      id: 'editing',
      title: 'Inline editing',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable\n  interaction=\"cell-edit\"\n  columns={columns}\n  data={rows}\n  getRowId={(row) => row.id}\n  onCellEdit={({ rowId, columnId, value }) => save(rowId, columnId, value)}\n/>"
    },
    {
      id: 'expansion',
      title: 'Row details',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable\n  columns={columns}\n  data={tasks}\n  getRowId={(row) => row.id}\n  expansion={{ render: (row) => <p>{row.title}</p> }}\n/>"
    },
    {
      id: 'virtual',
      title: 'Virtual rows',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable columns={columns} data={rows} getRowId={(row) => row.id} pagination={{ virtual: true }} />"
    },
    {
      id: 'empty',
      title: 'Empty state',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable columns={columns} data={[]} getRowId={(row) => row.id} />"
    },
    {
      id: 'loading',
      title: 'Loading state',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable\n  columns={columns}\n  data={loadTasks}\n  getRowId={(row) => row.id}\n  states={{ loading: 'skeleton', skeletonRows: 4 }}\n/>"
    },
    {
      id: 'error',
      title: 'Error state',
      replaces: [],
      preview: 'data-table',
      migration: "<DataTable columns={columns} data={loadTasks} getRowId={(row) => row.id} />"
    }
  ],
  DatePicker: [
    {
      id: 'range',
      title: 'Date range',
      replaces: ['DateRangePicker'],
      example: 'RangeMode',
      migration: '<DatePicker mode="range" label="Sprint window" presets={presets} />'
    },
    {
      id: 'inline',
      title: 'Inline calendar',
      replaces: ['Calendar'],
      example: 'InlineMode',
      migration: '<DatePicker inline label="Due date" today="2026-11-20" />'
    }
  ],
  Dialog: [
    {
      id: 'placement',
      title: 'Side placement',
      replaces: ['Drawer'],
      example: 'DrawerMode',
      migration: '<Dialog placement="end" title="Filters">…</Dialog>'
    },
    {
      id: 'alertdialog',
      title: 'Alert dialog',
      replaces: ['AlertDialog'],
      example: 'AlertDialogMode',
      migration: '<Dialog role="alertdialog" title="Delete project?" message="This cannot be undone." onConfirm={remove} />'
    }
  ],
  Flow: [
    {
      id: 'read-only',
      title: 'Read-only diagram',
      replaces: ['Diagram', 'Flowchart'],
      example: 'Default',
      migration: '<Flow notation="flowchart" defaultValue={model} />'
    },
    {
      id: 'bpmn',
      title: 'BPMN',
      replaces: ['Bpmn'],
      example: 'Bpmn',
      migration: '<Flow notation="bpmn" source={xml} />'
    },
    {
      id: 'editor',
      title: 'Editor',
      replaces: ['FlowEditor', 'FlowEditorView'],
      example: 'Editable',
      preview: 'flow-editor',
      migration: '<Flow editable defaultValue={model} />'
    }
  ],
  Gantt: [
    {
      id: 'day',
      title: 'Day scale',
      replaces: [],
      example: 'DayScale',
      migration: '<Gantt label="Sprint plan" defaultScale="day" tasks={tasks} />'
    },
    {
      id: 'week',
      title: 'Week scale',
      replaces: [],
      example: 'WeekScale',
      migration: '<Gantt label="Release plan" defaultScale="week" tasks={tasks} />'
    },
    {
      id: 'month',
      title: 'Month scale',
      replaces: [],
      example: 'MonthScale',
      migration: '<Gantt label="Roadmap" defaultScale="month" tasks={tasks} />'
    },
    {
      id: 'quarter',
      title: 'Quarter scale',
      replaces: [],
      example: 'QuarterScale',
      migration: '<Gantt label="Roadmap" defaultScale="quarter" tasks={tasks} />'
    },
    {
      id: 'year',
      title: 'Year scale',
      replaces: [],
      example: 'YearScale',
      migration: '<Gantt label="Portfolio" defaultScale="year" tasks={tasks} />'
    },
    {
      id: 'dependencies',
      title: 'Dependencies',
      replaces: [],
      example: 'Dependencies',
      migration: '<Gantt showTable tasks={tasks} onDependencyCreate={addLink} />'
    },
    {
      id: 'critical-path',
      title: 'Critical path',
      replaces: [],
      example: 'CriticalPath',
      migration: '<Gantt showCritical calendar={{ workingDays: [1, 2, 3, 4, 5], holidays }} tasks={tasks} />'
    },
    {
      id: 'milestones',
      title: 'Milestones',
      replaces: [],
      example: 'Milestones',
      migration: '<Gantt showTable tasks={[{ id: \'launch\', name: \'Public launch\', start: \'2026-12-16\', end: \'2026-12-16\', milestone: true }]} />'
    },
    {
      id: 'read-only',
      title: 'Read-only',
      replaces: [],
      example: 'ReadOnly',
      migration: '<Gantt showTable tasks={tasks} />'
    }
  ],
  Hierarchy: [
    {
      id: 'org',
      title: 'Org chart',
      replaces: ['OrgChart'],
      example: 'Org',
      migration: '<Hierarchy layout="org" value={root} />'
    },
    {
      id: 'mind',
      title: 'Mind map',
      replaces: ['MindMap'],
      example: 'Mind',
      migration: '<Hierarchy layout="mind" value={root} />'
    }
  ],
  Image: [
    {
      id: 'icon',
      title: 'Icon',
      replaces: ['ImageIcon'],
      example: 'IconMode',
      migration: '<Image variant="icon" src="/icons/rocket.svg" alt="Launch" />'
    },
    {
      id: 'logo',
      title: 'Logo',
      replaces: ['Logo'],
      example: 'LogoMode',
      migration: '<Image variant="logo" src="/logo.svg" srcDark="/logo-dark.svg" alt="ForgeKC" />'
    }
  ],
  Input: [
    {
      id: 'password',
      title: 'Password with strength',
      replaces: ['PasswordInput'],
      example: 'PasswordWithStrength',
      migration: '<Input type="password" strength label="Password" />'
    },
    {
      id: 'mask',
      title: 'Masked value',
      replaces: ['MaskedInput'],
      example: 'Masked',
      migration: '<Input mask="+244 999 999 999" unmask label="Phone" />'
    },
    {
      id: 'area',
      title: 'Multi-line area',
      replaces: ['Textarea'],
      example: 'Multiline',
      migration: '<Input multiline rows={4} autoResize maxRows={10} label="Notes" />'
    }
  ],
  DropdownMenu: [
    {
      id: 'dropdown-trigger',
      title: 'Element trigger',
      replaces: ['Menu'],
      preview: 'menu-click',
      migration: '<DropdownMenu items={items} trigger={<Button>Actions</Button>} />'
    },
    {
      id: 'context-trigger',
      title: 'Context menu',
      replaces: ['ContextMenu'],
      preview: 'menu-context',
      migration: '<Menu items={items} trigger="contextmenu">Right-click here</Menu>'
    }
  ],
  ListGroup: [
    {
      id: 'ordered',
      title: 'Numbered list',
      replaces: [],
      example: 'Ordered',
      migration: '<ListGroup ordered label="Release steps" items={steps} />'
    },
    {
      id: 'reorderable',
      title: 'Reorderable list',
      replaces: [],
      example: 'Reorderable',
      migration: '<ListGroup reorderable label="Priorities" items={items} onReorder={setOrder} />'
    },
    {
      id: 'reorder-controls',
      title: 'Reorderable with move buttons',
      replaces: [],
      example: 'ReorderableWithControls',
      migration: '<ListGroup reorderable reorderControls label="Priorities" items={items} onReorder={setOrder} />'
    }
  ],
  Progress: [
    {
      id: 'spinner',
      title: 'Spinner',
      replaces: ['Spinner'],
      example: 'Spinner',
      migration: '<Progress shape="spinner" size="md" label="Saving…" />'
    }
  ],
  Radio: [
    {
      id: 'single',
      title: 'Single radio',
      replaces: [],
      kind: 'part',
      preview: 'radio',
      migration: '<Radio name="plan" value="pro" label="Pro" checked={pro} onChange={setPro} />'
    }
  ],
  Select: [
    {
      id: 'multiple',
      title: 'Multiple values',
      replaces: ['MultiSelect'],
      example: 'Multiple',
      migration: '<Select multiple label="Assignees" options={people} defaultValue={[ada]} />'
    },
    {
      id: 'editable',
      title: 'Searchable text field',
      replaces: ['Combobox'],
      example: 'Editable',
      migration: '<Select editable label="Assignee" options={people} placeholder="Search people" />'
    },
    {
      id: 'creatable',
      title: 'Creatable values',
      replaces: ['Combobox'],
      example: 'EditableCreatable',
      migration: '<Select editable creatable label="Tag" options={tags} />'
    }
  ],
  Skeleton: [
    {
      id: 'card',
      title: 'Card preset',
      replaces: ['SkeletonCard'],
      example: 'Card',
      migration: '<Skeleton preset="card" lines={2} />'
    },
    {
      id: 'list',
      title: 'List preset',
      replaces: ['SkeletonList'],
      example: 'List',
      migration: '<Skeleton preset="list" rows={4} />'
    },
    {
      id: 'table-row',
      title: 'Table row preset',
      replaces: ['SkeletonTableRow'],
      example: 'TableRowPreset',
      migration: '<Skeleton preset="table-row" rows={2} columns={3} />'
    }
  ],
  Tabs: [
    {
      id: 'document',
      title: 'Document strip',
      replaces: ['WorkspaceTabs'],
      example: 'DocumentMode',
      migration: '<Tabs variant="document" items={files} closable onClose={close} />'
    }
  ],
  Tree: [
    {
      id: 'columns',
      title: 'Tree grid',
      replaces: ['TreeTable'],
      example: 'Columns',
      migration: '<Tree columns={columns} nodes={nodes} defaultExpanded={["dev"]} />'
    }
  ]
};

