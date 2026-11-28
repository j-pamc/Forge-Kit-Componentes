import type { ElementType, HTMLAttributes, ReactNode } from 'react';

/** One navigation target. `items` is an alias of the original `children`. */
export interface SidebarItem {
  id: string;
  label: ReactNode;
  href?: string;
  onSelect?: () => void;
  /** Original current-page marker; still honoured. */
  current?: boolean;
  /** Same as `current`, set by `activeHref` / `isActive`. */
  active?: boolean;
  icon?: ReactNode;
  /** Small trailing count or tag rendered next to the label. */
  badge?: ReactNode;
  /** One level of nested items, rendered with a chevron disclosure. */
  children?: SidebarItem[];
  /** Preferred name for nested items; takes precedence over `children`. */
  items?: SidebarItem[];
  disabled?: boolean;
  /** Open this branch on first render instead of leaving it collapsed. */
  defaultOpen?: boolean;
}

export interface SidebarGroup {
  id: string;
  label?: ReactNode;
  items: SidebarItem[];
  /** Override the automatic (recursive) item count. */
  count?: number;
  collapsible?: boolean;
  defaultOpen?: boolean;
  showCount?: boolean;
}

/** A heading between groups, e.g. `{ type: 'section', label: 'Reference' }`. */
export interface SidebarSection {
  type: 'section';
  id?: string;
  label: ReactNode;
}

/** A visual rule between groups. */
export interface SidebarSeparator {
  type: 'separator';
  id?: string;
}

export type SidebarEntry = SidebarGroup | SidebarSection | SidebarSeparator;

export function isSection(entry: SidebarEntry): entry is SidebarSection {
  return 'type' in entry && entry.type === 'section';
}

export function isSeparator(entry: SidebarEntry): entry is SidebarSeparator {
  return 'type' in entry && entry.type === 'separator';
}

export interface SidebarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  title?: ReactNode;
  /** Groups, section headings and separators in document order. */
  groups?: SidebarEntry[];
  items?: SidebarItem[];
  /** Composition API (`<Sidebar.Group>`, `<Sidebar.Item>`, …) alongside `groups`/`items`. */
  children?: ReactNode;
  footer?: ReactNode;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  toggleLabel?: string;
  navLabel?: string;
  linkComponent?: ElementType;
  shortcut?: boolean;
  /** push (default): the expanded sidebar takes layout space. overlay: it floats over the content on wide screens. */
  variant?: 'push' | 'overlay';
  /** Remember the collapsed state (and the open branches) in localStorage under this key (uncontrolled use only). */
  persist?: string;
  className?: string;
  /** Render a search box above the tree. A string seeds the query. */
  filter?: boolean | string;
  /** Called with the raw search text on every keystroke. */
  onFilterChange?: (value: string) => void;
  filterLabel?: string;
  filterPlaceholder?: string;
  noResultsLabel?: string;
  /** Mark the matching item as current and reveal it inside the sidebar. */
  activeHref?: string;
  /** Custom active check; wins together with `activeHref` over `item.current`. */
  isActive?: (item: SidebarItem) => boolean;
  /** Show a count of items next to collapsible group titles. */
  showCount?: boolean;
  /** Groups are disclosures by default; set false for plain group labels. */
  collapsibleGroups?: boolean;
  /** Open groups on first render (auto-expanded ancestors of the active item always open). */
  defaultGroupOpen?: boolean;
  /** Width in px (or a CSS length / media query) below which the tree becomes a drawer. */
  drawerBelow?: number | string;
  /** Stick to the top of the scrolling container and scroll the tree itself. */
  sticky?: boolean;
}
