/**
 * Copy and usage snippets for the per-component documentation pages.
 * The live preview lives in components/component-preview.tsx.
 */
import { componentDocsPt } from './component-docs-pt';

export interface ComponentDocText {
  description: string;
  code: string;
  /** Short guidance for components that are easy to confuse. */
  whenToUse?: string;
  /** A small side-by-side comparison; each row is question, first column, second column. */
  comparison?: { headers: [string, string]; rows: [string, string, string][] };
  /** Names of the other component pages to link from the same block. */
  related?: string[];
}

const docs: Record<string, ComponentDocText> = {
  Accordion: {
    description: 'Reveals a stack of panels one at a time, or several at once, with a button inside a heading.',
    code: "<Accordion\n  defaultValue=\"general\"\n  items={[\n    { id: 'general', title: 'General', content: <Text>Workspace name and locale.</Text> },\n    { id: 'members', title: 'Members', content: <Text>Invite people and set roles.</Text> }\n  ]}\n/>"
  },
  Alert: {
    description: 'Shows an inline message for info, success, warning or error, with an optional action and dismiss control.',
    code: '<Alert tone="info" title="Draft" description="Changes are stored until you submit." />'
  },
  AppShell: {
    description: 'The full-viewport frame with header, sidebar, main and footer landmarks plus skip links.',
    code: '<AppShell header={<Navbar brand="Apollo" />} sidebar={<Sidebar items={items} />}><Page /></AppShell>'
  },
  Avatar: {
    description: 'Shows a person or team image with initials as the fallback and an optional status dot.',
    code: '<Avatar name="Ada Lovelace" status="online" />'
  },
  ConfirmProvider: {
    description: 'Provides the confirm() function: an alert dialog that resolves to true or false.',
    code: '<ConfirmProvider>\n  <App />\n</ConfirmProvider>'
  },
  DialogProvider: {
    description: 'Provides useDialog(): open dialogs from code and await their result.',
    code: '<DialogProvider>\n  <App />\n</DialogProvider>'
  },
  FocusScope: {
    description: 'Keeps Tab inside a region and returns focus when it unmounts; Dialog uses it for its own focus handling.',
    code: '<FocusScope trap>\n  <button>First</button>\n  <button>Last</button>\n</FocusScope>'
  },
  ForgeKCProvider: {
    description: 'Sets mode, density, direction, locale and texts for everything below it.',
    code: '<ForgeKCProvider locale="en">\n  <App />\n</ForgeKCProvider>'
  },
  ThemeScript: {
    description: 'An inline script for the head that sets the theme before the first paint.',
    code: '<ThemeScript />'
  },
  ToastProvider: {
    description: 'Provides useToast() and renders the toast region.',
    code: '<ToastProvider>\n  <App />\n</ToastProvider>'
  },
  Badge: {
    description: 'A static label for a status or count, often on another element; not a control.',
    code: '<Badge tone="success">Done</Badge>',
    whenToUse:
      'Use Badge for a static status or count, often on another element. It is a label, not a control. Use Chip when the user selects, removes or clicks the label.',
    comparison: {
      headers: ['Badge', 'Chip'],
      rows: [
        ['Interactive?', 'No — a static label', 'Yes — select, remove or click it'],
        ['Shows a status or count?', 'Yes — that is its job', 'No — it shows a filter or a value'],
        ['Selectable or removable?', 'No', 'Yes — toggle or remove it']
      ]
    },
    related: ['Chip']
  },
  Breadcrumb: {
    description: 'Shows the path to the current page and marks the last item with aria-current.',
    code: "<Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Tasks' }]} />"
  },
  Button: {
    description: 'Triggers an action, with variants, sizes, icons and a loading state that keeps focus.',
    code: '<Button>Save changes</Button>',
    whenToUse:
      'For close actions use Button with an icon, or the built-in close of each component (Dialog, Toast, Alert, Tabs and Chip).'
  },
  Card: {
    description: 'A bordered surface that groups a header, a body and a footer of related content.',
    code: '<Card header="Project Apollo" footer="Updated today">Three open tasks and one blocked.</Card>'
  },
  Carousel: {
    description: 'Moves a set of slides with scroll-snap, buttons, keyboard and optional auto-play.',
    code: "<Carousel label=\"Highlights\" slides={[{ id: 'a', content: 'First slide' }, { id: 'b', content: 'Second slide' }, { id: 'c', content: 'Third slide' }]} />"
  },
  Charts: {
    description: 'Draws accessible SVG bar, line, area, pie, donut, scatter and combo charts over a table of rows, with a compact mode for small series, a data table alternative, loading and error states and CSV and SVG export. Import it from @forgekc/react/charts.',
    code: "<Charts type=\"bar\" title=\"Tasks per week\" x=\"week\" y=\"done\" data={[{ week: 'W1', done: 4 }, { week: 'W2', done: 7 }, { week: 'W3', done: 5 }]} />"
  },
  Pipeline: {
    description: 'Stages of a build or workflow left to right with the state of each as text. Import it from @forgekc/react/diagrams.',
    code: "<Pipeline label=\"Deploy\" stages={[{ id: 'build', label: 'Build', status: 'success' }, { id: 'test', label: 'Test', status: 'running', dependsOn: ['build'] }]} />"
  },
  Checkbox: {
    description:
      'A native checkbox with a clickable label and indeterminate support. The group mode puts related options in a fieldset and reports the selected values.',
    code: '<Checkbox label="Send notifications" checked={on} onChange={setOn} />\n<CheckboxGroup label="Channels" options={channels} value={values} onChange={setValues} />'
  },
  Chip: {
    description: 'An interactive label you can select as a filter, remove or click.',
    code: '<Chip label="Design" />',
    whenToUse:
      'Use Chip when the user acts on the label: a filter to toggle, a value to remove, or a choice to click. Use Badge for a static status or count.',
    comparison: {
      headers: ['Chip', 'Badge'],
      rows: [
        ['Interactive?', 'Yes — select, remove or click it', 'No — a static label'],
        ['Shows a status or count?', 'No — it shows a filter or a value', 'Yes — that is its job'],
        ['Selectable or removable?', 'Yes — toggle or remove it', 'No']
      ]
    },
    related: ['Badge']
  },
  Code: {
    description:
      'Renders inline code in prose or a full code block with language highlighting, a file title, Copy, line numbers, highlighted lines, wrapping, tabs and an optional window frame.',
    code: '<Text>Install with <Code>npm install</Code> first.</Text>\n<Code block language="tsx" title="app/layout.tsx" copy frame="window">{source}</Code>',
    whenToUse:
      'Use inline Code with children for a command or identifier inside a sentence. Use block with language and copy for a standalone snippet; add title for a file name, wrap to wrap long lines (otherwise they scroll horizontally), and tabs to switch between several snippets in one block. lineNumbers and highlight call out specific lines. frame="window" adds a desktop-window top bar with dots, title or language, and Copy.'
  },
  ColorPicker: {
    description: 'Chooses a color with channel sliders, a hex field and preset swatches, and shows its contrast against a reference color.',
    code: '<ColorPicker label="Brand color" defaultValue="#4f46e5" swatches={[\'#4f46e5\', \'#0ea5e9\', \'#16a34a\', \'#dc2626\']} />'
  },
  Command: {
    description: 'A keyboard-first palette that filters grouped actions and runs the chosen one.',
    code: "<Command label=\"Command palette\" defaultOpen commands={[{ id: 'new', label: 'New project', group: 'Project', onSelect: () => {} }, { id: 'open', label: 'Open settings', group: 'App', onSelect: () => {} }]} />"
  },
  Container: {
    description: 'Centres content at a maximum width with token padding.',
    code: '<Container size="lg"><Text>Page content</Text></Container>'
  },
  DataTable: {
    description: 'A semantic table with sorting, filters, selection, inline editing, expansion and a responsive card list.',
    code: '<DataTable data={rows} getRowId={(row) => row.id} columns={columns} />'
  },
  DatePicker: {
    description: 'A locale-ordered typeable date field with a calendar in a popover.',
    code: '<DatePicker label="Due date" value={date} onChange={setDate} />'
  },
  Dialog: {
    description: 'A native modal frame with sizes, focus return, dirty-state confirmation and internal scrolling. Side placements and the alert role are modes of Dialog.',
    code: '<Dialog open={open} onOpenChange={setOpen} title="Edit project" footer={<Button>Save</Button>}><Form /></Dialog>'
  },
  Divider: {
    description: 'Separates content horizontally or vertically, with an optional label.',
    code: '<Divider label="or" />'
  },
  Menu: {
    description: 'A menu button with actions, checkbox and radio items and one level of submenus.',
    code: "<Menu\n  trigger={<Button>Actions</Button>}\n  items={[\n    { id: 'edit', label: 'Edit project' },\n    { id: 'duplicate', label: 'Duplicate' },\n    { type: 'separator', id: 'sep' },\n    { id: 'delete', label: 'Delete project', variant: 'danger' }\n  ]}\n/>"
  },
  EmptyState: {
    description: 'A clear block for no data, no results, errors, offline or custom content, with actions.',
    code: '<EmptyState variant="no-results" action={<Button onClick={clear}>Clear filters</Button>} />'
  },
  ErrorBoundary: {
    description:
      'Catches errors thrown while rendering a part of the page and shows a fallback instead of breaking the whole page.',
    code: '<ErrorBoundary\n  fallback={(error, reset) => <Button onClick={reset}>Try again</Button>}\n  onError={(error) => console.error(error)}\n  resetKeys={[userId]}\n>\n  <Widget userId={userId} />\n</ErrorBoundary>'
  },
  FieldGroup: {
    description: 'A fieldset with a legend for related controls.',
    code: "<FieldGroup label=\"Assignment\">\n  <Select label=\"Priority\" options={[{ value: 'low', label: 'Low' }, { value: 'high', label: 'High' }]} />\n</FieldGroup>"
  },
  FileExplorer: {
    description: 'Browses folders and files in two panes with breadcrumb navigation, inline rename and confirmed delete.',
    code: '<FileExplorer label="Project files" defaultCurrentId={null} items={[{ id: \'src\', name: \'src\', kind: \'folder\', parentId: null }, { id: \'readme\', name: \'README.md\', kind: \'file\', parentId: null, size: 1200 }, { id: \'app\', name: \'app.tsx\', kind: \'file\', parentId: \'src\', size: 3400 }]} />'
  },
  FileUpload: {
    description: 'A file picker with drag and drop that validates type, size and count on the client and lists the chosen files.',
    code: '<FileUpload label="Attachments" multiple accept="image/*,.pdf" />'
  },
  Form: {
    description: 'Handles submit without reloads, aggregates errors, focuses the first problem and prevents double submits.',
    code: '<Form onSubmit={save}><FormField label="Name"><Input /></FormField><Button type="submit">Save</Button></Form>'
  },
  FormField: {
    description: 'Connects a label, hint and error to the control with generated ids and ARIA.',
    code: '<FormField label="Project name" hint="Shown in the list"><Input /></FormField>'
  },
  Gantt: {
    description: 'One working project timeline: Day, Week, Month, Quarter and Year scales, a Today control, a filter bar, a sticky table with a splitter, progress, dependencies, milestones, overdue tasks, a working-day calendar and a critical path. Import it from @forgekc/react/planning.',
    code: '<Gantt\n  label="Release plan"\n  defaultScale="week"\n  showProgress\n  today="2026-11-27"\n  items={[\n    { id: \'a\', name: \'Design\', group: \'Discovery\', start: \'2026-11-02\', end: \'2026-11-06\', progress: 100 },\n    { id: \'b\', name: \'Build\', group: \'Delivery\', start: \'2026-11-09\', end: \'2026-11-20\', progress: 40, dependsOn: [\'a\'] }\n  ]}\n/>'
  },
  Grid: {
    description: 'A container-driven grid whose items can span columns at different container widths.',
    code: '<Grid columns={12} gap="md"><GridItem span={6}>Half</GridItem></Grid>'
  },
  GridItem: {
    description: 'A child of Grid with responsive column spans.',
    code: '<GridItem span={12} spanMd={6} spanLg={4}>Card</GridItem>'
  },
  Heading: {
    description: 'A semantic heading whose visual size is chosen independently of its level.',
    code: '<Heading level={2} size="lg">Sprint overview</Heading>'
  },
  Input: {
    description: 'A text field with labels, hints, errors, clear and password controls and async validation. Multiline values, masks and password strength are modes of Input.',
    code: '<Input label="Email" type="email" placeholder="ada@example.com" />'
  },
  Kanban: {
    description: 'A board of columns (and optional swimlanes) whose cards move by pointer, menu or keyboard, with work-in-progress limits, optimistic moves and Undo. Import it from @forgekc/react/planning.',
    code: '<Kanban label="Sprint board" columns={[{ id: \'todo\', title: \'To do\' }, { id: \'doing\', title: \'Doing\', limit: 3 }, { id: \'done\', title: \'Done\' }]} items={[{ id: \'a\', columnId: \'todo\', title: \'Write spec\' }, { id: \'b\', columnId: \'doing\', title: \'Build component\' }]} />'
  },
  Kbd: {
    description: 'Renders a keyboard key or shortcut with the right modifier for the platform.',
    code: "<Kbd keys={['Mod', 'K']} />"
  },
  Label: {
    description: 'A small text label for a control or a group.',
    code: '<Label>Priority</Label>'
  },
  Link: {
    description: 'A styled link that can render the host router link.',
    code: '<Link href="/workspace">Open the workspace</Link>'
  },
  ListGroup: {
    description: 'A vertical list of related items that can be selected, linked or shown as plain text.',
    code: '<ListGroup label="Projects" items={[{ id: \'a\', title: \'Apollo\', description: \'3 open tasks\' }, { id: \'b\', title: \'Borealis\', description: \'On hold\' }]} />'
  },
  LiveRegion: {
    description: 'Announces changes politely or assertively without moving focus.',
    code: '<LiveRegion message="Project saved" />'
  },
  Menubar: {
    description: 'A desktop-style horizontal menu bar whose items open drop-down menus.',
    code: '<Menubar label="Application" items={[{ id: \'file\', label: \'File\', items: [{ id: \'new\', label: \'New\' }, { id: \'open\', label: \'Open\' }] }, { id: \'edit\', label: \'Edit\', items: [{ id: \'undo\', label: \'Undo\' }] }]} />'
  },
  Nav: {
    description: 'A list of navigation links or buttons laid out as a plain list, tabs or pills.',
    code: '<Nav label="Sections" items={[{ id: \'home\', label: \'Home\', href: \'#home\', current: true }, { id: \'docs\', label: \'Docs\', href: \'#docs\' }]} />'
  },
  Navbar: {
    description: 'The top navigation with a brand, one disclosure level, actions and a mobile drawer.',
    code: '<Navbar brand="Apollo" items={items} actions={<ThemeSwitcher />} />'
  },
  NotificationCenter: {
    description: 'A persistent list of notifications with unread state, a count and a mark-all-as-read action.',
    code: '<NotificationCenter label="Notifications" items={[{ id: \'1\', title: \'Build finished\', time: \'Just now\' }, { id: \'2\', title: \'New comment\', description: \'Ada replied on T-101\', read: true }]} />'
  },
  NumberInput: {
    description: 'A numeric field with step buttons, keyboard stepping and locale-aware formatting.',
    code: '<NumberInput label="Quantity" defaultValue={1} min={0} max={99} />'
  },
  OTPInput: {
    description: 'A one-time-code field with single-character boxes, paste and auto-advance.',
    code: '<OTPInput label="Verification code" length={6} />'
  },
  Pagination: {
    description: 'Windowed page controls with boundaries, ellipses, page size and a live announcement.',
    code: '<Pagination total={120} page={page} pageSize={20} onChange={setPage} />'
  },
  Popover: {
    description: 'An anchored panel with interactive content, light focus and focus return.',
    code: '<Popover title="Members" trigger={<Button>Members</Button>}><Text>Ada Lovelace and Grace Hopper.</Text></Popover>'
  },
  Progress: {
    description: 'A determinate or indeterminate progress bar or circle with an accessible value. The spinner is a Progress shape.',
    code: '<Progress value={68} showValue label="Sprint progress" />'
  },
  Rating: {
    description: 'Lets the user pick or shows a rating from one to N stars with keyboard support.',
    code: '<Rating label="Rate this product" defaultValue={3} />'
  },
  Resizable: {
    description: 'Two panes with a keyboard- and pointer-resizable separator and optional persistence.',
    code: '<Resizable start={<div>List</div>} end={<div>Detail</div>} persist="tasks" />'
  },
  RichTextEditor: {
    description: 'Wraps an application-chosen rich text editor with a label, hint, error state, toolbar slot and safe HTML sanitizing.',
    code: '<RichTextEditor label="Notes" renderEditor={({ id, value, onChange }) => <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} />} defaultValue="<p>Hello</p>" />'
  },
  Scheduler: {
    description: 'A calendar of events with day, week, month and agenda views, where events can be created, moved and resized with the keyboard or the pointer.',
    code: '<Scheduler label="Team calendar" defaultDate="2026-11-12" items={[{ id: \'a\', title: \'Planning\', start: \'2026-11-12T09:00\', end: \'2026-11-12T10:00\' }, { id: \'b\', title: \'Review\', start: \'2026-11-13T14:00\', end: \'2026-11-13T15:30\' }]} />'
  },
  Scrollspy: {
    description: 'On this page navigation (table of contents) that highlights the section in view.',
    code: '<Scrollspy\n  title="On this page"\n  sticky\n  collapsible\n  items={[\n    { id: \'preview\', label: \'Preview\' },\n    { id: \'modes\', label: \'Modes\' },\n    { id: \'table-of-contents\', label: \'Table of contents\', level: 2 },\n    { id: \'api\', label: \'API\' }\n  ]}\n/>'
  },
  Select: {
    description: 'Picks one or several values from a known list of options, with typeahead, groups and a clear control.',
    code: "<Select\n  label=\"Priority\"\n  value={priority}\n  onChange={setPriority}\n  options={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]}\n/>",
    whenToUse:
      'Use Select with multiple when the user picks from a known list, such as team members. Add creatable for the occasional new value. Use TagsInput when the user types free text that becomes a tag.',
    comparison: {
      headers: ['Select multiple', 'TagsInput'],
      rows: [
        ['Free text?', 'No — picks from the options', 'Yes — the typed text becomes a tag'],
        ['List of options?', 'Yes — a known list of options', 'Optional suggestions only'],
        ['Validation per tag?', 'No — the options are already known', 'Yes — validate checks each tag']
      ]
    },
    related: ['TagsInput']
  },
  SessionTimeout: {
    description: 'Warns before an inactive session expires with a countdown and a way to stay signed in.',
    code: '<SessionTimeout timeoutMinutes={30} warnMinutes={2} />'
  },
  ShortcutPanel: {
    description: 'Lists the registered keyboard shortcuts with search, scope groups and an optional remap action.',
    code: '<ShortcutPanel open onOpenChange={() => {}} />'
  },
  Sidebar: {
    description: 'Grouped navigation with current-page state, a collapsed mode and a mobile drawer.',
    code: '<Sidebar title="Apollo" groups={groups} footer="Internal workspace" />'
  },
  Skeleton: {
    description: 'Placeholder shapes for loading content, hidden from assistive technology.',
    code: '<Skeleton preset="text" />'
  },
  SkipLink: {
    description: 'The first tab stop: jumps to the main landmark.',
    code: '<SkipLink href="#main" />'
  },
  Slider: {
    description: 'Chooses a value or a range by dragging a thumb or using the keyboard.',
    code: '<Slider label="Volume" defaultValue={40} />'
  },
  Spacer: {
    description: 'Pushes content apart in a flex row or column.',
    code: '<Spacer />'
  },
  Stack: {
    description: 'A vertical or horizontal flex stack with token spacing.',
    code: '<Stack direction="row" gap="md" align="center"><Avatar name="Ada Lovelace" /><Text>Ada</Text></Stack>'
  },
  Stepper: {
    description: 'Shows progress through an ordered process as a horizontal or vertical step indicator.',
    code: "<Stepper label=\"Checkout\" current=\"payment\" steps={[{ id: 'cart', label: 'Cart' }, { id: 'payment', label: 'Payment' }, { id: 'confirm', label: 'Confirm' }]} />"
  },
  Switch: {
    description: 'An immediate on/off control with a label that describes the effect.',
    code: '<Switch label="Notifications" checked={on} onChange={setOn} />'
  },
  Tabs: {
    description: 'Switches between panels with roving focus, arrow keys and lazy or mounted panels.',
    code: "<Tabs defaultValue=\"details\" items={[{ id: 'details', label: 'Details', content: <Text>Project details.</Text> }, { id: 'activity', label: 'Activity', content: <Text>Recent activity.</Text> }]} />"
  },
  TagsInput: {
    description: 'Turns free text into removable tags, such as emails, keywords or labels; suggestions are optional.',
    code: "<TagsInput label=\"Labels\" defaultValue={['design', 'api']} />",
    whenToUse:
      'Use TagsInput when the user types free text — emails, keywords or labels — and each entry becomes a tag. Suggestions are optional. Use Select with multiple when the user picks from a known list.',
    comparison: {
      headers: ['TagsInput', 'Select multiple'],
      rows: [
        ['Free text?', 'Yes — the typed text becomes a tag', 'No — picks from the options'],
        ['List of options?', 'Optional suggestions only', 'Yes — a known list of options'],
        ['Validation per tag?', 'Yes — validate checks each tag', 'No — the options are already known']
      ]
    },
    related: ['Select']
  },
  Text: {
    description: 'Body copy with size, colour and truncation options.',
    code: '<Text color="muted">Last change two minutes ago.</Text>'
  },
  TimePicker: {
    description: 'A time field made of typeable hour, minute and optional second and AM/PM segments.',
    code: '<TimePicker label="Start time" defaultValue="09:30" />'
  },
  Timeline: {
    description: 'A vertical list of events in time order, with times, descriptions and tones.',
    code: "<Timeline label=\"Order history\" items={[{ id: 'a', title: 'Order placed', time: '2026-11-10' }, { id: 'b', title: 'Packed', time: '2026-11-11' }, { id: 'c', title: 'Shipped', time: '2026-11-12', tone: 'success' }]} />"
  },
  Toast: {
    description: 'Non-blocking feedback for success, error, warning, info and promises, with pause and F8 access.',
    code: "const toast = useToast();\ntoast.success({ title: 'Project saved' });"
  },
  Toolbar: {
    description: 'Groups related controls into one tab stop and moves focus between them with the arrow keys.',
    code: '<Toolbar label="Text formatting"><Button variant="ghost">Bold</Button><Button variant="ghost">Italic</Button><Button variant="ghost">Underline</Button></Toolbar>'
  },
  Tooltip: {
    description: 'A short hover and focus hint that stays open while hovered.',
    code: '<Tooltip content="Keyboard shortcut" trigger={<Button>Help</Button>} />'
  },
  TransferList: {
    description: 'Two lists with buttons that move items between what is available and what is chosen.',
    code: "<TransferList label=\"Team\" items={[{ id: 'ada', label: 'Ada' }, { id: 'alan', label: 'Alan' }, { id: 'grace', label: 'Grace' }]} defaultValue={['ada']} />"
  },
  Tree: {
    description: 'A hierarchical list whose branches expand and collapse, with optional selection and checkboxes.',
    code: '<Tree label="Files" items={[{ id: \'src\', label: \'src\', children: [{ id: \'app\', label: \'app.tsx\' }, { id: \'index\', label: \'index.ts\' }] }, { id: \'readme\', label: \'README.md\' }]} defaultExpanded={[\'src\']} />'
  },
  VirtualList: {
    description: 'A long list that renders only the visible rows, with correct scroll height and keyboard navigation.',
    code: '<VirtualList label="Numbers" items={Array.from({ length: 1000 }, (_, i) => i)} getKey={(item) => String(item)} renderItem={(item) => `Item ${item}`} />'
  },
  VisuallyHidden: {
    description: 'Text for assistive technology only, never display:none.',
    code: '<VisuallyHidden>Orders are sorted by date.</VisuallyHidden>'
  },
  Portal: {
    description: 'Renders children into the body or an open dialog, safely on the server.',
    code: '<Portal><div role="status">Saved</div></Portal>'
  },
  CookieBanner: {
    description: 'Asks for consent per cookie category, remembers the answer and never blocks the page.',
    code: '<CookieBanner categories={[{ id: \'analytics\', label: \'Analytics\' }]} onConsent={save} />'
  },
  FilterBar: {
    description: 'Always-visible filters above any data view: chips per field, quick filters and a result count.',
    code: '<FilterBar fields={fields} value={filters} onChange={setFilters} count={rows.length} />'
  },
  Flow: {
    description: 'Process diagrams: a flowchart or BPMN read from a model or XML, and an editor with the editable prop.',
    code: '<Flow notation="flowchart" defaultValue={model} />'
  },
  Hierarchy: {
    description: 'A tree drawn as an org chart or a mind map, with collapsible branches and keyboard navigation.',
    code: '<Hierarchy label="Company" layout="org" value={{ id: \'ceo\', label: \'Ada\', children: [{ id: \'cto\', label: \'Grace\' }] }} />'
  },
  Image: {
    description: 'An image with a fixed ratio, a fallback when it fails to load and optional zoom.',
    code: '<Image src="/team.jpg" alt="The team at the offsite" ratio="16/9" />'
  },
  InplaceEdit: {
    description:
      'Text that becomes a field on click, Enter or F2, saves on Enter (Ctrl+Enter when multiline) or blur, and cancels on Escape.',
    code: '<InplaceEdit label="Project name" defaultValue="Apollo" onChange={rename} />\n<InplaceEdit label="Owner" value={owner} saveOnBlur={false} onChange={setOwner} />'
  },
  Radio: {
    description:
      'One choice from a small set. Use the group mode for a labelled set, or a single Radio for a custom layout.',
    code: "<Radio name=\"plan\" value=\"pro\" label=\"Pro\" checked={pro} onChange={setPro} />"
  },
  ScrollArea: {
    description: 'A scrollable region with a maximum size, edge shadows and keyboard access.',
    code: '<ScrollArea label="Activity" maxHeight="20rem">{items}</ScrollArea>'
  },
  ThemeSwitcher: {
    description: 'Switches light, dark or system theme, plus contrast and density, and remembers the choice.',
    code: '<ThemeSwitcher label="Theme" persist />'
  }
};

/** Every component that has a documentation page (and therefore a generated content entry). */
export const componentDocNames = Object.keys(docs);

export function componentDoc(name: string, locale = 'en'): ComponentDocText {
  const base =
    docs[name] ?? {
      description: `${name} is part of the ForgeKC component set.`,
      code: `import { ${name} } from '@forgekc/react';`
    };
  if (locale === 'pt-AO') {
    return {
      ...base,
      description: componentDocsPt[name] ?? base.description,
      // The guidance copy is editorial English; the Portuguese page keeps the neutral contract.
      whenToUse: undefined,
      comparison: undefined
    };
  }
  return base;
}
