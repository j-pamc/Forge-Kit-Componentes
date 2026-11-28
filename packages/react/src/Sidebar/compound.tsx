import { Children, isValidElement, type ReactNode } from 'react';
import {
  type SidebarEntry,
  type SidebarGroup,
  type SidebarItem,
  type SidebarSection,
  type SidebarSeparator
} from './types';

type PartName = 'group' | 'item' | 'section' | 'separator';
interface MarkedPart {
  $$sidebarPart?: PartName;
}

function definePart<P>(name: PartName, displayName: string, render: (props: P) => null) {
  return Object.assign(render, { $$sidebarPart: name, displayName });
}

export interface SidebarGroupProps extends Omit<Partial<SidebarGroup>, 'items' | 'label'> {
  label?: ReactNode;
  children?: ReactNode;
}

export interface SidebarItemProps
  extends Omit<Partial<SidebarItem>, 'id' | 'items' | 'children' | 'label'> {
  id?: string;
  label?: ReactNode;
  children?: ReactNode;
}

export interface SidebarSectionProps {
  id?: string;
  label: ReactNode;
  /** Groups belonging to this section. */
  children?: ReactNode;
}

export interface SidebarSeparatorProps {
  id?: string;
}

/**
 * Composition counterparts of the data model. They render nothing on their own:
 * the parent Sidebar reads their props and renders one unified, filterable tree.
 */
export const SidebarGroupPart = definePart<SidebarGroupProps>('group', 'Sidebar.Group', () => null);
export const SidebarItemPart = definePart<SidebarItemProps>('item', 'Sidebar.Item', () => null);
export const SidebarSectionPart = definePart<SidebarSectionProps>(
  'section',
  'Sidebar.Section',
  () => null
);
export const SidebarSeparatorPart = definePart<SidebarSeparatorProps>(
  'separator',
  'Sidebar.Separator',
  () => null
);

const partOf = (child: unknown): PartName | undefined =>
  isValidElement(child) ? (child.type as MarkedPart).$$sidebarPart : undefined;

function itemsFromChildren(children: ReactNode, prefix: string): SidebarItem[] {
  const items: SidebarItem[] = [];
  Children.forEach(children, (child, index) => {
    if (partOf(child) !== 'item' || !isValidElement(child)) return;
    const props = child.props as SidebarItemProps;
    const id = props.id ?? `${prefix}-i${index}`;
    const nested = itemsFromChildren(props.children, id);
    const label = props.label ?? (typeof props.children === 'string' ? props.children : '');
    items.push({
      id,
      label,
      href: props.href,
      onSelect: props.onSelect,
      current: props.current,
      active: props.active,
      icon: props.icon,
      badge: props.badge,
      disabled: props.disabled,
      defaultOpen: props.defaultOpen,
      ...(nested.length > 0 ? { items: nested } : {})
    });
  });
  return items;
}

/** Convert `<Sidebar.Group>` / `<Sidebar.Item>` children into ordinary sidebar data. */
export function entriesFromChildren(children: ReactNode): SidebarEntry[] {
  const entries: SidebarEntry[] = [];
  let looseItems: SidebarItem[] = [];
  const flushLoose = () => {
    if (looseItems.length === 0) return;
    entries.push({ id: '__items', items: looseItems });
    looseItems = [];
  };

  Children.forEach(children, (child, index) => {
    const part = partOf(child);
    if (!part || !isValidElement(child)) return;
    const props = child.props as Record<string, unknown>;
    const id = (props.id as string | undefined) ?? `${part}-${index}`;

    if (part === 'item') {
      looseItems.push(...itemsFromChildren(child, id));
      return;
    }
    flushLoose();
    if (part === 'group') {
      entries.push({
        id,
        label: props.label as ReactNode,
        items: itemsFromChildren(props.children as ReactNode, id),
        count: props.count as number | undefined,
        collapsible: props.collapsible as boolean | undefined,
        defaultOpen: props.defaultOpen as boolean | undefined,
        showCount: props.showCount as boolean | undefined
      } satisfies SidebarGroup);
    } else if (part === 'section') {
      entries.push({ type: 'section', id, label: props.label as ReactNode } satisfies SidebarSection);
      entries.push(...entriesFromChildren(props.children as ReactNode));
    } else {
      entries.push({ type: 'separator', id } satisfies SidebarSeparator);
    }
  });
  flushLoose();
  return entries;
}
