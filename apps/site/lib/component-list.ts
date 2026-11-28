/**
 * The small, client-safe part of the component catalogue: names, display
 * labels and slugs only. The alias/redirect tables and the mode migration
 * snippets stay in `lib/catalog.ts` and are read on the server.
 */

export interface CatalogGroup {
  id: string;
  title: string;
  items: string[];
}

export const componentGroups: CatalogGroup[] = [
  {
    id: 'forms',
    title: 'Forms and inputs',
    items: [
      'Button',
      'Checkbox',
      'ColorPicker',
      'DatePicker',
      'FileUpload',
      'Form',
      'FormField',
      'InplaceEdit',
      'Input',
      'NumberInput',
      'OTPInput',
      'Radio',
      'Rating',
      'RichTextEditor',
      'Select',
      'Slider',
      'Switch',
      'TagsInput',
      'ThemeSwitcher',
      'TimePicker',
      'TransferList'
    ]
  },
  {
    id: 'typography',
    title: 'Typography',
    items: ['Code', 'Heading', 'Kbd', 'Link', 'Text']
  },
  {
    id: 'display',
    title: 'Display',
    items: ['Avatar', 'Badge', 'Card', 'Chip', 'Divider', 'Image', 'ListGroup']
  },
  {
    id: 'disclosure',
    title: 'Disclosure',
    items: ['Accordion']
  },
  {
    id: 'visualisation',
    title: 'Media and data visualisation',
    items: ['Carousel', 'Charts', 'Flow', 'Hierarchy', 'Pipeline', 'Timeline']
  },
  {
    id: 'feedback',
    title: 'Feedback',
    items: [
      'Alert',
      'CookieBanner',
      'EmptyState',
      'ErrorBoundary',
      'NotificationCenter',
      'Progress',
      'SessionTimeout',
      'Skeleton',
      'Toast'
    ]
  },
  {
    id: 'overlays',
    title: 'Overlays and menus',
    items: ['Command', 'Dialog', 'DropdownMenu', 'Popover', 'ShortcutPanel']
  },
  {
    id: 'navigation',
    title: 'Navigation',
    items: [
      'Breadcrumb',
      'Menubar',
      'Nav',
      'Navbar',
      'Pagination',
      'Scrollspy',
      'Sidebar',
      'Stepper',
      'Tabs',
      'Toolbar',
      'Tree'
    ]
  },
  {
    id: 'layout',
    title: 'Layout and shell',
    items: ['AppShell', 'Grid', 'Resizable', 'ScrollArea']
  },
  {
    id: 'data',
    title: 'Data',
    items: ['DataTable', 'FileExplorer', 'FilterBar', 'Gantt', 'Kanban', 'Scheduler']
  }
];

export const componentCount = componentGroups.reduce((total, group) => total + group.items.length, 0);
export const componentNames = componentGroups.flatMap((group) => group.items);

/** The first entry of this component's old page, or the component itself. */
export const pageOf = (name: string): string => name;

/** Every surviving component has exactly one page. */
export const pageNames = componentNames;

/** Display label for a page; it is the component name now that families are gone. */
export const pageLabel = (name: string): string => name;

export const pagesOfGroup = (group: CatalogGroup): string[] => [...group.items];

export function componentSlug(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function componentNameFromSlug(slug: string): string | undefined {
  return componentNames.find((name) => componentSlug(name) === slug);
}

export function groupOf(name: string): string {
  return componentGroups.find((group) => group.items.includes(name))?.title ?? 'Components';
}
