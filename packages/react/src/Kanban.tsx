'use client';

import {
  cloneElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode
} from 'react';
import {
  applyFilters,
  autoScrollDelta,
  createDragSession,
  type DragSession,
  type FilterField,
  type FilterState
} from '@forgekc/behaviors';
import { useForgeKC } from './context';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { Icon } from './Icon';
import { formatISODateIntl, isValidISODate, messagesFor } from '@forgekc/core';
import { SimpleMenu as DropdownMenu } from './DropdownMenu/simple';
import { isRtl } from './dir';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { useSelectedId } from './shared/selection';
import { fillTemplate as fill, initials } from './shared/format';
import { capturePointer, releasePointerRef } from './shared/pointer';
import { isOverdueISO, todayISO } from './shared/planning-date';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import type { FilterBarProps } from './FilterBar';

export type KanbanDensity = 'comfortable' | 'compact';
export type KanbanPriority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export interface KanbanColumn {
  /** Stable id used by the cards and by onMove. */
  id: string;
  /** Visible column title. */
  title: string;
  /** Work-in-progress limit; reaching it shows the limit text and refuses drops. */
  limit?: number;
  /** Colour of the heading dot (any CSS colour or var()). */
  color?: string;
}

export interface KanbanLane {
  /** Stable id used by the cards (laneId) and by onMove. */
  id: string;
  /** Visible lane title. */
  title: string;
}

export interface KanbanCard {
  /** Stable id used by onMove and onOpen. */
  id: string;
  /** Column the card belongs to. */
  columnId: string;
  /** Lane the card belongs to; a card without a known lane goes to the first lane. */
  laneId?: string;
  /** Visible card title. */
  title: string;
  /** Optional supporting text under the title. */
  description?: string;
  /** Optional labels, offered as a filterable field when present. */
  labels?: string[];
  /** Optional assignee, offered as a filterable field when present. */
  assignee?: string;
  /** ISO date; earlier dates are shown with the overdue colour. */
  dueDate?: string;
  /** Priority shown as an icon in the card meta row. */
  priority?: KanbanPriority;
  /** Link the card opens; `onOpen` is also called when it is given. */
  href?: string;
}

export interface KanbanMove {
  /** Card being moved. */
  cardId: string;
  /** Column the card leaves. */
  fromColumnId: string;
  /** Column the card enters. */
  toColumnId: string;
  /** Lane the card leaves, when the board has lanes. */
  fromLaneId?: string;
  /** Lane the card enters, when the board has lanes. */
  toLaneId?: string;
  /** Target index inside the destination cell, counted without the moved card. */
  index: number;
}

/** Minimal part mapping for the budgeted planning entry; other classes stay untouched. */
export type KanbanPart = 'board' | 'column' | 'card';
type KanbanPartsProps = PartsProps<KanbanPart>;

export interface KanbanProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onMove' | 'onSelect'>,
    KanbanPartsProps {
  /** Columns of the board, in display order. */
  columns: KanbanColumn[];
  /** Cards of the board. */
  items?: KanbanCard[];
  /** Selected id. Controlled when given. */
  selected?: string | null;
  /** Initially selected id when uncontrolled. */
  defaultSelected?: string | null;
  /** Called with the id when an item is selected, and with `null` when the selection is cleared. */
  onSelect?: (id: string | null) => void;
  /** Swimlanes: rows that each hold one cell per column. */
  lanes?: KanbanLane[];
  /** Called with the move, which may return a promise; the consumer applies it to cards. */
  onMove?: (move: KanbanMove) => void | Promise<void>;
  /** A `<FilterBar fields={…} />` element rendered above the board; cloned with `value`, `onChange` and `count`. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Turns off dragging, the Move to menu and the keyboard moves (default false). */
  readOnly?: boolean;
  /** Offers Undo after a move (default true). */
  undo?: boolean;
  /** Replaces the title and description inside the card content. */
  renderCard?: (card: KanbanCard) => ReactNode;
  /** Accessible name of the board region. */
  label?: string;
  /** Called with the card id when the card content is activated. */
  onOpen?: (cardId: string) => void;
  /** Called by the "+ Add card" button at the bottom of a column. */
  onCreate?: (columnId: string) => void;
  /** Per-instance shortcut keys by action (`moveCardLeft`, `moveCardRight`, `addCard`); `false` disables one. Alt+Arrow moves stay fixed. */
  shortcuts?: ComponentShortcutsProp;
  /** `compact` tightens the card and column spacing (default comfortable). */
  density?: KanbanDensity;
  /** Replaces cards with a shimmering skeleton while data loads. */
  loading?: boolean;
  /** BCP-47 tag for the due dates (defaults to provider regional.locale → en). */
  locale?: string;
  /** ISO date that counts as today for the overdue colour (defaults to the current date). */
  today?: string;
  /** Text color, feeding `--fkc-kanban-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-kanban-bg`. */
  background?: string;
  /** Per-part class names: root, board, column and card. */
  classNames?: Partial<Record<KanbanPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<KanbanPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
  /** Overrides for the visible and announced texts. */
  texts?: {
    moveTo?: string;
    limitReached?: string;
    moved?: string;
    cards?: string;
    undo?: string;
    undone?: string;
    failed?: string;
    instructions?: string;
    pickup?: string;
    over?: string;
    cancelled?: string;
    noMatches?: string;
    collapse?: string;
    expand?: string;
    addCard?: string;
    empty?: string;
    wipExceeded?: string;
    dropped?: string;
    priority?: string;
    overdue?: string;
    due?: string;
    loading?: string;
    grab?: string;
  };
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('kanban');

const PRIORITY_ICON: Record<KanbanPriority, string> = {
  none: 'minus',
  low: 'chevron-down',
  medium: 'minus',
  high: 'chevron-up',
  urgent: 'alert-triangle'
};

interface Cell {
  columnId: string;
  laneId?: string;
}

interface Placement {
  cardId: string;
  columnId: string;
  laneId?: string;
  index: number;
}

interface UndoState {
  move: KanbanMove;
  /** Where the move put the card, to tell whether `cards` still agrees with it. */
  columnId: string;
}

/** Stable empty array so a missing collection does not create a new identity every render. */
const EMPTY_CARDS: KanbanCard[] = [];

export const Kanban = forwardRef<HTMLDivElement, KanbanProps>(function Kanban(inputProps, ref) {
  const props = useDefaults('Kanban', inputProps);
  const part = useParts<KanbanPart>('kanban', props);
  const {
    columns,
    items,
    lanes,
    onMove,
    filterBar,
    filters,
    defaultFilters,
    onFiltersChange,
    readOnly = false,
    undo = true,
    renderCard,
    label,
    onOpen,
    selected: selectedProp,
    defaultSelected,
    onSelect,
    onCreate,
    shortcuts,
    density = 'comfortable',
    loading = false,
    locale,
    today: todayProp,
    color,
    background,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const cards = items ?? EMPTY_CARDS;
  const { config, texts: ctxTexts } = useForgeKC();
  const regional = config?.['regional'] as { locale?: string } | undefined;
  const baseId = useId();
  const instructionsId = `${baseId}-instructions`;
  const [selectedId, setSelectedId] = useSelectedId(selectedProp, defaultSelected, onSelect);
  const [announcement, setAnnouncement] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragHeight, setDragHeight] = useState(0);
  const [dropCell, setDropCell] = useState<Cell | null>(null);
  const [optimistic, setOptimistic] = useState<Placement | null>(null);
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const pendingFocusRef = useRef<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const boardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Kanban', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  const hitRef = useRef<Element | null>(null);
  const pointRef = useRef({ x: 0, y: 0 });
  const captureRef = useRef<{ element: HTMLElement; pointerId: number } | null>(null);
  const keyboardRef = useRef(false);
  const sessionRef = useRef<DragSession<string, Cell> | null>(null);
  const cellKeys = useRef(new Map<string, Cell>());

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    (texts as Record<string, string | undefined> | undefined)?.[key] ??
    ctxTexts?.[`kanban.${key}`] ??
    DEFAULT_TEXTS[key];

  const noMatchesText = texts?.noMatches ?? 'No matching cards';

  const providedFields = filterBar?.props.fields;

  const filterFields: FilterField[] = providedFields ?? [
    { id: 'title', label: 'Title', type: 'text', get: (card: KanbanCard) => card.title },
    { id: 'column', label: 'Column', type: 'select', options: columns.map((column) => ({ value: column.id, label: column.title })), get: (card: KanbanCard) => card.columnId }
  ];

  const filtersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<FilterState>(
    () => defaultFilters ?? { search: '', filters: [] }
  );
  const filterState = filters ?? innerFilters;
  const commitFilters = (next: FilterState) => {
    if (!filtersControlled) setInnerFilters(next);
    onFiltersChange?.(next);
  };

  const visibleCards = applyFilters(cards, filterFields, filterState);
  const filtering =
    (filterState.search?.trim().length ?? 0) > 0 || filterState.filters.length > 0;

  const hasLanes = !!lanes && lanes.length > 0;
  const laneOf = (card: KanbanCard): string | undefined =>
    hasLanes ? (lanes!.some((lane) => lane.id === card.laneId) ? card.laneId : lanes![0]!.id) : undefined;

  /** Where a card is drawn: the optimistic placement wins over the card data. */
  const resolved = (card: KanbanCard): Cell => {
    if (optimistic && optimistic.cardId === card.id) return { columnId: optimistic.columnId, laneId: optimistic.laneId };
    return { columnId: card.columnId, laneId: laneOf(card) };
  };

  const cellCards = (columnId: string, laneId?: string): KanbanCard[] => {
    const list = visibleCards.filter((card) => {
      if (optimistic && optimistic.cardId === card.id) return false;
      const place = resolved(card);
      return place.columnId === columnId && place.laneId === laneId;
    });
    if (optimistic && optimistic.columnId === columnId && optimistic.laneId === laneId) {
      const moved = visibleCards.find((card) => card.id === optimistic.cardId);
      if (moved) list.splice(Math.min(optimistic.index, list.length), 0, moved);
    }
    return list;
  };

  // WIP limits are a data rule, not a view rule: filters must not hide cards from the count.
  const columnCount = (columnId: string) =>
    cards.filter((card) => resolved(card).columnId === columnId).length;

  const placeOf = (cardId: string): (Cell & { index: number }) | null => {
    const card = visibleCards.find((candidate) => candidate.id === cardId);
    if (!card) return null;
    const place = resolved(card);
    const index = cellCards(place.columnId, place.laneId).findIndex((candidate) => candidate.id === cardId);
    return { ...place, index };
  };

  const isFull = (cardId: string, columnId: string) => {
    const column = columns.find((candidate) => candidate.id === columnId);
    const place = placeOf(cardId);
    return !!column && column.limit != null && place?.columnId !== columnId && columnCount(columnId) >= column.limit;
  };

  // A new cards array is the consumer's answer: it replaces the optimistic state, and the Undo stays only while the card is where the move put it.
  useEffect(() => {
    setOptimistic(null);
    setUndoState((current) => {
      if (!current) return null;
      const moved = cards.find((card) => card.id === current.move.cardId);
      if (!moved || moved.columnId !== current.columnId) return null;
      return current;
    });
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    cardRefs.current.get(pending)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards]);

  // The same sentence twice in a row must still be announced: alternate a trailing no-break space so the node text changes.
  const announceFlip = useRef(false);
  const announce = (text: string) => {
    announceFlip.current = !announceFlip.current;
    setAnnouncement(announceFlip.current ? text : `${text} `);
  };

  const refuse = () => announce(textOf('limitReached'));

  const send = (move: KanbanMove, kind: 'move' | 'undo') => {
    const column = columns.find((candidate) => candidate.id === move.toColumnId);
    setOptimistic({ cardId: move.cardId, columnId: move.toColumnId, laneId: move.toLaneId, index: move.index });
    if (onMove) pendingFocusRef.current = move.cardId; // no handler, no move: nothing to refocus later
    announce(kind === 'undo' ? textOf('undone') : fill(textOf('moved'), { column: column?.title ?? '' }));
    const result = onMove?.(move);
    if (result && typeof (result as Promise<void>).then === 'function') {
      (result as Promise<void>).then(undefined, () => {
        setOptimistic((current) => (current && current.cardId === move.cardId ? null : current));
        setUndoState(null);
        announce(textOf('failed'));
      });
    }
  };

  const commitMove = (cardId: string, columnId: string, laneId: string | undefined, index: number) => {
    const from = placeOf(cardId);
    if (!from) return;
    if (isFull(cardId, columnId)) {
      refuse();
      return;
    }
    const move: KanbanMove = {
      cardId,
      fromColumnId: from.columnId,
      toColumnId: columnId,
      ...(hasLanes ? { fromLaneId: from.laneId, toLaneId: laneId } : {}),
      index
    };
    send(move, 'move');
    if (undo && onMove) {
      setUndoState({
        move: {
          cardId,
          fromColumnId: columnId,
          toColumnId: from.columnId,
          ...(hasLanes ? { fromLaneId: laneId, toLaneId: from.laneId } : {}),
          index: Math.max(0, from.index)
        },
        columnId
      });
    }
  };

  const undoLast = () => {
    if (!undoState) return;
    const { move } = undoState;
    setUndoState(null);
    // Other moves may have filled the original column since the move we are undoing.
    if (isFull(move.cardId, move.toColumnId)) {
      refuse();
      return;
    }
    send(move, 'undo');
  };

  const moveToEnd = (cardId: string, columnId: string, laneId?: string) => {
    const place = placeOf(cardId);
    if (!place) return;
    const target = laneId ?? place.laneId;
    const index = cellCards(columnId, target).filter((candidate) => candidate.id !== cardId).length;
    commitMove(cardId, columnId, target, index);
  };

  const reorderWithin = (cardId: string, targetIndex: number) => {
    const place = placeOf(cardId);
    if (!place) return;
    const list = cellCards(place.columnId, place.laneId);
    if (targetIndex < 0 || targetIndex >= list.length || targetIndex === place.index) return;
    commitMove(cardId, place.columnId, place.laneId, targetIndex);
  };

  const moveByKey = (key: string, cardId: string, element: HTMLElement) => {
    const place = placeOf(cardId);
    if (!place) return;
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      reorderWithin(cardId, key === 'ArrowUp' ? place.index - 1 : place.index + 1);
      return;
    }
    const columnIndex = columns.findIndex((candidate) => candidate.id === place.columnId);
    if (columnIndex < 0) return;
    const rtl = isRtl(element);
    const target = columns[columnIndex + ((key === 'ArrowRight') !== rtl ? 1 : -1)];
    if (target) moveToEnd(cardId, target.id);
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLLIElement>, card: KanbanCard) => {
    if (readOnly) return;
    // A nested control (menu button, link) owns its own keys.
    const target = event.target as HTMLElement;
    if (
      target !== event.currentTarget &&
      target.closest('button,a,input,textarea,select,[role="button"],[contenteditable="true"]')
    ) {
      return;
    }
    // Alt+arrows are ARIA-style direct moves: fixed, never remappable.
    if (event.altKey && event.key.startsWith('Arrow')) {
      event.preventDefault();
      moveByKey(event.key, card.id, event.currentTarget);
      return;
    }
    // Space grabs/drops (APG); Enter no longer starts a drag and keeps its normal activation role.
    if (event.key === 'Enter') return;
    if (![' ', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      return;
    }
    if (event.key === ' ') event.preventDefault();
    keyboardRef.current = true;
    getSession().keyboard(card.id, event.key);
  };

  const cardElement = (event?: { target?: EventTarget | null }) =>
    (event?.target instanceof Element ? event.target : document.activeElement)?.closest<HTMLElement>(
      '[data-fkc-card-id]'
    ) ?? null;
  const moveAction = (key: string) => (event?: { target?: EventTarget | null }) => {
    const element = cardElement(event);
    if (!readOnly && element?.dataset.fkcCardId) moveByKey(key, element.dataset.fkcCardId, element);
  };

  useComponentShortcuts(
    'Kanban',
    {
      moveCardLeft: { keys: 'Mod+Shift+ArrowLeft', handler: moveAction('ArrowLeft') },
      moveCardRight: { keys: 'Mod+Shift+ArrowRight', handler: moveAction('ArrowRight') },
      addCard: {
        keys: 'Mod+Alt+N',
        handler: (event) => {
          const element = cardElement(event);
          const id = element?.dataset.fkcCardId;
          const columnId =
            element?.closest('[data-fkc-column-id]')?.getAttribute('data-fkc-column-id') ??
            (id ? placeOf(id)?.columnId : undefined);
          if (!readOnly && onCreate && columnId) onCreate(columnId);
        }
      }
    },
    shortcuts
  );

  /* ---------- pointer drags: DragSession (P11) ---------- */
  const cellOf = (element: Element | null): Cell | null => {
    const node = element?.closest('[data-fkc-column-id]');
    if (!node) return null;
    const columnId = node.getAttribute('data-fkc-column-id')!;
    const laneId = node.getAttribute('data-fkc-lane-id') ?? undefined;
    const key = `${columnId}\u0000${laneId ?? ''}`;
    let cell = cellKeys.current.get(key);
    if (!cell) {
      cell = { columnId, laneId };
      cellKeys.current.set(key, cell);
    }
    return cell;
  };

  const dropIndex = (cell: Cell, cardId: string, y: number): number => {
    const selector = `[data-fkc-column-id="${cell.columnId}"]${cell.laneId !== undefined ? `[data-fkc-lane-id="${cell.laneId}"]` : ''}`;
    const node = boardRef.current?.querySelector(selector);
    if (!node) return 0;
    let index = 0;
    node.querySelectorAll<HTMLElement>('.fkc-kanban__card').forEach((element) => {
      if (element.getAttribute('data-fkc-card-id') === cardId) return;
      const box = element.getBoundingClientRect();
      if ((box.top + box.bottom) / 2 < y) index += 1;
    });
    return index;
  };

  const latest = useRef({ commitMove, announce, refuse, isFull, cards, columns, lanes, textOf, dropIndex, cellOf });
  latest.current = { commitMove, announce, refuse, isFull, cards, columns, lanes, textOf, dropIndex, cellOf };

  const getSession = (): DragSession<string, Cell> => {
    if (!sessionRef.current) {
      sessionRef.current = createDragSession<string, Cell>({
        threshold: 3,
        targets: () => {
          const found: Cell[] = [];
          boardRef.current?.querySelectorAll('[data-fkc-column-id]').forEach((node) => {
            const cell = latest.current.cellOf(node);
            if (cell) found.push(cell);
          });
          return found;
        },
        targetAt: (point) => {
          let hit: Element | null = null;
          try {
            hit = boardRef.current?.ownerDocument.elementFromPoint?.(point.x, point.y) ?? null;
          } catch {
            hit = null;
          }
          return latest.current.cellOf(hit && boardRef.current?.contains(hit) ? hit : hitRef.current);
        },
        canDrop: (cardId, cell) => !latest.current.isFull(cardId, cell.columnId),
        onDrop: (cardId, cell) => {
          const place = placeOfRef.current(cardId);
          const index = latest.current.dropIndex(cell, cardId, pointRef.current.y);
          if (place && place.columnId === cell.columnId && place.laneId === cell.laneId && place.index === index) return;
          setDropCell(null);
          latest.current.commitMove(cardId, cell.columnId, cell.laneId, index);
        },
        onCancel: (cardId) => {
          setDropCell(null);
          const hit = latest.current.cellOf(hitRef.current);
          if (hit && latest.current.isFull(cardId, hit.columnId)) latest.current.refuse();
        },
        announce: (event) => {
          const { announce: say, textOf: text } = latest.current;
          if (event.type === 'pickup') {
            const card = latest.current.cards.find((candidate) => candidate.id === event.item);
            setDraggingId(event.item);
            setDragHeight(cardRefs.current.get(event.item)?.getBoundingClientRect().height ?? 0);
            say(fill(text('pickup'), { title: card?.title ?? '' }));
          } else if (event.type === 'over') {
            const column = latest.current.columns.find((candidate) => candidate.id === event.target.columnId);
            const lane = event.target.laneId
              ? latest.current.lanes?.find((candidate) => candidate.id === event.target.laneId)?.title
              : undefined;
            setDropCell(event.target);
            say(
              fill(text('over'), {
                column: lane ? `${column?.title ?? ''} / ${lane}` : (column?.title ?? ''),
                position: event.position,
                total: event.total
              })
            );
          } else if (event.type === 'cancel') {
            setDraggingId(null);
            setDropCell(null);
            const hit = latest.current.cellOf(hitRef.current);
            if (!hit || !latest.current.isFull(event.item, hit.columnId)) say(text('cancelled'));
          } else if (event.type === 'drop') {
            setDraggingId(null);
            setDropCell(null);
            if (keyboardRef.current) say(text('dropped'));
          }
        }
      });
    }
    return sessionRef.current;
  };

  const placeOfRef = useRef(placeOf);
  placeOfRef.current = placeOf;

  useEffect(
    () => () => {
      sessionRef.current?.destroy();
      sessionRef.current = null;
    },
    []
  );

  /** Scroll the board as the pointer approaches either edge. */
  const autoScroll = () => {
    const board = boardRef.current;
    if (!board) return;
    const { dx } = autoScrollDelta(board.getBoundingClientRect(), pointRef.current);
    board.scrollLeft += Math.round(dx);
  };

  const releaseCapture = () => releasePointerRef(captureRef);

  const track = (event: PointerEvent<HTMLElement>) => {
    hitRef.current = event.target as Element;
    pointRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerDown = (event: PointerEvent<HTMLLIElement>, card: KanbanCard) => {
    if (readOnly || event.button !== 0) return;
    if ((event.target as Element | null)?.closest('.fkc-kanban__move')) return;
    if (captureRef.current) return; // one pointer at a time
    keyboardRef.current = false;
    track(event);
    setDragHeight(event.currentTarget.getBoundingClientRect().height || 0);
    captureRef.current = { element: event.currentTarget, pointerId: event.pointerId };
    capturePointer(event.currentTarget, event.pointerId);
    getSession().pointerDown(card.id, pointRef.current);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!captureRef.current || event.pointerId !== captureRef.current.pointerId) return;
    track(event);
    getSession().pointerMove(pointRef.current);
    if (!draggingId) return;
    autoScroll();
    setDropCell(sessionRef.current?.target ?? null);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!captureRef.current || event.pointerId !== captureRef.current.pointerId) return;
    track(event);
    releaseCapture();
    setDropCell(null);
    getSession().pointerUp(pointRef.current);
    setDraggingId(null);
  };

  // A gesture that ends outside the board or is cancelled must not leave a stale drag behind.
  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (!captureRef.current || event.pointerId !== captureRef.current.pointerId) return;
    releaseCapture();
    setDropCell(null);
    getSession().pointerCancel();
    setDraggingId(null);
  };

  /* ---------- render ---------- */
  const boardLabel = label ?? textOf('label');
  const moveToText = textOf('moveTo');

  const today = todayProp ?? todayISO();
  const localeTag = locale ?? regional?.locale ?? 'en';
  const dueText = (iso: string) =>
    isValidISODate(iso)
      ? formatISODateIntl(iso, { locale: localeTag, day: 'numeric', month: 'short', year: 'numeric' })
      : iso;
  const metaOf = (c: KanbanCard) => (
    <span className="fkc-kanban__meta">
      {c.assignee ? <span className="fkc-kanban__avatar" role="img" aria-label={c.assignee}>{initials(c.assignee)}</span> : null}
      {c.dueDate ? (
        <time
          className="fkc-kanban__due"
          dateTime={c.dueDate}
          data-fkc-overdue={isOverdueISO(c.dueDate, today) ? '' : undefined}
          // The label keeps the date and adds the state: never the state instead of the date.
          aria-label={isOverdueISO(c.dueDate, today) ? `${dueText(c.dueDate)}. ${textOf('overdue')}` : undefined}
        >
          {dueText(c.dueDate)}
        </time>
      ) : null}
      {c.priority && c.priority !== 'none' ? (
        <span className="fkc-kanban__priority" role="img" aria-label={fill(textOf('priority'), { priority: c.priority })}>
          <Icon name={PRIORITY_ICON[c.priority] ?? 'minus'} size="sm" />
        </span>
      ) : null}
      {c.labels?.map((label) => <span key={label} className="fkc-kanban__label">{label}</span>)}
    </span>
  );

  const renderCardItem = (card: KanbanCard, cell: Cell) => {
    const body = renderCard ? (
      renderCard(card)
    ) : (
      <>
        <span className="fkc-kanban__title">{card.title}</span>
        {card.description ? <span className="fkc-kanban__description">{card.description}</span> : null}
      </>
    );
    const otherColumns = columns.filter((candidate) => candidate.id !== cell.columnId);
    return (
      <li
        key={card.id}
        {...part('card')}
        ref={(node) => {
          if (node) cardRefs.current.set(card.id, node);
          else cardRefs.current.delete(card.id);
        }}
        tabIndex={0}
        aria-describedby={readOnly ? undefined : instructionsId}
        data-fkc-card-id={card.id}
        data-fkc-selected={selectedId === card.id ? '' : undefined}
        onClickCapture={() => setSelectedId(card.id)}
        data-fkc-dragging={draggingId === card.id ? '' : undefined}
        data-fkc-settle={optimistic?.cardId === card.id ? '' : undefined}
        onPointerDown={(event) => handlePointerDown(event, card)}
        onKeyDown={(event) => handleCardKeyDown(event, card)}
      >
        {card.href ? (
          <SafeLink className="fkc-kanban__content" href={card.href} onClick={() => onOpen?.(card.id)}>
            {body}
            {metaOf(card)}
          </SafeLink>
        ) : onOpen ? (
          <button type="button" className="fkc-kanban__content" onClick={() => onOpen(card.id)}>
            {body}
            {metaOf(card)}
          </button>
        ) : (
          <div className="fkc-kanban__content">
            {body}
            {metaOf(card)}
          </div>
        )}
        {readOnly ? null : (
          <DropdownMenu
            trigger={
              <button type="button" className="fkc-kanban__move" aria-label={moveToText}>
                <Icon name="more-horizontal" size="sm" />
              </button>
            }
            items={[
              ...otherColumns.map((target) => ({
                id: target.id,
                label: target.title,
                onSelect: () => moveToEnd(card.id, target.id, cell.laneId)
              }))
            ]}
          />
        )}
      </li>
    );
  };

  const renderList = (cell: Cell) => {
    if (loading) return <ul className="fkc-kanban__cards fkc-kanban__skeleton" aria-label={textOf('loading')} />;
    const list = cellCards(cell.columnId, cell.laneId);
    const items: ReactNode[] = (draggingId && captureRef.current ? list.filter((card) => card.id !== draggingId) : list)
      .map((card) => renderCardItem(card, cell));
    const placeholder =
      draggingId && dropCell && dropCell.columnId === cell.columnId && dropCell.laneId === cell.laneId ? (
        <li key="placeholder" className="fkc-kanban__placeholder" style={{ blockSize: dragHeight }} aria-hidden="true" />
      ) : null;
    if (placeholder) items.push(placeholder);
    return (
      <>
        <ul className="fkc-kanban__cards" aria-label={fill(textOf('cards'), { count: list.length })}>
          {items}
        </ul>
        {filtering && list.length === 0 ? (
          <p className="fkc-kanban__no-matches" data-fkc-no-matches="">
            {noMatchesText}
          </p>
        ) : !filtering && list.length === 0 && !placeholder ? (
          <p className="fkc-kanban__empty">{textOf('empty')}</p>
        ) : null}
        {onCreate ? (
          <button type="button" className="fkc-kanban__add-card" onClick={() => onCreate(cell.columnId)}>
            {textOf('addCard')}
          </button>
        ) : null}
      </>
    );
  };

  const columnAttrs = (column: KanbanColumn) => ({
    'data-fkc-over-limit': column.limit != null && columnCount(column.id) >= column.limit ? '' : undefined,
    'data-fkc-wip-exceeded': column.limit != null && columnCount(column.id) > column.limit ? '' : undefined
  });

  const headingOf = (column: KanbanColumn, id: string) => {
    const count = columnCount(column.id);
    const full = column.limit != null && count >= column.limit;
    const exceeded = column.limit != null && count > column.limit;
    return (
      <>
        <h3 className="fkc-kanban__heading" id={id}>
          <span
            className="fkc-kanban__dot"
            style={column.color ? ({ ['--fkc-kanban-dot' as string]: column.color } as CSSProperties) : undefined}
            aria-hidden="true"
          />
          <span className="fkc-kanban__title">{column.title}</span>{' '}
          <span className="fkc-kanban__count">{column.limit != null ? `${count} / ${column.limit}` : String(count)}</span>
        </h3>
        {full ? (
          <p className="fkc-kanban__limit" data-fkc-wip={exceeded ? '' : undefined}>
            {textOf(exceeded ? 'wipExceeded' : 'limitReached')}
          </p>
        ) : null}
      </>
    );
  };

  return withTooltip(
    <div
      {...rest}
      {...part('root', { style: colorStyle('kanban', color, background) })}
      ref={setRootRef}
      role="region"
      aria-label={boardLabel}
      data-fkc-dragging={draggingId ? '' : undefined}
      data-fkc-density={density}
      data-fkc-loading={loading ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
    >
      <span id={instructionsId} className="fkc-visually-hidden">
        {textOf('instructions')}. {textOf('grab')}
      </span>
      {filterBar ? (
        <div className="fkc-kanban__filter-bar">
          {cloneElement(filterBar, {
            value: filterState,
            onChange: commitFilters,
            count: visibleCards.length
          })}
        </div>
      ) : null}
      <div
        ref={boardRef}
        {...part('board', {
          style: hasLanes ? { ['--fkc-kanban-columns' as string]: columns.length } : undefined
        })}
        data-fkc-lanes={hasLanes ? '' : undefined}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        {hasLanes ? (
          <>
            <div className="fkc-kanban__columns">
              {columns.map((column) => (
                <div key={column.id} className="fkc-kanban__column-head" {...columnAttrs(column)}>
                  {headingOf(column, `${baseId}-head-${column.id}`)}
                </div>
              ))}
            </div>
            {lanes!.map((lane) => {
              const laneHeading = `${baseId}-lane-${lane.id}`;
              return (
                <section key={lane.id} className="fkc-kanban__lane" aria-labelledby={laneHeading}>
                  <h3 className="fkc-kanban__lane-title" id={laneHeading}>
                    {lane.title}
                  </h3>
                  <div className="fkc-kanban__lane-cells">
                    {columns.map((column) => (
                      <div
                        key={column.id}
                        {...part('column', { className: 'fkc-kanban__cell' })}
                        aria-label={column.title}
                        data-fkc-column-id={column.id}
                        data-fkc-lane-id={lane.id}
                        {...columnAttrs(column)}
                      >
                        {renderList({ columnId: column.id, laneId: lane.id })}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </>
        ) : (
          columns.map((column) => {
            const headingId = `${baseId}-${column.id}`;
            return (
              <section
                key={column.id}
                {...part('column')}
                aria-labelledby={headingId}
                data-fkc-column-id={column.id}
                {...columnAttrs(column)}
              >
                <details className="fkc-kanban__column-body" open>
                  <summary className="fkc-kanban__collapse">{headingOf(column, headingId)}</summary>
                  {renderList({ columnId: column.id })}
                </details>
              </section>
            );
          })
        )}
      </div>
      <div className="fkc-kanban__footer">
        <span className="fkc-kanban__live" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
        {undoState && !readOnly ? (
          <button type="button" className="fkc-kanban__undo" onClick={undoLast}>
            {textOf('undo')}
          </button>
        ) : null}
      </div>
    </div>,
    tooltip
  );
});

Kanban.displayName = 'Kanban';
