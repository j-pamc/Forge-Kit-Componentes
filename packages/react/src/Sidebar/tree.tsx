import { Fragment, type ReactNode } from 'react';
import {
  isSection,
  isSeparator,
  type SidebarEntry,
  type SidebarGroup,
  type SidebarItem
} from './types';

/** Plain text of any label, so ReactNode labels can be filtered and type-ahead matched. */
export function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (typeof node === 'object' && 'props' in node) {
    return textOf((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return '';
}

export const contains = (text: string, query: string) =>
  text.toLocaleLowerCase().includes(query.toLocaleLowerCase());

/** Highlight every case-insensitive occurrence of the query in a text label. */
export function highlight(label: ReactNode, query: string): ReactNode {
  if (!query || (typeof label !== 'string' && typeof label !== 'number')) return label;
  const text = String(label);
  const needle = query.toLocaleLowerCase();
  const lower = text.toLocaleLowerCase();
  const parts: ReactNode[] = [];
  let from = 0;
  let at = lower.indexOf(needle);
  if (at === -1) return label;
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at));
    parts.push(<mark key={at}>{text.slice(at, at + query.length)}</mark>);
    from = at + query.length;
    at = lower.indexOf(needle, from);
  }
  if (from < text.length) parts.push(text.slice(from));
  return <Fragment>{parts}</Fragment>;
}

export const formatCount = (template: string, count: number) =>
  template.replace('{count}', String(count));

export const itemChildren = (item: SidebarItem): SidebarItem[] => item.items ?? item.children ?? [];

/** Recursive leaf count, used for the badge next to a group title. */
export function countItems(items: SidebarItem[]): number {
  return items.reduce((total, item) => {
    const children = itemChildren(item);
    return total + (children.length > 0 ? countItems(children) : 1);
  }, 0);
}

export const groupKey = (group: SidebarGroup, index: number) => `g:${group.id || index}`;
export const itemKey = (item: SidebarItem, parent: string, index: number) =>
  `i:${parent}:${item.id || index}`;

/** First-render state for every branch (groups and nested items). */
export function branchDefaults(
  entries: SidebarEntry[],
  defaultGroupOpen: boolean
): Record<string, boolean> {
  const defaults: Record<string, boolean> = {};
  const walk = (items: SidebarItem[], parent: string) => {
    for (const [index, item] of items.entries()) {
      const children = itemChildren(item);
      if (children.length === 0) continue;
      const key = itemKey(item, parent, index);
      defaults[key] = item.defaultOpen ?? false;
      walk(children, key);
    }
  };
  for (const [index, entry] of entries.entries()) {
    if (isSection(entry) || isSeparator(entry)) continue;
    const key = groupKey(entry, index);
    defaults[key] = entry.collapsible === false ? true : entry.defaultOpen ?? defaultGroupOpen;
    walk(entry.items, key);
  }
  return defaults;
}

/** Branches that must be open for the active item to be reachable. */
export function activeBranchKeys(
  entries: SidebarEntry[],
  isActive: (item: SidebarItem) => boolean
): string[] {
  const keys: string[] = [];
  const walk = (items: SidebarItem[], parent: string, openParents: string[]) => {
    for (const [index, item] of items.entries()) {
      const children = itemChildren(item);
      const key = itemKey(item, parent, index);
      if (isActive(item)) keys.push(...openParents, ...(children.length > 0 ? [key] : []));
      if (children.length > 0) walk(children, key, [...openParents, key]);
    }
  };
  for (const [index, entry] of entries.entries()) {
    if (isSection(entry) || isSeparator(entry)) continue;
    const key = groupKey(entry, index);
    walk(entry.items, key, [key]);
  }
  return [...new Set(keys)];
}

/** Filter the tree without flattening it: groups (and nested branches) keep their shape. */
export function filterEntries(entries: SidebarEntry[], query: string): SidebarEntry[] {
  if (!query) return entries;
  const filterItem = (item: SidebarItem): SidebarItem | null => {
    const children = itemChildren(item)
      .map(filterItem)
      .filter((child): child is SidebarItem => child !== null);
    const selfMatches = contains(textOf(item.label), query);
    if (!selfMatches && children.length === 0) return null;
    return { ...item, items: children, children: undefined };
  };

  return entries.flatMap<SidebarEntry>((entry): SidebarEntry[] => {
    if (isSeparator(entry)) return [];
    if (isSection(entry)) return [entry];
    const labelMatches = contains(textOf(entry.label), query);
    const items = labelMatches ? entry.items : entry.items.map(filterItem).filter((item) => item !== null);
    if (items.length === 0) return [];
    return [{ ...entry, items }];
  });
}

export function hasVisibleItems(entries: SidebarEntry[]): boolean {
  return entries.some(
    (entry) => !isSection(entry) && !isSeparator(entry) && entry.items.length > 0
  );
}
