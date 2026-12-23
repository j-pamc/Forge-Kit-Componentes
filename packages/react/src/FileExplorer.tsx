'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC, useShortcutEngine } from './context';
import { Dialog } from './Dialog';
import { Breadcrumb, type BreadcrumbItem } from './Breadcrumb';
import { Button } from './Button';
import { Icon } from './Icon';
import { InplaceEdit } from './InplaceEdit';
import { Menu, type MenuItem } from './Menu';
import { Select } from './Select';
import { Tree } from './Tree';
import {
  expandedFolders,
  fileTypeIcon,
  folderNodes,
  formatSize,
  pathTo,
  sortContents,
  type FileExplorerSortDirection,
  type FileExplorerSortKey,
  type FileExplorerView
} from './FileExplorer/model';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import { colorStyle } from './color-props';

export type { FileExplorerSortDirection, FileExplorerSortKey, FileExplorerView };

export type FileExplorerPart = 'tree' | 'main' | 'contents' | 'row' | 'empty';
type FileExplorerPartsProps = PartsProps<FileExplorerPart>;

export type FileExplorerItemKind = 'folder' | 'file';

export interface FileExplorerItem {
  /** Stable id used by the selection, navigation and actions. */
  id: string;
  /** Visible file or folder name. */
  name: string;
  /** Folder (expandable) or file (openable) item. */
  kind: FileExplorerItemKind;
  /** Id of the containing folder; null for the root level. */
  parentId: string | null;
  /** Size in bytes, shown for files only. */
  size?: number;
  /** Modified date shown as text. */
  modified?: string;
}

export interface FileExplorerTexts {
  /** Accessible name of the whole browser. */
  label?: string;
  /** Accessible name of the folder tree. */
  folders?: string;
  /** Accessible name of the breadcrumb trail. */
  path?: string;
  /** Accessible name of the contents list. */
  contents?: string;
  /** Label of the root level in the breadcrumb. */
  root?: string;
  /** Column header for the item name. */
  columnName?: string;
  /** Column header for the item size. */
  columnSize?: string;
  /** Column header for the modified date. */
  columnModified?: string;
  /** Empty folder message. */
  empty?: string;
  /** Accessible name of the preview pane. */
  preview?: string;
  /** Delete confirmation title; receives {name}. */
  deleteTitle?: string;
  /** Delete confirmation message. */
  deleteMessage?: string;
  /** Delete confirmation button. */
  deleteConfirm?: string;
  /** Delete cancel button. */
  deleteCancel?: string;
  /** Human size template; receives {size} and {unit}. */
  size?: string;
  /** Bytes unit. */
  unitB?: string;
  /** Kilobytes unit. */
  unitKB?: string;
  /** Megabytes unit. */
  unitMB?: string;
  /** Accessible name of the list view button. */
  listView?: string;
  /** Accessible name of the grid view button. */
  gridView?: string;
  /** Accessible name of the sort control. */
  sortBy?: string;
  /** Sort option for the name. */
  sortName?: string;
  /** Sort option for the modified date. */
  sortModified?: string;
  /** Sort option for the size. */
  sortSize?: string;
  /** Context menu action to rename the target. */
  rename?: string;
  /** Context menu action to delete the target. */
  delete?: string;
  /** Context menu action to create a folder in the current folder. */
  newFolder?: string;
  /** Accessible name of the context menu. */
  contextMenu?: string;
  /** Context menu action that opens the move dialog. */
  moveTo?: string;
  /** Confirm label of the move dialog. */
  move?: string;
  /** Title of the move dialog, with a `{name}` placeholder. */
  moveTitle?: string;
}

export interface FileExplorerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect'>,
    FileExplorerPartsProps {
  /** Flat list of folders and files; parentId builds the hierarchy. */
  items: FileExplorerItem[];
  /** Controlled id of the folder shown in the contents pane. */
  currentId?: string | null;
  /** Initial folder shown when the component is uncontrolled. */
  defaultCurrentId?: string | null;
  /** Called with the folder id after navigation; null is the root. */
  onNavigate?: (id: string | null) => void;
  /** Controlled selection: one id or the list of selected contents rows. */
  selected?: string | string[];
  /** Initial selection when the component is uncontrolled: one id or a list of ids. */
  defaultSelected?: string | string[];
  /** Called with the item id when a contents row is selected. */
  onSelect?: (id: string) => void;
  /** Called with the complete selection after a row is selected. */
  onSelectionChange?: (ids: string[]) => void;
  /** Called with the item id when a file is opened. */
  onOpen?: (id: string) => void;
  /** Called with the item id and the new name after an inline rename. */
  onRename?: (id: string, name: string) => void;
  /** Called with the item id after the delete confirmation. */
  onDelete?: (id: string) => void;
  /** Called with the parent folder id when a new folder is requested. */
  onNewFolder?: (parentId: string | null) => void;
  /** Per-instance shortcut keys: `rename` (F2), `delete` (Delete), `newFolder` (Mod+Alt+F); `false` disables one. */
  shortcuts?: ComponentShortcutsProp;
  /** Called with the dragged item id and the destination folder id after a drop. */
  onMove?: (id: string, targetFolderId: string | null) => void;
  /** Controlled contents layout. */
  view?: FileExplorerView;
  /** Initial contents layout when uncontrolled. */
  defaultView?: FileExplorerView;
  /** Called with the next layout. */
  onViewChange?: (view: FileExplorerView) => void;
  /** Controlled column used to sort the contents. */
  sortBy?: FileExplorerSortKey;
  /** Initial sort column when uncontrolled. */
  defaultSortBy?: FileExplorerSortKey;
  /** Called with the next sort column. */
  onSortChange?: (key: FileExplorerSortKey) => void;
  /** Controlled sort direction. */
  sortDirection?: FileExplorerSortDirection;
  /** Initial sort direction when uncontrolled. */
  defaultSortDirection?: FileExplorerSortDirection;
  /** Called with the next sort direction. */
  onSortDirectionChange?: (direction: FileExplorerSortDirection) => void;
  /** Accessible name of the browser; defaults to the registry text. */
  label?: string;
  /** Renders the preview pane for the selected file. */
  renderPreview?: (item: FileExplorerItem) => ReactNode;
  /** Overrides for the visible texts. */
  texts?: FileExplorerTexts;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
/** Id of the "All files" node that sits above the folders in the tree. */
const ROOT_ID = '__fkc-file-explorer-root__';

const DEFAULT_TEXTS = messagesFor('fileExplorer');

/** Normalises the single-id and list forms of the selection props to a list of ids. */
const toIdList = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

export const FileExplorer = forwardRef<HTMLDivElement, FileExplorerProps>(function FileExplorer(
  inputProps,
  ref
) {
  const props = useDefaults('FileExplorer', inputProps);
  const part = useParts<FileExplorerPart>('file-explorer', props);
  const {
    items,
    currentId,
    defaultCurrentId,
    onNavigate,
    selected,
    defaultSelected,
    onSelect,
    onSelectionChange,
    onOpen,
    onRename,
    onDelete,
    onNewFolder,
    shortcuts,
    onMove,
    view: viewProp,
    defaultView = 'list',
    onViewChange,
    sortBy: sortByProp,
    defaultSortBy = 'name',
    onSortChange,
    sortDirection: sortDirectionProp,
    defaultSortDirection = 'asc',
    onSortDirectionChange,
    label,
    renderPreview,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const textOf = (key: keyof typeof DEFAULT_TEXTS): string =>
    texts?.[key] ?? ctxTexts?.[`fileExplorer.${key}`] ?? DEFAULT_TEXTS[key];
  const text = (key: keyof typeof DEFAULT_TEXTS) => textOf(key);

  const controlledCurrent = currentId !== undefined;
  const [innerCurrent, setInnerCurrent] = useState<string | null>(defaultCurrentId ?? null);
  const current: string | null = controlledCurrent ? (currentId ?? null) : innerCurrent;

  const selectedProp = selected;
  const defaultSelectedProp = defaultSelected;
  const controlledSelection = selectedProp !== undefined;
  const [innerSelectedIds, setInnerSelectedIds] = useState<string[]>(() =>
    toIdList(defaultSelectedProp)
  );
  const selection = controlledSelection ? toIdList(selectedProp) : innerSelectedIds;
  const selectedSet = useMemo(() => new Set(selection), [selection]);

  const [view, setInnerView] = useState<FileExplorerView>(viewProp ?? defaultView);
  const activeView = viewProp ?? view;
  const [sortBy, setInnerSortBy] = useState<FileExplorerSortKey>(sortByProp ?? defaultSortBy);
  const activeSortBy = sortByProp ?? sortBy;
  const [sortDirection, setInnerSortDirection] = useState<FileExplorerSortDirection>(
    sortDirectionProp ?? defaultSortDirection
  );
  const activeSortDirection = sortDirectionProp ?? sortDirection;

  const [focusedId, setFocusedId] = useState<string | undefined>(undefined);
  const [anchorId, setAnchorId] = useState<string | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [moveTarget, setMoveTarget] = useState<string | null>(null);
  const [moveTo, setMoveTo] = useState<string | null>(null);
  const contentsRef = useRef<HTMLDivElement | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [menuTarget, setMenuTarget] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);

  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const draggedRef = useRef<string | null>(null);
  const renameRef = useRef<HTMLDivElement | null>(null);

  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const nodes = useMemo(() => folderNodes(items, null), [items]);
  // The tree starts at the root, so it reads as a folder hierarchy and not as a second copy of the contents.
  const rootLabel = textOf('root');
  const treeNodes = useMemo(
    () => [{ id: ROOT_ID, label: rootLabel, children: nodes.length > 0 ? nodes : undefined }],
    [rootLabel, nodes]
  );
  const defaultExpanded = useMemo(() => [ROOT_ID, ...expandedFolders(items)], [items]);
  const contents = useMemo(
    () => sortContents(items.filter((item) => item.parentId === current), activeSortBy, activeSortDirection),
    [items, current, activeSortBy, activeSortDirection]
  );

  // Nothing is selected until the user acts; the first row is only the focus target.
  const activeId =
    focusedId && contents.some((item) => item.id === focusedId)
      ? focusedId
      : (selection.find((id) => contents.some((item) => item.id === id)) ?? contents[0]?.id);
  const selectedItem = contents.find((item) => selectedSet.has(item.id));
  const deleteItem = pendingDelete ? byId.get(pendingDelete) : undefined;

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const navigate = (id: string | null) => {
    if (!controlledCurrent) setInnerCurrent(id);
    onNavigate?.(id);
  };

  // A later `items` update may remove the open folder: fall back to the root instead of an orphan path.
  useEffect(() => {
    if (current !== null && !byId.has(current)) navigate(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- byId comes from items; navigate may be new on every render
  }, [items, current]);

  const commitSelection = (ids: string[], primaryId: string) => {
    if (!controlledSelection) setInnerSelectedIds(ids);
    onSelectionChange?.(ids);
    onSelect?.(primaryId);
  };

  const selectItem = (id: string, modifiers?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) => {
    let next: string[];
    const index = contents.findIndex((item) => item.id === id);
    if (modifiers?.shiftKey && anchorId) {
      const from = contents.findIndex((item) => item.id === anchorId);
      if (from >= 0 && index >= 0) {
        const range = contents.slice(Math.min(from, index), Math.max(from, index) + 1).map((item) => item.id);
        next = [...new Set([...selection, ...range])];
      } else {
        next = [id];
      }
    } else if (modifiers?.ctrlKey || modifiers?.metaKey) {
      next = selectedSet.has(id) ? selection.filter((value) => value !== id) : [...selection, id];
    } else {
      next = [id];
    }
    setAnchorId(id);
    setFocusedId(id);
    // Report the selection in display order so Shift ranges read naturally to consumers.
    const ids = new Set(next);
    const ordered = [
      ...contents.filter((item) => ids.has(item.id)).map((item) => item.id),
      ...next.filter((value) => !contents.some((item) => item.id === value))
    ];
    commitSelection(ordered, id);
  };

  const openItem = (item: FileExplorerItem) => {
    selectItem(item.id);
    if (item.kind === 'folder') navigate(item.id);
    else onOpen?.(item.id);
  };

  const openFolderFromTree = (id: string) => {
    const item = byId.get(id);
    if (item?.kind !== 'folder') return;
    navigate(id);
  };

  const beginRename = (id: string) => setRenamingId(id);
  const renameItem = (id: string | null) => {
    if (id && byId.has(id) && onRename) beginRename(id);
  };
  const askDelete = (id: string | null) => {
    if (id && byId.has(id) && onDelete) setPendingDelete(id);
  };
  const itemIdOf = (target: EventTarget | null | undefined) => {
    const node = target instanceof HTMLElement ? target.closest<HTMLElement>('[data-fkc-item], [data-fkc-node]') : null;
    return node?.dataset.fkcItem ?? node?.dataset.fkcNode ?? activeId ?? null;
  };
  const engine = useShortcutEngine();
  // Focus scope: the keys act only while focus is inside this explorer, so Delete and F2 keep
  // their normal meaning everywhere else on the page and two explorers never collide.
  const { scopeProps: shortcutScope } = useComponentShortcuts(
    'FileExplorer',
    {
      rename: { keys: 'F2', handler: (event) => renameItem(itemIdOf(event?.target)) },
      delete: { keys: 'Delete', handler: (event) => askDelete(itemIdOf(event?.target)) },
      newFolder: { keys: 'Mod+Alt+F', handler: () => onNewFolder?.(current) }
    },
    shortcuts
  );

  // InplaceEdit exposes F2 on its display button. Use the forwarded ref to reach that
  // public control instead of guessing an internal class name.
  useEffect(() => {
    if (renamingId === null) return;
    const display = renameRef.current?.querySelector<HTMLButtonElement>('button');
    if (!display) return;
    display.focus();
    display.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
  }, [renamingId]);

  const moveSelection = (offset: 1 | -1, fromId = activeId) => {
    if (contents.length === 0) return;
    const index = contents.findIndex((item) => item.id === fromId);
    const next = contents[Math.min(Math.max(index + offset, 0), contents.length - 1)];
    if (!next) return;
    selectItem(next.id);
    rowRefs.current.get(next.id)?.focus();
  };

  const jumpSelection = (position: 'first' | 'last') => {
    const next = position === 'first' ? contents[0] : contents[contents.length - 1];
    if (!next) return;
    selectItem(next.id);
    rowRefs.current.get(next.id)?.focus();
  };

  const goToParent = () => {
    if (current === null) return;
    navigate(byId.get(current)?.parentId ?? null);
  };

  const changeSort = (key: FileExplorerSortKey) => {
    if (activeSortBy === key) {
      const direction = activeSortDirection === 'asc' ? 'desc' : 'asc';
      if (sortDirectionProp === undefined) setInnerSortDirection(direction);
      onSortDirectionChange?.(direction);
    } else {
      if (sortByProp === undefined) setInnerSortBy(key);
      onSortChange?.(key);
    }
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest('input, textarea, [contenteditable="true"]')) return;

    // The event target wins over the derived focus target: a row may have just been focused
    // in the same tick as the key press, before the focus state has been committed.
    const sourceId = target?.closest<HTMLElement>('[data-fkc-item]')?.dataset.fkcItem ?? activeId;
    const sourceItem = contents.find((item) => item.id === sourceId);

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveSelection(event.key === 'ArrowDown' ? 1 : -1, sourceId);
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      jumpSelection(event.key === 'Home' ? 'first' : 'last');
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      goToParent();
      return;
    }
    if (!engine && event.key === 'F2' && sourceId && onRename) {
      event.preventDefault();
      beginRename(sourceId);
      return;
    }
    if (!engine && event.key === 'Delete' && sourceId && onDelete) {
      event.preventDefault();
      setPendingDelete(sourceId);
      return;
    }
    if (event.key === 'Enter' && sourceItem) {
      event.preventDefault();
      openItem(sourceItem);
      return;
    }
    if ((event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) && sourceId) {
      setMenuTarget(sourceId);
    }
  };

  const handleTreeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const node = (event.target as HTMLElement).closest<HTMLElement>('[data-fkc-node]');
    const id = node?.dataset.fkcNode;
    if (!id || id === ROOT_ID) return;
    if (event.key === 'Enter' && byId.get(id)?.kind === 'folder') {
      event.preventDefault();
      openFolderFromTree(id);
      return;
    }
    if (!engine && event.key === 'Delete' && onDelete) {
      event.preventDefault();
      setPendingDelete(id);
    }
  };

  const treeFolderIdFrom = (target: EventTarget | null): string | null => {
    const node = target instanceof HTMLElement ? target.closest<HTMLElement>('[data-fkc-node]') : null;
    const id = node?.dataset.fkcNode ?? null;
    return id && byId.get(id)?.kind === 'folder' ? id : null;
  };

  const treeDropTargetFrom = (target: EventTarget | null): string | null | undefined => {
    const node = target instanceof HTMLElement ? target.closest<HTMLElement>('[data-fkc-node]') : null;
    if (node?.dataset.fkcNode === ROOT_ID) return null;
    return treeFolderIdFrom(target) ?? undefined;
  };

  /** `true` when `candidateId` is nested under `ancestorId` (or is the same node). */
  const isInside = (candidateId: string, ancestorId: string): boolean => {
    let node = byId.get(candidateId);
    while (node) {
      if (node.id === ancestorId) return true;
      if (!node.parentId) return false;
      node = byId.get(node.parentId);
    }
    return false;
  };

  const dropInto = (targetFolderId: string | null, event?: DragEvent<HTMLElement>) => {
    const id =
      draggedRef.current ?? draggedId ?? event?.dataTransfer?.getData('text/plain') ?? null;
    const source = id ? byId.get(id) : undefined;
    const valid =
      source !== undefined &&
      targetFolderId !== source.id &&
      targetFolderId !== (source.parentId ?? null) &&
      (targetFolderId === null ||
        (byId.get(targetFolderId)?.kind === 'folder' &&
          (source.kind !== 'folder' || !isInside(targetFolderId, source.id))));
    if (valid) onMove?.(source.id, targetFolderId);
    draggedRef.current = null;
    setDraggedId(null);
    setDropId(null);
  };

  const handleTreeDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!onMove) return;
    const folderId = treeDropTargetFrom(event.target);
    if (folderId === undefined) return;
    event.preventDefault();
    dropInto(folderId, event);
  };

  const handleRowDrop = (event: DragEvent<HTMLDivElement>, item: FileExplorerItem) => {
    if (!onMove || item.kind !== 'folder') return;
    event.preventDefault();
    event.stopPropagation();
    dropInto(item.id, event);
  };

  const menuItems: MenuItem[] = [
    {
      id: 'rename',
      label: text('rename'),
      disabled: !onRename || menuTarget === null,
      onSelect: () => {
        if (menuTarget !== null) beginRename(menuTarget);
      }
    },
    {
      id: 'delete',
      label: text('delete'),
      variant: 'danger',
      disabled: !onDelete || menuTarget === null,
      onSelect: () => {
        if (menuTarget !== null) setPendingDelete(menuTarget);
      }
    },
    {
      id: 'move',
      label: text('moveTo'),
      disabled: !onMove || menuTarget === null,
      onSelect: () => {
        if (menuTarget !== null) {
          setMoveTo(null);
          setMoveTarget(menuTarget);
        }
      }
    },
    { type: 'separator', id: 'separator' },
    {
      id: 'new-folder',
      label: text('newFolder'),
      disabled: !onNewFolder,
      onSelect: () => onNewFolder?.(current)
    }
  ];

  const path = pathTo(nodes, byId, current);
  const breadcrumbItems: BreadcrumbItem[] = [
    { label: text('root'), onClick: () => navigate(null) },
    ...path.map((item) => ({ label: item.name, onClick: () => navigate(item.id) }))
  ];

  const root = part('root', { style: colorStyle('file-explorer', props.color, props.background) });

  return (
    <div
      {...rest}
      {...shortcutScope}
      ref={setRootRef}
      role="group"
      aria-label={label ?? text('label')}
      className={root.className}
      style={root.style}
      data-fkc-view={activeView}
    >
      <div
        className={part('tree').className}
        style={part('tree').style}
        onKeyDown={handleTreeKeyDown}
        onDoubleClick={(event: MouseEvent<HTMLDivElement>) => {
          const id = treeFolderIdFrom(event.target);
          if (id) openFolderFromTree(id);
        }}
        onDragOver={(event: DragEvent<HTMLDivElement>) => {
          if (onMove && treeDropTargetFrom(event.target) !== undefined) event.preventDefault();
        }}
        onDrop={handleTreeDrop}
      >
        <Tree
          items={treeNodes}
          label={text('folders')}
          selected={current ?? ROOT_ID}
          defaultExpanded={defaultExpanded}
          onSelect={(id) => (id === ROOT_ID ? navigate(null) : openFolderFromTree(id))}
        />
      </div>

      <div className={part('main').className} style={part('main').style}>
        <Breadcrumb className="fkc-file-explorer__path" label={text('path')} items={breadcrumbItems} />

        <div className="fkc-file-explorer__toolbar">
          <div className="fkc-file-explorer__view-toggle">
            <button
              type="button"
              className="fkc-file-explorer__view-button"
              aria-label={text('listView')}
              aria-pressed={activeView === 'list'}
              onClick={() => {
                if (viewProp === undefined) setInnerView('list');
                onViewChange?.('list');
              }}
            >
              <Icon name="list" size="sm" />
            </button>
            <button
              type="button"
              className="fkc-file-explorer__view-button"
              aria-label={text('gridView')}
              aria-pressed={activeView === 'grid'}
              onClick={() => {
                if (viewProp === undefined) setInnerView('grid');
                onViewChange?.('grid');
              }}
            >
              <Icon name="grid" size="sm" />
            </button>
          </div>
          <label className="fkc-file-explorer__sort">
            <span className="fkc-file-explorer__sort-label">{text('sortBy')}</span>
            <select
              className="fkc-file-explorer__sort-select"
              aria-label={text('sortBy')}
              value={activeSortBy}
              onChange={(event) => changeSort(event.target.value as FileExplorerSortKey)}
            >
              <option value="name">{text('sortName')}</option>
              <option value="modified">{text('sortModified')}</option>
              <option value="size">{text('sortSize')}</option>
            </select>
          </label>
        </div>

        <div className="fkc-file-explorer__body">
          <div className={part('contents').className} style={part('contents').style}>
            <div className="fkc-file-explorer__header">
              <button type="button" onClick={() => changeSort('name')}>
                {text('columnName')}
              </button>
              <button type="button" onClick={() => changeSort('size')}>
                {text('columnSize')}
              </button>
              <button type="button" onClick={() => changeSort('modified')}>
                {text('columnModified')}
              </button>
            </div>

            <Menu trigger="contextmenu" className="fkc-file-explorer__context" label={text('contextMenu')} items={menuItems}>
              <div
                className="fkc-file-explorer__list"
                onContextMenu={(event) => {
                  const target = event.target as HTMLElement;
                  if (!target.closest('.fkc-file-explorer__row')) setMenuTarget(null);
                }}
              >
                <div
                  className="fkc-file-explorer__listbox"
                  role="listbox"
                  ref={contentsRef}
                  tabIndex={0}
                  aria-label={text('contents')}
                  aria-multiselectable={true}
                  data-fkc-view={activeView}
                  onKeyDown={handleListKeyDown}
                  onDragOver={(event) => {
                    if (onMove && draggedRef.current) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    if (onMove) {
                      event.preventDefault();
                      dropInto(current, event);
                    }
                  }}
                >
                  {contents.map((item) => {
                    const isSelected = selectedSet.has(item.id);
                    const fileType = fileTypeIcon(item);
                    return (
                      <div
                        key={item.id}
                        ref={(node) => {
                          if (node) rowRefs.current.set(item.id, node);
                          else rowRefs.current.delete(item.id);
                        }}
                        role="option"
                        tabIndex={-1}
                        aria-selected={isSelected}
                        className={part('row').className}
                        style={part('row').style}
                        data-fkc-selected={isSelected ? '' : undefined}
                        data-fkc-item={item.id}
                        data-fkc-active={item.id === activeId ? '' : undefined}
                        data-fkc-kind={item.kind}
                        data-fkc-file-type={fileType}
                        data-fkc-drop={dropId === item.id ? '' : undefined}
                        draggable={item.kind === 'file' && Boolean(onMove)}
                        onClick={(event) => {
                          selectItem(item.id, event);
                          setMenuTarget(item.id);
                        }}
                        onDoubleClick={() => openItem(item)}
                        onFocus={() => setFocusedId(item.id)}
                        onContextMenu={() => setMenuTarget(item.id)}
                        onDragStart={(event) => {
                          draggedRef.current = item.id;
                          setDraggedId(item.id);
                          event.dataTransfer?.setData('text/plain', item.id);
                        }}
                        onDragEnd={() => {
                          draggedRef.current = null;
                          setDraggedId(null);
                          setDropId(null);
                        }}
                        onDragOver={(event) => {
                          if (onMove && item.kind === 'folder' && draggedRef.current) {
                            event.preventDefault();
                            setDropId(item.id);
                          }
                        }}
                        onDragLeave={() => setDropId((value) => (value === item.id ? null : value))}
                        onDrop={(event) => handleRowDrop(event, item)}
                      >
                        <span className="fkc-file-explorer__name">
                          <span className="fkc-file-explorer__kind" aria-hidden="true">
                            <Icon name={fileType} size="sm" />
                          </span>
                          {renamingId === item.id ? (
                            <InplaceEdit
                              ref={renameRef}
                              defaultValue={item.name}
                              label={item.name}
                              onChange={(name) => {
                                onRename?.(item.id, name);
                                setRenamingId(null);
                              }}
                              onCancel={() => setRenamingId(null)}
                            />
                          ) : (
                            <span className="fkc-file-explorer__label">{item.name}</span>
                          )}
                        </span>
                        <span className="fkc-file-explorer__size">
                          {formatSize(item, {
                            size: text('size'),
                            unitB: text('unitB'),
                            unitKB: text('unitKB'),
                            unitMB: text('unitMB')
                          })}
                        </span>
                        <span className="fkc-file-explorer__modified">{item.modified ?? ''}</span>
                      </div>
                    );
                  })}
                </div>
                {contents.length === 0 ? (
                  <div className={part('empty').className} style={part('empty').style}>
                    {text('empty')}
                  </div>
                ) : null}
              </div>
            </Menu>
          </div>

          {renderPreview && selectedItem?.kind === 'file' ? (
            <section className="fkc-file-explorer__preview" aria-label={text('preview')}>
              {renderPreview(selectedItem)}
            </section>
          ) : null}
        </div>
      </div>

      <Dialog
        role="alertdialog"
        size="sm"
        open={pendingDelete !== null}
        title={text('deleteTitle').replace('{name}', deleteItem?.name ?? '')}
        message={text('deleteMessage')}
        confirmLabel={text('deleteConfirm')}
        cancelLabel={text('deleteCancel')}
        tone="danger"
        onConfirm={() => {
          if (pendingDelete) {
            // Deleting the open folder would leave the breadcrumb pointing at nothing.
            if (current === pendingDelete) navigate(byId.get(pendingDelete)?.parentId ?? null);
            onDelete?.(pendingDelete);
            requestAnimationFrame(() => contentsRef.current?.focus());
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      />

      <Dialog
        open={moveTarget !== null}
        title={text('moveTitle').replace(
          '{name}',
          moveTarget ? (byId.get(moveTarget)?.name ?? '') : ''
        )}
        size="sm"
        footer={
          <div className="fkc-file-explorer__move-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMoveTarget(null);
                setMoveTo(null);
              }}
            >
              {text('deleteCancel')}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (moveTarget) {
                  const target = !moveTo || moveTo === ROOT_ID ? null : moveTo;
                  onMove?.(moveTarget, target);
                }
                setMoveTarget(null);
                setMoveTo(null);
              }}
            >
              {text('move')}
            </Button>
          </div>
        }
        onOpenChange={(open) => {
          if (!open) {
            setMoveTarget(null);
            setMoveTo(null);
          }
        }}
      >
        <Select
          label={text('moveTo')}
          options={[
            { value: ROOT_ID, label: text('root') },
            ...items
              .filter(
                (candidate) =>
                  candidate.kind === 'folder' &&
                  candidate.id !== moveTarget &&
                  (moveTarget === null || !isInside(candidate.id, moveTarget))
              )
              .map((candidate) => ({ value: candidate.id, label: candidate.name }))
          ]}
          value={moveTo ?? ROOT_ID}
          onChange={(value) => setMoveTo(value ?? null)}
        />
      </Dialog>
    </div>
  );
});

FileExplorer.displayName = 'FileExplorer';
