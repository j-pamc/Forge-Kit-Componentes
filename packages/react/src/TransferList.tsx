'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { FieldMessages, RequiredMark, useFieldMeta } from './field-meta';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';
import { Input } from './Input';
import { Tooltip } from './Tooltip';
import { colorStyle } from './color-props';

export type TransferListSize = 'sm' | 'md';

export interface TransferListItem {
  /** Stable id moved between the two lists. */
  id: string;
  /** Visible option text. */
  label: string;
  /** Optional secondary line under the label. */
  description?: string;
  /** Optional decorative content before the label (an <Icon>, for example). */
  icon?: ReactNode;
  /** Blocks selection and movement of this item. */
  disabled?: boolean;
}

export type TransferListPart =
  | 'column'
  | 'title'
  | 'search'
  | 'list'
  | 'option'
  | 'controls'
  | 'button'
  | 'live';
type TransferListPartsProps = PartsProps<TransferListPart>;

export interface TransferListProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    TransferListPartsProps {
  /** Items offered by the two lists. */
  items: TransferListItem[];
  /** Controlled ids in the chosen list. */
  value?: string[];
  /** Initial ids in the chosen list when the component is uncontrolled. */
  defaultValue?: string[];
  /** Receives the chosen ids, ordered as in items, not the event. */
  onChange?: (ids: string[]) => void;
  /** Visible heading of the available list. */
  availableLabel?: string;
  /** Visible heading of the chosen list. */
  chosenLabel?: string;
  /** Accessible name of the group. */
  label?: string;
  /** Shows a search field above each pane. Defaults to true when a pane has more than 8 items. */
  searchable?: boolean;
  /** Maximum height of a pane before it scrolls; a CSS length or a number of pixels. */
  maxHeight?: string | number;
  /** Control height token. */
  size?: TransferListSize;
  /** Help text rendered after the control and linked by `aria-describedby`. */
  hint?: string;
  /** Marks the group invalid; a string is also used as the visible message. */
  error?: boolean | string;
  /** Marks the group as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Disables every interactive element and marks the root with `data-fkc-disabled`. */
  disabled?: boolean;
  /** Form field name; one hidden input is rendered per chosen id. */
  name?: string;
  /** Overrides for the visible and announced texts. */
  texts?: {
    label?: string;
    available?: string;
    chosen?: string;
    search?: string;
    count?: string;
    selectAll?: string;
    empty?: string;
    moveRight?: string;
    moveLeft?: string;
    moveAllRight?: string;
    moveAllLeft?: string;
    movedRight?: string;
    movedLeft?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('transferList') as Record<string, string>;

type ListName = 'available' | 'chosen';
type DragState = { from: ListName; ids: string[]; moved: boolean; x: number; y: number };

const isSpace = (key: string) => key === ' ' || key === 'Spacebar';

export const TransferList = forwardRef<HTMLDivElement, TransferListProps>(function TransferList(
  inputProps,
  ref
) {
  const props = useDefaults('TransferList', inputProps);
  const part = useParts<TransferListPart>('transfer-list', props);
  const {
    items,
    value,
    defaultValue,
    onChange,
    availableLabel,
    chosenLabel,
    label,
    searchable,
    maxHeight = '20rem',
    size = 'md',
    hint,
    error,
    required,
    disabled,
    name,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    onPointerMove,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const baseId = useId();
  const availableHeadingId = `${baseId}-available-heading`;
  const chosenHeadingId = `${baseId}-chosen-heading`;
  const meta = useFieldMeta({ hint, error });

  const controlled = value !== undefined;
  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const chosen = value ?? inner;
  const chosenSet = useMemo(() => new Set(chosen), [chosen]);

  const available = useMemo(
    () => items.filter((item) => !chosenSet.has(item.id)),
    [items, chosenSet]
  );
  const chosenItems = useMemo(
    () => items.filter((item) => chosenSet.has(item.id)),
    [items, chosenSet]
  );

  const [selection, setSelection] = useState<ReadonlySet<string>>(() => new Set());
  const [active, setActive] = useState<{ available?: string; chosen?: string }>({});
  const [queries, setQueries] = useState({ available: '', chosen: '' });
  const [announcement, setAnnouncement] = useState('');
  const anchorRef = useRef<{ available: string | null; chosen: string | null }>({
    available: null,
    chosen: null
  });
  const dragRef = useRef<DragState | null>(null);
  /** Panels are programmatically focusable so focus survives a move that unmounts the option. */
  const listRefs = useRef<Record<ListName, HTMLUListElement | null>>({
    available: null,
    chosen: null
  });
  const focusList = (listName: ListName) => {
    requestAnimationFrame(() => listRefs.current[listName]?.focus());
  };
  const [dragging, setDragging] = useState(false);
  const [dropTarget, setDropTarget] = useState<ListName | null>(null);

  const textOf = (key: string): string =>
    (texts as Record<string, string | undefined> | undefined)?.[key] ??
    (ctxTexts as Record<string, string | undefined> | undefined)?.[`transferList.${key}`] ??
    DEFAULT_TEXTS[key] ??
    '';

  const groupLabel = label ?? textOf('label');
  const availableText = availableLabel ?? textOf('available');
  const chosenText = chosenLabel ?? textOf('chosen');
  const showSearch = searchable ?? (available.length > 8 || chosenItems.length > 8);

  const visibleFor = (list: TransferListItem[], query: string) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((item) => item.label.toLowerCase().includes(needle));
  };

  const visibleAvailable = useMemo(
    () => visibleFor(available, queries.available),
    [available, queries.available]
  );
  const visibleChosen = useMemo(
    () => visibleFor(chosenItems, queries.chosen),
    [chosenItems, queries.chosen]
  );

  const movableIn = (list: TransferListItem[]) =>
    list.filter((item) => !disabled && !item.disabled);
  const selectedIn = (list: TransferListItem[]) =>
    list.filter((item) => !disabled && !item.disabled && selection.has(item.id));
  const selectedAvailable = selectedIn(visibleAvailable);
  const selectedChosen = selectedIn(visibleChosen);
  // Moving/“select all” only acts on what the user can see: a filtered-out item must not move.
  const movableAvailable = movableIn(visibleAvailable);
  const movableChosen = movableIn(visibleChosen);

  const countOf = (selected: number, total: number) =>
    textOf('count')
      .replace('{selected}', String(selected))
      .replace('{total}', String(total));

  const announce = (key: 'movedRight' | 'movedLeft', count: number) => {
    setAnnouncement(textOf(key).replace('{count}', String(count)));
  };

  const commit = (nextChosen: string[]) => {
    const nextSet = new Set(nextChosen);
    const ordered = items.filter((item) => nextSet.has(item.id)).map((item) => item.id);
    if (!controlled) setInner(ordered);
    onChange?.(ordered);
    setSelection(new Set());
  };

  const moveRight = (ids: string[]) => {
    if (ids.length === 0) return;
    commit([...chosen, ...ids]);
    announce('movedRight', ids.length);
    focusList('available');
  };

  const moveLeft = (ids: string[]) => {
    if (ids.length === 0) return;
    const removing = new Set(ids);
    commit(chosen.filter((id) => !removing.has(id)));
    announce('movedLeft', ids.length);
    focusList('chosen');
  };

  const toggleSelection = (id: string) => {
    setSelection((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = (listName: ListName, visible: TransferListItem[], checked: boolean) => {
    const ids = movableIn(visible).map((item) => item.id);
    setSelection((previous) => {
      const next = new Set(previous);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  };

  const handleOptionClick = (
    event: MouseEvent<HTMLLIElement>,
    listName: ListName,
    item: TransferListItem,
    visible: TransferListItem[]
  ) => {
    if (disabled || item.disabled) return;
    setActive((previous) => ({ ...previous, [listName]: item.id }));
    const anchor = anchorRef.current[listName];

    if (event.shiftKey && anchor) {
      const from = visible.findIndex((candidate) => candidate.id === anchor);
      const to = visible.findIndex((candidate) => candidate.id === item.id);
      if (from >= 0 && to >= 0) {
        const [start, end] = from <= to ? [from, to] : [to, from];
        const range = visible
          .slice(start, end + 1)
          .filter((candidate) => !candidate.disabled)
          .map((candidate) => candidate.id);
        setSelection(new Set(range));
        return;
      }
    }

    if (event.ctrlKey || event.metaKey) {
      toggleSelection(item.id);
      anchorRef.current[listName] = item.id;
      return;
    }

    setSelection(new Set([item.id]));
    anchorRef.current[listName] = item.id;
  };

  const focusRelative = (current: HTMLElement, direction: 1 | -1) => {
    const listbox = current.closest('[role="listbox"]');
    if (!listbox) return;
    const options = Array.from(
      listbox.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])')
    );
    const index = options.indexOf(current);
    if (index < 0 || options.length === 0) return;
    options[(index + direction + options.length) % options.length]?.focus();
  };

  const handleOptionKeyDown = (
    event: KeyboardEvent<HTMLLIElement>,
    listName: ListName,
    item: TransferListItem
  ) => {
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      focusRelative(event.currentTarget, key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (isSpace(key)) {
      event.preventDefault();
      if (disabled || item.disabled) return;
      toggleSelection(item.id);
      anchorRef.current[listName] = item.id;
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      if (disabled || item.disabled) return;
      if (listName === 'available') moveRight([item.id]);
      else moveLeft([item.id]);
    }
  };

  const tabbableId = (listName: ListName, visible: TransferListItem[]) => {
    if (disabled) return undefined;
    const candidate = active[listName];
    if (candidate && visible.some((item) => item.id === candidate && !item.disabled)) {
      return candidate;
    }
    return visible.find((item) => !item.disabled)?.id;
  };

  // Pointer drag moves the current selection between panes. Keyboard users keep the buttons.
  const clearDrag = () => {
    dragRef.current = null;
    setDragging(false);
    setDropTarget(null);
  };

  useEffect(() => {
    if (!dragging) return;
    const cancel = () => clearDrag();
    window.addEventListener('pointerup', cancel);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointerup', cancel);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLLIElement>,
    listName: ListName,
    item: TransferListItem
  ) => {
    if (disabled || item.disabled || event.button !== 0) return;
    const source = listName === 'available' ? available : chosenItems;
    const ids = selectedIn(source).map((candidate) => candidate.id);
    const dragged = ids.includes(item.id) ? ids : [item.id];
    dragRef.current = {
      from: listName,
      ids: dragged,
      moved: false,
      x: event.clientX ?? 0,
      y: event.clientY ?? 0
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.moved) return;
    const distance =
      Math.abs((event.clientX ?? 0) - drag.x) + Math.abs((event.clientY ?? 0) - drag.y);
    if (distance < 6) return;
    drag.moved = true;
    setDragging(true);
  };

  const handlePanePointerEnter = (listName: ListName) => {
    const drag = dragRef.current;
    if (drag?.moved && drag.from !== listName) setDropTarget(listName);
  };

  const handlePanePointerUp = (listName: ListName) => {
    const drag = dragRef.current;
    clearDrag();
    if (!drag || drag.from === listName) return;
    if (listName === 'chosen') moveRight(drag.ids);
    else moveLeft(drag.ids);
  };

  const renderColumn = (
    listName: ListName,
    heading: string,
    headingId: string,
    listId: string,
    visible: TransferListItem[],
    source: TransferListItem[]
  ) => {
    const tabbable = tabbableId(listName, visible);
    const query = queries[listName];
    const selectableIds = movableIn(visible).map((item) => item.id);
    const anySelected = selectableIds.some((id) => selection.has(id));
    const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selection.has(id));
    const listboxProps = {
      id: listId,
      role: 'listbox',
      tabIndex: -1,
      ref: (node: HTMLUListElement | null) => {
        listRefs.current[listName] = node;
      },
      'aria-multiselectable': true,
      'aria-required': required && listName === 'chosen' ? true : undefined,
      'aria-labelledby': headingId
    } as const;

    return (
      <div
        className={part('column').className}
        data-fkc-list={listName}
        data-fkc-drop={dropTarget === listName ? '' : undefined}
        onPointerEnter={() => handlePanePointerEnter(listName)}
        onPointerLeave={() => setDropTarget((current) => (current === listName ? null : current))}
        onPointerUp={() => handlePanePointerUp(listName)}
      >
        <div className="fkc-transfer-list__header">
          <span className={part('title').className} id={headingId}>
            {heading}
          </span>
          <span className="fkc-transfer-list__count">
            {countOf(
              listName === 'chosen' ? source.length : selectedIn(source).length,
              items.length
            )}
          </span>
          <Checkbox
            className="fkc-transfer-list__select-all"
            size="sm"
            aria-label={`${textOf('selectAll')} ${heading}`}
            checked={allSelected}
            indeterminate={anySelected && !allSelected}
            disabled={disabled || selectableIds.length === 0}
            onChange={(checked) => selectAllVisible(listName, visible, checked)}
          />
        </div>
        {showSearch ? (
          <Input
            className={part('search').className}
            size="sm"
            type="search"
            fullWidth
            prefix={<Icon name="search" size="sm" />}
            value={query}
            placeholder={textOf('search')}
            aria-label={`${textOf('search')} ${heading}`}
            disabled={disabled}
            onChange={(value) => setQueries((previous) => ({ ...previous, [listName]: value }))}
          />
        ) : null}
        {visible.length === 0 ? (
          // A listbox may hold only options, so the message sits beside it and describes it.
          <div className={part('list').className} data-fkc-empty="">
            <ul
              className="fkc-transfer-list__listbox"
              {...listboxProps}
              aria-describedby={`${listId}-empty`}
            />
            <p className="fkc-transfer-list__empty" id={`${listId}-empty`}>
              {textOf('empty')}
            </p>
          </div>
        ) : (
          <ul className={part('list').className} {...listboxProps}>
            {visible.map((item) => {
              const blocked = disabled || item.disabled;
              const selected = !blocked && selection.has(item.id);
              return (
                <li
                  key={item.id}
                  className={part('option').className}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={blocked || undefined}
                  data-fkc-selected={selected ? '' : undefined}
                  data-fkc-disabled={blocked ? '' : undefined}
                  data-fkc-dragging={
                    dragging && dragRef.current?.ids.includes(item.id) ? '' : undefined
                  }
                  tabIndex={blocked || item.id !== tabbable ? -1 : 0}
                  onPointerDown={(event) => handlePointerDown(event, listName, item)}
                  onClick={(event) => handleOptionClick(event, listName, item, visible)}
                  onFocus={() => setActive((previous) => ({ ...previous, [listName]: item.id }))}
                  onKeyDown={(event) => handleOptionKeyDown(event, listName, item)}
                >
                  {/* The option carries the state (aria-selected); the box only mirrors it, so it stays
                      out of the accessibility tree and of the tab order (no control inside a control). */}
                  <span className="fkc-transfer-list__option-mark" aria-hidden="true" inert>
                    <Checkbox
                      className="fkc-transfer-list__option-check"
                      size="sm"
                      checked={selected}
                      disabled={blocked}
                      tabIndex={-1}
                      aria-label={item.label}
                      onChange={() => undefined}
                    />
                  </span>
                  {item.icon ? (
                    <span className="fkc-transfer-list__option-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                  ) : null}
                  <span className="fkc-transfer-list__option-text">
                    <span className="fkc-transfer-list__option-label">{item.label}</span>
                    {item.description ? ' ' : null}
                    {item.description ? (
                      <span className="fkc-transfer-list__option-description">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  const moveButton = (
    direction: 'right' | 'left',
    label: string,
    empty: boolean,
    onClick: () => void,
    all = false
  ) => {
    const icon = direction === 'right' ? 'chevron-right' : 'chevron-left';
    const disabledButton = disabled || empty;
    return (
      <Tooltip
        content={label}
        disabled={disabledButton}
        trigger={
          <Button
            className={part('button').className}
            data-fkc-direction={direction}
            variant="secondary"
            size="sm"
            iconOnly
            aria-label={label}
            disabled={disabledButton}
            onClick={onClick}
            icon={
              all ? (
                <span className="fkc-transfer-list__arrows" aria-hidden="true">
                  <Icon name={icon} size="sm" className="fkc-transfer-list__arrow" />
                  <Icon name={icon} size="sm" className="fkc-transfer-list__arrow" />
                </span>
              ) : (
                <Icon name={icon} size="sm" className="fkc-transfer-list__arrow" />
              )
            }
          />
        }
      />
    );
  };

  const rootStyle = {
    ...(colorStyle('transfer-list', props.color, props.background) ?? {}),
    '--fkc-transfer-list-max-h': typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight
  } as CSSProperties;

  return (
    <div
      {...rest}
      {...part('root', { className: 'fkc-transfer-list--grid', style: rootStyle })}
      ref={ref}
      role="group"
      aria-label={groupLabel}
      aria-describedby={meta.describedBy}
      aria-invalid={meta.invalid ? true : undefined}
      data-fkc-size={size}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        handlePointerMove(event);
      }}
    >
      {required ? <RequiredMark /> : null}
      <div className="fkc-transfer-list__grid">
        {renderColumn(
          'available',
          availableText,
          availableHeadingId,
          `${baseId}-available-list`,
          visibleAvailable,
          available
        )}
        <div className={part('controls').className}>
          {moveButton('right', textOf('moveRight'), selectedAvailable.length === 0, () =>
            moveRight(selectedAvailable.map((item) => item.id))
          )}
          {moveButton('left', textOf('moveLeft'), selectedChosen.length === 0, () =>
            moveLeft(selectedChosen.map((item) => item.id))
          )}
          {moveButton(
            'right',
            textOf('moveAllRight'),
            movableAvailable.length === 0,
            () => moveRight(movableAvailable.map((item) => item.id)),
            true
          )}
          {moveButton(
            'left',
            textOf('moveAllLeft'),
            movableChosen.length === 0,
            () => moveLeft(movableChosen.map((item) => item.id)),
            true
          )}
        </div>
        {renderColumn(
          'chosen',
          chosenText,
          chosenHeadingId,
          `${baseId}-chosen-list`,
          visibleChosen,
          chosenItems
        )}
      </div>
      <span
        className={part('live').className}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </span>
      <FieldMessages meta={meta} hint={hint} />
      {name
        ? chosenItems.map((item) => (
            <input key={item.id} type="hidden" name={name} value={item.id} />
          ))
        : null}
    </div>
  );
});

TransferList.displayName = 'TransferList';
