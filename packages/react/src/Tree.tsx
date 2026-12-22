'use client';

import {
  cloneElement,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode
} from 'react';
import { applyFilters, type FilterField, type FilterState } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { isRtl } from './dir';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import type { FilterBarProps } from './FilterBar';
import { parentMapFromNodes, type TreeNode } from './Tree/model';

export type { TreeNode } from './Tree/model';

export type TreeSize = 'sm' | 'md';
export type TreeColumnAlign = 'start' | 'center' | 'end';
export type TreePart =
  | 'item'
  | 'row'
  | 'toggle'
  | 'spacer'
  | 'checkbox'
  | 'label'
  | 'group'
  | 'filter-bar'
  | 'scroll'
  | 'table'
  | 'caption'
  | 'head'
  | 'header'
  | 'grid-row'
  | 'cell'
  | 'lead'
  | 'indent'
  | 'expand'
  | 'gap'
  | 'marker'
  | 'text'
  | 'sr';
type TreePartsProps = PartsProps<TreePart>;

/** A column of the treegrid mode; the first column holds the tree. */
export interface TreeColumn {
  /** Stable id used by the row cells and the DOM attributes. */
  id: string;
  /** Visible column header. */
  header: string;
  /** Text alignment of the header and its cells. */
  align?: TreeColumnAlign;
}

export interface TreeProps
  extends Omit<
      HTMLAttributes<HTMLDivElement>,
      'children' | 'onSelect' | 'checked' | 'defaultChecked' | 'selected' | 'onChange'
    >,
    TreePartsProps {
  /** Hierarchical nodes to render; each branch expands and collapses. */
  items?: TreeNode[];
  /** Columns in display order. When present the tree renders as a treegrid and the first column holds the tree. */
  columns?: TreeColumn[];
  /** A `<FilterBar fields={…} />` element rendered above the treegrid; cloned with `value`, `onChange` and `count`. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state of the treegrid. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Controlled ids of the expanded branches. */
  expanded?: string[];
  /** Initial expanded branch ids when uncontrolled. */
  defaultExpanded?: string[];
  /** Called with the next expanded ids when a branch opens or closes. */
  onExpandedChange?: (ids: string[]) => void;
  /** Controlled id of the selected node. */
  selected?: string;
  /** Initial selected id when uncontrolled. */
  defaultSelected?: string;
  /** Called with the node id when a node is selected. */
  onSelect?: (id: string) => void;
  /** Shows a checkbox per node and enables the mixed parent state. */
  checkable?: boolean;
  /** Controlled ids of the checked nodes and their descendants. */
  checked?: string[];
  /** Initial checked ids when uncontrolled. */
  defaultChecked?: string[];
  /** Called with the next checked ids after a checkbox toggles. */
  onChange?: (ids: string[]) => void;
  /** Accessible name of the tree or treegrid. */
  label?: string;
  /** Visible caption rendered above the column headers in treegrid mode. */
  caption?: string;
  /** Row height and text size token. */
  size?: TreeSize;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('tree');
const TABLE_TEXTS = messagesFor('treeTable');

interface FlatNode {
  node: TreeNode;
  level: number;
  parentId: string | null;
  siblings: TreeNode[];
  posinset: number;
}

type CheckedState = 'true' | 'false' | 'mixed';
type ParentMap = Map<string, string | null>;
type VisibleIds = Set<string>;

/** Leaf ids under a node, itself included when it has no children. */
const leafIds = (node: TreeNode): string[] =>
  node.children?.length ? node.children.flatMap(leafIds) : [node.id];

/** The node id and every descendant id. */
const subtreeIds = (node: TreeNode): string[] =>
  node.children?.length ? [node.id, ...node.children.flatMap(subtreeIds)] : [node.id];

const checkedStateOf = (node: TreeNode, checked: Set<string>): CheckedState => {
  if (!node.children?.length) return checked.has(node.id) ? 'true' : 'false';
  // A branch is true only when every leaf below it is checked: a parent id in `checked` alone is not
  // enough, otherwise a partially checked branch would report "true" (T1311).
  const leaves = leafIds(node);
  const count = leaves.filter((id) => checked.has(id)).length;
  if (count === 0) return 'false';
  return count === leaves.length ? 'true' : 'mixed';
};

/** Nearest ancestor of `id` that is currently visible, or undefined. */
const nearestVisibleAncestor = (
  id: string,
  parentById: ParentMap,
  visibleIds: VisibleIds
): string | undefined => {
  let current = parentById.get(id) ?? null;
  while (current) {
    if (visibleIds.has(current)) return current;
    current = parentById.get(current) ?? null;
  }
  return undefined;
};

/** Stable empty array so a missing collection does not create a new identity every render. */
const EMPTY_NODES: TreeNode[] = [];

export const Tree = forwardRef<HTMLDivElement, TreeProps>(function Tree(inputProps, ref) {
  const props = useDefaults('Tree', inputProps);
  const part = useParts<TreePart>('tree', props);
  const {
    items,
    columns,
    filterBar,
    filters,
    defaultFilters,
    onFiltersChange,
    expanded,
    defaultExpanded,
    onExpandedChange,
    selected,
    defaultSelected,
    onSelect,
    checkable = false,
    checked,
    defaultChecked,
    onChange,
    label,
    caption,
    size = 'md',
    color,
    background,
    shortcuts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    onKeyDown,
    ...rest
  } = props;
  const nodes = items ?? EMPTY_NODES;
  const { texts: ctxTexts } = useForgeKC();
  const [innerExpanded, setInnerExpanded] = useState<string[]>(defaultExpanded ?? []);
  const [innerSelected, setInnerSelected] = useState<string | undefined>(defaultSelected);
  const [innerChecked, setInnerChecked] = useState<string[]>(defaultChecked ?? []);
  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const [activeColumnId, setActiveColumnId] = useState<string | undefined>(columns?.[0]?.id);
  const [innerFilters, setInnerFilters] = useState<FilterState>(
    () => defaultFilters ?? { search: '', filters: [] }
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('Tree', rootRef, color, background);
  const itemRefs = useRef(new Map<string, HTMLDivElement>());
  const cellRefs = useRef(new Map<string, HTMLTableCellElement>());
  const typeahead = useRef('');
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const grid = columns !== undefined;
  const expandedIds = expanded ?? innerExpanded;
  const selectedId = selected ?? innerSelected;
  const checkedIds = checked ?? innerChecked;

  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);

  const parentById = useMemo(() => parentMapFromNodes(nodes), [nodes]);

  const providedFields = filterBar?.props.fields;
  const filterFields = useMemo<FilterField[]>(() => {
    if (providedFields) return providedFields;
    if (columns?.length) {
      return columns.map((column) => ({
        id: column.id,
        label: column.header,
        type: 'text' as const,
        get: (node: TreeNode) => node.cells?.[column.id]
      }));
    }
    // Tree mode has no columns: the search matches the visible label.
    return [
      {
        id: 'label',
        label: 'Label',
        type: 'text' as const,
        get: (node: TreeNode) => node.label
      }
    ];
  }, [columns, providedFields]);

  const filtersControlled = filters !== undefined;
  const filterState = filters ?? innerFilters;
  const commitFilters = (next: FilterState) => {
    if (!filtersControlled) setInnerFilters(next);
    onFiltersChange?.(next);
  };

  /** Every node of the hierarchy, depth first. */
  const allNodes = useMemo(() => {
    const out: TreeNode[] = [];
    const walk = (items: TreeNode[]) => {
      for (const node of items) {
        out.push(node);
        if (node.children?.length) walk(node.children);
      }
    };
    walk(nodes);
    return out;
  }, [nodes]);

  const matchingNodes = useMemo(
    () => applyFilters(allNodes, filterFields, filterState),
    [allNodes, filterFields, filterState]
  );
  const filtering = matchingNodes.length !== allNodes.length;

  /** Matching nodes plus every ancestor, so a filtered branch keeps its place in the tree. */
  const keptIds = useMemo(() => {
    if (!filtering) return null;
    const keep = new Set<string>();
    for (const node of matchingNodes) {
      let current: string | null | undefined = node.id;
      while (current && !keep.has(current)) {
        keep.add(current);
        current = parentById.get(current) ?? null;
      }
    }
    return keep;
  }, [filtering, matchingNodes, parentById]);

  /** Branches on a path to a match open while filtering, even if the user had them collapsed. */
  const filterExpanded = useMemo(() => {
    const open = new Set<string>();
    if (!keptIds) return open;
    for (const id of keptIds) {
      const parent = parentById.get(id);
      if (parent) open.add(parent);
    }
    return open;
  }, [keptIds, parentById]);

  const visible = useMemo(() => {
    const out: FlatNode[] = [];
    const walk = (items: TreeNode[], level: number, parentId: string | null) => {
      const kept = keptIds ? items.filter((node) => keptIds.has(node.id)) : items;
      kept.forEach((node, index) => {
        out.push({ node, level, parentId, siblings: kept, posinset: index + 1 });
        const openForFilter = filterExpanded.has(node.id);
        if (node.children?.length && (expandedSet.has(node.id) || openForFilter)) {
          walk(node.children, level + 1, node.id);
        }
      });
    };
    walk(nodes, 1, null);
    return out;
  }, [nodes, expandedSet, keptIds, filterExpanded]);

  const visibleIds = useMemo(() => new Set(visible.map((item) => item.node.id)), [visible]);

  // Roving focus follows the nearest visible ancestor when the focused node leaves the tree (a collapsed
  // branch or filtered data), never the first node in the list (T1311/T1312).
  const activeId = useMemo(() => {
    if (focusedId) {
      const focused = visible.find((item) => item.node.id === focusedId);
      if (focused && !focused.node.disabled) return focusedId;
      const ancestorId = nearestVisibleAncestor(focusedId, parentById, visibleIds);
      const ancestor = visible.find((item) => item.node.id === ancestorId);
      if (ancestor && !ancestor.node.disabled) return ancestorId;
    }
    return visible.find((item) => !item.node.disabled)?.node.id;
  }, [focusedId, visible, visibleIds, parentById]);

  const currentColumnId =
    columns?.find((column) => column.id === activeColumnId)?.id ?? columns?.[0]?.id;

  // New columns leave the old cursor behind: reset the active column to the first one (T1312).
  const columnSignature = useMemo(() => (columns ?? []).map((column) => column.id).join('\n'), [columns]);
  const firstColumnId = columns?.[0]?.id;
  useEffect(() => {
    if (firstColumnId) setActiveColumnId(firstColumnId);
  }, [columnSignature, firstColumnId]);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`tree.${key}`] ?? DEFAULT_TEXTS[key];

  const tableTextOf = (key: keyof typeof TABLE_TEXTS) =>
    ctxTexts?.[`treeTable.${key}`] ?? TABLE_TEXTS[key];

  const root = part('root', {
    className: grid ? 'fkc-tree-table' : undefined,
    style: colorStyle('tree', color, background)
  });
  const itemPart = part('item');
  const rowPart = part('row');
  const togglePart = part('toggle');
  const spacerPart = part('spacer');
  const checkboxPart = part('checkbox');
  const labelPart = part('label');
  const groupPart = part('group');
  const filterBarPart = part('filter-bar', { className: 'fkc-tree-table__filter-bar' });
  const scrollPart = part('scroll', { className: 'fkc-tree-table__scroll' });
  const tablePart = part('table', { className: 'fkc-tree-table__table' });
  const captionPart = part('caption', { className: 'fkc-tree-table__caption' });
  const headPart = part('head', { className: 'fkc-tree-table__head' });
  const headerPart = part('header', { className: 'fkc-tree-table__header' });
  const gridRowPart = part('grid-row', { className: 'fkc-tree-table__row' });
  const cellPart = part('cell', { className: 'fkc-tree-table__cell' });
  const leadPart = part('lead', { className: 'fkc-tree-table__lead' });
  const indentPart = part('indent', { className: 'fkc-tree-table__indent' });
  const expandPart = part('expand', { className: 'fkc-tree-table__toggle' });
  const gapPart = part('gap', { className: 'fkc-tree-table__spacer' });
  const markerPart = part('marker', { className: 'fkc-tree-table__marker' });
  const textPart = part('text', { className: 'fkc-tree-table__text' });
  const srPart = part('sr', { className: 'fkc-tree-table__sr' });

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  useEffect(
    () => () => {
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
    },
    []
  );

  // When the focused node disappears, focus its nearest visible ancestor if the browser dropped focus
  // to the body with the removed element.
  useEffect(() => {
    if (!focusedId || visibleIds.has(focusedId)) return;
    const targetId =
      nearestVisibleAncestor(focusedId, parentById, visibleIds) ?? visible[0]?.node.id;
    if (!targetId) return;
    setFocusedId(targetId);
    if (typeof document !== 'undefined' && document.activeElement === document.body) {
      if (grid && currentColumnId) {
        cellRefs.current.get(`${targetId}:${currentColumnId}`)?.focus();
      } else {
        itemRefs.current.get(targetId)?.focus();
      }
    }
  }, [focusedId, visibleIds, visible, parentById, grid, currentColumnId]);

  const setExpandedIds = (next: string[]) => {
    if (expanded === undefined) setInnerExpanded(next);
    onExpandedChange?.(next);
  };

  const selectNode = (id: string) => {
    if (selected === undefined) setInnerSelected(id);
    onSelect?.(id);
  };

  const toggleExpanded = (id: string, open: boolean) => {
    if (open === expandedSet.has(id)) return;
    setExpandedIds(open ? [...expandedIds, id] : expandedIds.filter((value) => value !== id));
  };

  const branchIds = (list: TreeNode[]): string[] =>
    list.flatMap((node) =>
      node.children?.length ? [node.id, ...branchIds(node.children)] : []
    );

  useComponentShortcuts(
    'Tree',
    {
      expandAll: {
        keys: 'Mod+Alt+E',
        handler: () => setExpandedIds(branchIds(nodes))
      },
      collapseAll: {
        keys: 'Mod+Alt+C',
        handler: () => setExpandedIds([])
      }
    },
    shortcuts
  );

  const toggleChecked = (node: TreeNode) => {
    const state = checkedStateOf(node, checkedSet);
    const next = new Set(checkedIds);
    for (const id of subtreeIds(node)) {
      if (state === 'true') next.delete(id);
      else next.add(id);
    }
    // A parent id stays in the set only while every leaf under it is checked: unchecking one child unchecks the branch.
    const prune = (list: TreeNode[]) => {
      for (const item of list) {
        if (!item.children?.length) continue;
        prune(item.children);
        const leaves = leafIds(item);
        if (next.has(item.id) && !leaves.every((leaf) => next.has(leaf))) next.delete(item.id);
      }
    };
    prune(nodes);
    const values = [...next];
    if (checked === undefined) setInnerChecked(values);
    onChange?.(values);
  };

  const focusNode = (id: string) => {
    setFocusedId(id);
    itemRefs.current.get(id)?.focus();
  };

  const indexOf = (id: string) => visible.findIndex((item) => item.node.id === id);

  const nextEnabled = (from: number, direction: 1 | -1) => {
    for (let index = from + direction; index >= 0 && index < visible.length; index += direction) {
      const item = visible[index]!;
      if (!item.node.disabled) return item;
    }
    return undefined;
  };

  const enabledParent = (item: FlatNode) => {
    let parentId = item.parentId;
    while (parentId) {
      const parent = visible.find((entry) => entry.node.id === parentId);
      if (!parent) return undefined;
      if (!parent.node.disabled) return parent;
      parentId = parent.parentId;
    }
    return undefined;
  };

  const typeaheadSearch = (term: string, start: number) => {
    for (let offset = 1; offset <= visible.length; offset += 1) {
      const item = visible[(start + offset + visible.length) % visible.length]!;
      if (!item.node.disabled && item.node.label.toLowerCase().startsWith(term.toLowerCase())) {
        return item;
      }
    }
    return undefined;
  };

  const handleTypeahead = (key: string) => {
    if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
    typeaheadTimer.current = setTimeout(() => {
      typeahead.current = '';
    }, 500);

    let buffer = typeahead.current + key;
    const start = activeId ? indexOf(activeId) : -1;
    let found = typeaheadSearch(buffer, start);
    if (!found && buffer.length > 1) {
      buffer = key;
      found = typeaheadSearch(buffer, start);
    }
    typeahead.current = buffer;
    if (found) focusNode(found.node.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-fkc-node]');
    const id = target?.dataset.fkcNode;
    if (!id) return;
    const current = visible.find((item) => item.node.id === id);
    if (!current) return;

    const key = event.key;
    const rtl = isRtl(event.currentTarget);
    const expandKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const collapseKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    const hasChildren = Boolean(current.node.children?.length);

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      if (current.node.disabled) return;
      const next = nextEnabled(indexOf(id), key === 'ArrowDown' ? 1 : -1);
      if (next) focusNode(next.node.id);
      return;
    }

    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      const list = key === 'Home' ? visible : [...visible].reverse();
      const next = list.find((item) => !item.node.disabled);
      if (next) focusNode(next.node.id);
      return;
    }

    if (key === expandKey) {
      event.preventDefault();
      if (current.node.disabled || !hasChildren) return;
      if (!expandedSet.has(id)) {
        toggleExpanded(id, true);
        return;
      }
      const first = visible.find((item) => item.parentId === id && !item.node.disabled);
      if (first) focusNode(first.node.id);
      return;
    }

    if (key === collapseKey) {
      event.preventDefault();
      if (current.node.disabled) return;
      if (hasChildren && expandedSet.has(id)) {
        toggleExpanded(id, false);
        return;
      }
      const parent = enabledParent(current);
      if (parent) focusNode(parent.node.id);
      return;
    }

    if (key === '*') {
      event.preventDefault();
      if (current.node.disabled) return;
      const next = new Set(expandedIds);
      for (const sibling of current.siblings) {
        if (sibling.children?.length) next.add(sibling.id);
      }
      setExpandedIds([...next]);
      return;
    }

    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      if (current.node.disabled) return;
      selectNode(id);
      if (key !== 'Enter' && checkable) toggleChecked(current.node);
      return;
    }

    if (key.length === 1 && key !== ' ' && key !== '*') {
      event.preventDefault();
      if (current.node.disabled) return;
      handleTypeahead(key);
    }
  };

  const handleItemClick = (event: MouseEvent<HTMLDivElement>, node: TreeNode) => {
    event.stopPropagation();
    if (node.disabled) return;
    setFocusedId(node.id);
    selectNode(node.id);
    if (node.children?.length) toggleExpanded(node.id, !expandedSet.has(node.id));
  };

  const handleItemFocus = (event: FocusEvent<HTMLDivElement>, node: TreeNode) => {
    if (event.target !== event.currentTarget || node.disabled) return;
    setFocusedId(node.id);
  };

  const focusCell = (rowId: string, columnId?: string) => {
    const targetColumn = columnId ?? columns?.[0]?.id;
    if (!targetColumn) return;
    setFocusedId(rowId);
    setActiveColumnId(targetColumn);
    cellRefs.current.get(`${rowId}:${targetColumn}`)?.focus();
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (target.closest('button')) return;

    const cell = target.closest<HTMLElement>('[role="gridcell"]');
    const rowId = cell?.dataset.fkcRow;
    const columnId = cell?.dataset.fkcCol;
    if (!rowId || !columnId || !columns) return;

    const itemIndex = visible.findIndex((item) => item.node.id === rowId);
    const item = visible[itemIndex];
    const columnIndex = columns.findIndex((column) => column.id === columnId);
    if (!item || columnIndex < 0) return;

    const key = event.key;
    const rtl = isRtl(event.currentTarget);
    const inwardKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const outwardKey = rtl ? 'ArrowRight' : 'ArrowLeft';
    const hasChildren = Boolean(item.node.children?.length);
    const isExpanded = hasChildren && (expandedSet.has(rowId) || filterExpanded.has(rowId));

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      const next = visible[itemIndex + (key === 'ArrowDown' ? 1 : -1)];
      if (next) focusCell(next.node.id, columnId);
      return;
    }

    if (key === 'Home' || key === 'End') {
      event.preventDefault();
      const next = key === 'Home' ? visible[0] : visible[visible.length - 1];
      if (next) focusCell(next.node.id, columns[0]?.id);
      return;
    }

    if (key === inwardKey) {
      event.preventDefault();
      if (columnIndex === 0 && hasChildren && !isExpanded) {
        toggleExpanded(rowId, true);
        return;
      }
      const nextColumn = columns[columnIndex + 1];
      if (nextColumn) focusCell(rowId, nextColumn.id);
      return;
    }

    if (key === outwardKey) {
      event.preventDefault();
      if (columnIndex > 0) {
        focusCell(rowId, columns[columnIndex - 1]!.id);
        return;
      }
      if (hasChildren && isExpanded) {
        toggleExpanded(rowId, false);
        return;
      }
      if (item.parentId) focusCell(item.parentId, columns[0]?.id);
      return;
    }

    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      selectNode(rowId);
    }
  };

  const renderNodes = (items: TreeNode[], level: number): ReactNode => {
    const visible = keptIds ? items.filter((node) => keptIds.has(node.id)) : items;
    return visible.map((node, index) => {
      const id = node.id;
      const visibleChildren =
        node.children && keptIds
          ? node.children.filter((child) => keptIds.has(child.id))
          : (node.children ?? []);
      const hasChildren = visibleChildren.length > 0;
      const isExpanded = hasChildren && (expandedSet.has(id) || filterExpanded.has(id));
      const isSelected = selectedId === id;
      const checkState = checkable ? checkedStateOf(node, checkedSet) : undefined;

      return (
        <div
          key={id}
          ref={(element) => {
            if (element) itemRefs.current.set(id, element);
            else itemRefs.current.delete(id);
          }}
          role="treeitem"
          className={itemPart.className}
          style={itemPart.style}
          aria-level={level}
          aria-setsize={visible.length}
          aria-posinset={index + 1}
          aria-expanded={hasChildren ? isExpanded : undefined}
          aria-selected={isSelected}
          aria-checked={checkState}
          aria-disabled={node.disabled || undefined}
          tabIndex={id === activeId ? 0 : -1}
          data-fkc-node={id}
          data-fkc-selected={isSelected ? '' : undefined}
          data-fkc-disabled={node.disabled ? '' : undefined}
          data-fkc-expanded={hasChildren ? String(isExpanded) : undefined}
          data-fkc-checked={checkState === 'true' ? 'true' : checkState === 'mixed' ? 'mixed' : undefined}
          onClick={(event) => handleItemClick(event, node)}
          onFocus={(event) => handleItemFocus(event, node)}
        >
          <span className={rowPart.className} style={rowPart.style}>
            {hasChildren ? (
              <span className={togglePart.className} style={togglePart.style} aria-hidden="true" />
            ) : (
              <span className={spacerPart.className} style={spacerPart.style} aria-hidden="true" />
            )}
            {checkable ? (
              <span className={checkboxPart.className} style={checkboxPart.style} aria-hidden="true" />
            ) : null}
            <span className={labelPart.className} style={labelPart.style}>
              {node.label}
            </span>
          </span>
          {isExpanded && hasChildren ? (
            <div role="group" className={groupPart.className} style={groupPart.style}>
              {renderNodes(node.children ?? [], level + 1)}
            </div>
          ) : null}
        </div>
      );
    });
  };

  const ariaLabel =
    label ??
    (rest['aria-label'] as string | undefined) ??
    (grid ? tableTextOf('label') : textOf('label'));

  if (grid) {
    const filterBarNode = filterBar ? (
      <div className={filterBarPart.className} style={filterBarPart.style}>
        {cloneElement(filterBar, {
          value: filterState,
          onChange: commitFilters,
          count: matchingNodes.length
        })}
      </div>
    ) : null;

    return (
      <div
        {...rest}
        ref={setRootRef}
        className={root.className}
        style={root.style}
        data-fkc-size={size}
        data-fkc-layout="grid"
      >
        {filterBarNode}
        <div className={scrollPart.className} style={scrollPart.style}>
          <table
            className={tablePart.className}
            style={tablePart.style}
            role="treegrid"
            aria-label={ariaLabel}
            onKeyDown={handleGridKeyDown}
          >
            {caption ? (
              <caption className={captionPart.className} style={captionPart.style}>
                {caption}
              </caption>
            ) : null}
            <thead className={headPart.className} style={headPart.style}>
              <tr role="row">
                {columns!.map((column) => (
                  <th
                    key={column.id}
                    className={headerPart.className}
                    style={headerPart.style}
                    role="columnheader"
                    scope="col"
                    data-fkc-align={column.align}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const id = item.node.id;
                const hasChildren = Boolean(item.node.children?.length);
                const isExpanded = hasChildren && (expandedSet.has(id) || filterExpanded.has(id));
                const isSelected = selectedId === id;
                const toggleText = isExpanded ? tableTextOf('collapse') : tableTextOf('expand');

                return (
                  <tr
                    key={id}
                    className={gridRowPart.className}
                    style={gridRowPart.style}
                    role="row"
                    aria-level={item.level}
                    aria-setsize={item.siblings.length}
                    aria-posinset={item.posinset}
                    aria-expanded={hasChildren ? isExpanded : undefined}
                    aria-selected={isSelected}
                    data-fkc-row={id}
                    data-fkc-selected={isSelected ? '' : undefined}
                  >
                    {columns!.map((column) => (
                      <td
                        key={column.id}
                        className={cellPart.className}
                        style={cellPart.style}
                        role="gridcell"
                        data-fkc-row={id}
                        data-fkc-col={column.id}
                        data-fkc-align={column.align}
                        tabIndex={id === activeId && column.id === currentColumnId ? 0 : -1}
                        ref={(node) => {
                          if (node) cellRefs.current.set(`${id}:${column.id}`, node);
                          else cellRefs.current.delete(`${id}:${column.id}`);
                        }}
                        onFocus={() => {
                          setFocusedId(id);
                          setActiveColumnId(column.id);
                        }}
                      >
                        {column.id === columns![0]!.id ? (
                          <span className={leadPart.className} style={leadPart.style}>
                            <span
                              className={indentPart.className}
                              aria-hidden="true"
                              style={
                                {
                                  '--fkc-tree-table-depth': item.level - 1,
                                  ...indentPart.style
                                } as CSSProperties
                              }
                            />
                            {hasChildren ? (
                              <button
                                type="button"
                                className={expandPart.className}
                                style={expandPart.style}
                                aria-label={toggleText}
                                aria-expanded={isExpanded}
                                tabIndex={-1}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleExpanded(id, !isExpanded);
                                }}
                              />
                            ) : (
                              <span
                                className={gapPart.className}
                                style={gapPart.style}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={markerPart.className}
                              style={markerPart.style}
                              aria-hidden="true"
                            />
                            <span className={textPart.className} style={textPart.style}>
                              {item.node.cells?.[column.id] ?? item.node.label}
                            </span>
                            {isSelected ? (
                              <span className={srPart.className} style={srPart.style}>
                                {tableTextOf('selected')}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          item.node.cells?.[column.id]
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div
      {...rest}
      ref={setRootRef}
      role="tree"
      aria-label={ariaLabel}
      className={root.className}
      style={root.style}
      data-fkc-size={size}
      onKeyDown={handleKeyDown}
    >
      {renderNodes(nodes, 1)}
    </div>
  );
});

Tree.displayName = 'Tree';
