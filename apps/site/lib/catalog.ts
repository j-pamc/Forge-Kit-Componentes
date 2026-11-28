/**
 * Component catalogue for the documentation. Names are the contract
 * names; group titles are display copy. Keep this list in sync with
 * packages/react/src/<Name>/component.json.
 *
 * One entry per surviving component: the merged wrappers and the parts that
 * live inside another component are not pages. They are listed below as
 * aliases so their old URLs keep working and so the generated API stays
 * covered by the completeness test.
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
    items: [
      'Avatar',
      'Badge',
      'Card',
      'Chip',
      'Divider',
      'Image',
      'ListGroup'
    ]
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

import redirectsData from './families.json';

export const componentCount = componentGroups.reduce((total, group) => total + group.items.length, 0);

export const componentNames = componentGroups.flatMap((group) => group.items);

interface RedirectEntry {
  from: string;
  to: string;
  hash?: string;
}

interface RedirectFile {
  componentAliases: RedirectEntry[];
  guideAliases: RedirectEntry[];
}

const redirectFile = redirectsData as RedirectFile;

/** A merged wrapper that is now a mode of the surviving component. */
export interface ComponentAliasTarget {
  name: string;
  section: string;
}

/** A part that moved to a section of a guide page. */
export interface GuideAliasTarget {
  page: string;
  section: string;
}

/** Old component URLs that redirect to the mode of the component that replaced them. */
export const componentAliases: Record<string, ComponentAliasTarget> = Object.fromEntries(
  redirectFile.componentAliases.map((entry) => [entry.from, { name: entry.to, section: entry.hash ?? '' }])
);

/** Old component URLs that redirect to a section of a guide page. */
export const guideAliases: Record<string, GuideAliasTarget> = Object.fromEntries(
  redirectFile.guideAliases.map((entry) => [entry.from, { page: entry.to, section: entry.hash ?? '' }])
);

/**
 * Every name the API still exports that is deliberately not a page. The
 * catalogue completeness test uses this explicit list: wrappers carry an
 * `@deprecated` marker, while parts such as AvatarGroup and GridItem are real
 * exports that live in another component's sections.
 */
export const retiredComponents: string[] = [...new Set([
  ...Object.keys(componentAliases),
  ...Object.keys(guideAliases)
])];

const retired = new Set(retiredComponents);

export const isRetired = (name: string): boolean => retired.has(name);

export const componentAliasOf = (name: string): ComponentAliasTarget | undefined => componentAliases[name];

export const guideAliasOf = (name: string): GuideAliasTarget | undefined => guideAliases[name];

/** The target of an old component URL, whatever kind of alias it is. */
export interface LegacyTarget {
  /** Surviving component name, for component aliases. */
  name?: string;
  /** Guide page slug, for guide aliases. */
  page?: string;
  section: string;
}

export const legacyTargetOf = (name: string): LegacyTarget | undefined => {
  const component = componentAliasOf(name);
  if (component) return { name: component.name, section: component.section };
  const guide = guideAliasOf(name);
  if (guide) return { page: guide.page, section: guide.section };
  return undefined;
};

export { componentModes, type ComponentMode } from './component-modes';

/** The first entry of this component's old page, or the component itself. */
export const pageOf = (name: string): string => name;

/** Every surviving component has exactly one page. */
export const pageNames = componentNames;

/** Display label for a page; it is the component name now that families are gone. */
export const pageLabel = (name: string): string => name;

export interface ComponentFamily {
  title: string;
  members: string[];
}

/** Families no longer exist; kept as a small compatibility shim for callers. */
export const familyOf = (_name: string): ComponentFamily | undefined => undefined;

export const pagesOfGroup = (group: CatalogGroup): string[] => [...group.items];

export function componentSlug(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function componentNameFromSlug(slug: string): string | undefined {
  return componentNames.find((name) => componentSlug(name) === slug);
}

/** Old slugs are not pages, but the generated route still needs them for a server redirect. */
export function retiredNameFromSlug(slug: string): string | undefined {
  return retiredComponents.find((name) => componentSlug(name) === slug);
}

export function groupOf(name: string): string {
  return componentGroups.find((group) => group.items.includes(name))?.title ?? 'Components';
}
