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
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement
} from 'react';
import { applyFilters, type FilterField, type FilterState } from '@forgekc/behaviors';
import { useForgeKC } from './context';
import { firstDayOfWeekFor } from './date-field';
import { colorStyle, useContrastWarning } from './color-props';
import { componentHref } from './shared/sanitize';
import { isRtl } from './dir';
import { Icon } from './Icon';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { useSelectedId } from './shared/selection';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import type { FilterBarProps } from './FilterBar';
import {
  addDays,
  addMonths,
  buildMonthGrid,
  formatISODate,
  formatISODateIntl,
  messagesFor,
  parseISODate,
  startOfWeek,
  todayISO
} from '@forgekc/core';

export type SchedulerView = 'day' | 'week' | 'month' | 'agenda';

export interface SchedulerEvent {
  /** Stable event id. */
  id: string;
  /** Visible event title. */
  title: string;
  /** Local ISO date-time, for example 2026-11-12T09:00. */
  start: string;
  /** Local ISO date-time, for example 2026-11-12T10:00. */
  end: string;
  /** Resource column in the day view. */
  resourceId?: string;
  /** Optional colour shown on the event and in the month day list. */
  color?: string;
  /** Link opened when the event is activated and no `onOpen` is given. */
  href?: string;
}

export interface SchedulerResource {
  /** Stable resource id. */
  id: string;
  /** Visible resource name. */
  title: string;
}

/** Real parts of the component, from the `fkc-scheduler__*` classes it renders. */
export type SchedulerPart =
  | 'toolbar'
  | 'title'
  | 'views'
  | 'grid'
  | 'event'
  | 'empty'
  | 'live';
type SchedulerPartsProps = PartsProps<SchedulerPart>;

export interface SchedulerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSelect'>,
    SchedulerPartsProps {
  /** Events to display. */
  items?: SchedulerEvent[];
  /** ISO date treated as today by the Today button, its shortcut and the initial date. Defaults to the system date. */
  today?: string;
  /** Disables creating, moving and resizing events; selecting and opening still work. */
  readOnly?: boolean;
  /** Selected id. Controlled when given. */
  selected?: string | null;
  /** Initially selected id when uncontrolled. */
  defaultSelected?: string | null;
  /** Called with the id when an item is selected, and with `null` when the selection is cleared. */
  onSelect?: (id: string | null) => void;
  /** A `<FilterBar fields={…} />` element rendered above the views; cloned with `value`, `onChange` and `count`. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Controlled ISO date the view is centred on. */
  date?: string;
  /** Initial ISO date when the component is uncontrolled. */
  defaultDate?: string;
  /** Called with the centred ISO date after navigation. */
  onDateChange?: (date: string) => void;
  /** Controlled view. */
  view?: SchedulerView;
  /** Initial view when the component is uncontrolled. */
  defaultView?: SchedulerView;
  /** Called with the selected view. */
  onViewChange?: (view: SchedulerView) => void;
  /** Resources shown as columns in the day view. */
  resources?: SchedulerResource[];
  /** Called with the range of an empty slot activated with Enter or the pointer. */
  onCreate?: (range: { start: string; end: string; resourceId?: string }) => void;
  /** Called with the new ISO start and end when an event is moved. */
  onMove?: (id: string, start: string, end: string) => void;
  /** Called with the new ISO start and end when an event is resized. */
  onResize?: (id: string, start: string, end: string) => void;
  /** Called with the event id when it is activated. */
  onOpen?: (id: string) => void;
  /** Maximum event chips shown per month day before the "+N more" button. */
  maxEventsPerDay?: number;
  /** Called with the day instead of opening the month day list (for example to switch to day view). */
  onMoreClick?: (day: string) => void;
  /** Minutes per keyboard move and grid row. */
  step?: number;
  /** First visible hour of the time grid. */
  dayStartHour?: number;
  /** Last visible hour of the time grid. */
  dayEndHour?: number;
  /** 0 = Sunday .. 6 = Saturday (defaults from the locale, like DatePicker). */
  firstDayOfWeek?: number;
  /** BCP-47 tag for the Intl labels. */
  locale?: string;
  /** Accessible name of the calendar. */
  label?: string;
  /** Text color, feeding `--fkc-scheduler-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-scheduler-bg`. */
  background?: string;
  /** Per-part class names: root, toolbar, title, views, grid, event, empty and live. */
  classNames?: Partial<Record<SchedulerPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<SchedulerPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  /** Overrides for the built-in texts. */
  texts?: {
    previous?: string;
    next?: string;
    today?: string;
    view?: string;
    day?: string;
    week?: string;
    month?: string;
    agenda?: string;
    label?: string;
    empty?: string;
    more?: string;
    close?: string;
    events?: string;
    created?: string;
    moved?: string;
    resized?: string;
  };
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('scheduler');

const VIEWS: SchedulerView[] = ['day', 'week', 'month', 'agenda'];
const MINUTES_IN_DAY = 24 * 60;
const DATETIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/;

const pad2 = (value: number) => String(value).padStart(2, '0');

function parseDateTime(value: string): { date: string; minutes: number } | null {
  const match = DATETIME_RE.exec(value);
  if (!match) return null;
  const date = match[1]!;
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  if (!parseISODate(date) || hour > 23 || minute > 59) return null;
  return { date, minutes: hour * 60 + minute };
}

function formatDateTime(date: string, minutes: number): string {
  const normalized = Math.max(0, Math.min(MINUTES_IN_DAY - 1, Math.round(minutes)));
  return `${date}T${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

function formatTime(minutes: number): string {
  const normalized = ((Math.round(minutes) % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

/** Pseudo-UTC minute index for local civil date-times (no time zone conversion). */
function absoluteMinutes(date: string, minutes: number): number {
  const parsed = parseISODate(date);
  if (!parsed) return minutes;
  return Date.UTC(parsed.year, parsed.month - 1, parsed.day) / 60_000 + minutes;
}

function fromAbsoluteMinutes(value: number): { date: string; minutes: number } {
  const date = new Date(Math.floor(value) * 60_000);
  return {
    date: formatISODate({
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate()
    }),
    minutes: date.getUTCHours() * 60 + date.getUTCMinutes()
  };
}

function replaceText(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, value),
    template
  );
}

interface LaidEvent {
  event: SchedulerEvent;
  start: number;
  end: number;
  column: number;
  columns: number;
}

/** Greedy overlap layout: overlapping events share the column width (behaviour 6). */
function layoutEvents(items: Array<{ event: SchedulerEvent; start: number; end: number }>): LaidEvent[] {
  const sorted = [...items].sort((left, right) => left.start - right.start || left.end - right.end);
  const output: LaidEvent[] = [];
  let group: LaidEvent[] = [];
  let groupEnd = -Infinity;
  let columnEnds: number[] = [];

  const flush = () => {
    const columns = Math.max(1, ...group.map((item) => item.column + 1));
    for (const item of group) item.columns = columns;
    output.push(...group);
    group = [];
    groupEnd = -Infinity;
    columnEnds = [];
  };

  for (const item of sorted) {
    if (group.length > 0 && item.start >= groupEnd) flush();
    let column = columnEnds.findIndex((end) => end <= item.start);
    if (column < 0) {
      column = columnEnds.length;
      columnEnds.push(item.end);
    } else {
      columnEnds[column] = item.end;
    }
    group.push({ ...item, column, columns: 1 });
    groupEnd = Math.max(groupEnd, item.end);
  }
  flush();
  return output;
}

interface DragState {
  type: 'create' | 'move' | 'resize';
  day: string;
  minutes: number;
  currentDay: string;
  currentMinutes: number;
  event?: SchedulerEvent;
  resourceId?: string;
  /** Pointer capture target, so a release outside the grid still ends the drag. */
  captureElement?: Element | null;
  pointerId?: number;
}

/** Stable empty array so a missing collection does not create a new identity every render. */
const EMPTY_EVENTS: SchedulerEvent[] = [];

export const Scheduler = forwardRef<HTMLDivElement, SchedulerProps>(function Scheduler(inputProps, ref) {
  const props = useDefaults('Scheduler', inputProps);
  const part = useParts<SchedulerPart>('scheduler', props);
  const {
    items,
    filterBar,
    filters,
    defaultFilters,
    onFiltersChange,
    date,
    defaultDate,
    onDateChange,
    view,
    defaultView = 'week',
    onViewChange,
    resources = [],
    onCreate: onEventCreateProp,
    onMove: onEventMoveProp,
    onResize: onEventResizeProp,
    today: todayProp,
    readOnly = false,
    onOpen,
    selected: selectedProp,
    defaultSelected,
    onSelect,
    maxEventsPerDay = 3,
    onMoreClick,
    step = 30,
    dayStartHour = 8,
    dayEndHour = 20,
    firstDayOfWeek: firstDayProp,
    locale,
    label,
    color,
    background,
    texts,
    shortcuts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const events = items ?? EMPTY_EVENTS;
  const { config, texts: ctxTexts } = useForgeKC();
  const regional = config?.['regional'] as { locale?: string } | undefined;
  const localeTag = locale ?? regional?.locale ?? 'en';
  /** The week starts where the locale says, like the DatePicker next to it. */
  const firstDayOfWeek = firstDayProp ?? firstDayOfWeekFor(localeTag);

  const [innerDate, setInnerDate] = useState(() => defaultDate ?? todayProp ?? todayISO());
  const [innerView, setInnerView] = useState<SchedulerView>(defaultView);
  const [live, setLive] = useState('');
  const [openDay, setOpenDay] = useState<string | null>(null);
  const dayTriggerRef = useRef<HTMLElement | null>(null);
  const dayCloseRef = useRef<HTMLButtonElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Scheduler', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const currentDate = date ?? innerDate;
  const currentView = view ?? innerView;

  const providedFields = filterBar?.props.fields;

  const filterFields = useMemo<FilterField[]>(() => {
    if (providedFields) return providedFields;
    const fields: FilterField[] = [
      { id: 'title', label: 'Title', type: 'text', get: (event: SchedulerEvent) => event.title }
    ];
    const ids = resources.length > 0
      ? resources.map((resource) => resource.id)
      : [...new Set(events.map((event) => event.resourceId).filter((id): id is string => !!id))];
    if (ids.length > 0) {
      const options = resources.length > 0
        ? resources.map((resource) => ({ value: resource.id, label: resource.title }))
        : ids.map((id) => ({ value: id, label: id }));
      fields.push({
        id: 'resource',
        label: 'Resource',
        type: 'select',
        options,
        get: (event: SchedulerEvent) => event.resourceId
      });
    }
    return fields;
  }, [events, resources, providedFields]);

  const filtersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<FilterState>(
    () => defaultFilters ?? { search: '', filters: [] }
  );
  const filterState = filters ?? innerFilters;
  const commitFilters = (next: FilterState) => {
    if (!filtersControlled) setInnerFilters(next);
    onFiltersChange?.(next);
  };

  const visibleEvents = useMemo(
    () => applyFilters(events, filterFields, filterState),
    [events, filterFields, filterState]
  );

  const bodyRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  /** Roving tabindex: only one slot is in the tab order at a time. */
  const [focusCell, setFocusCell] = useState<{
    day: string;
    minutes: number;
    resourceId?: string;
  } | null>(null);

  useEffect(() => {
    setLive('');
    setOpenDay(null);
  }, [currentDate, currentView]);

  useEffect(() => {
    if (openDay) dayCloseRef.current?.focus();
  }, [openDay]);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key as keyof NonNullable<SchedulerProps['texts']>] ??
    ctxTexts?.[`scheduler.${key}`] ??
    DEFAULT_TEXTS[key];

  const announce = (key: 'created' | 'moved' | 'resized', start: string, end: string) => {
    const startParsed = parseDateTime(start);
    const endParsed = parseDateTime(end);
    const spoken = (value: string, parsed: { date: string; minutes: number } | null) =>
      parsed
        ? `${formatISODateIntl(parsed.date, {
            locale: localeTag,
            day: 'numeric',
            month: 'short'
          })} ${formatTime(parsed.minutes)}`
        : value;
    setLive(
      replaceText(textOf(key), {
        start: spoken(start, startParsed),
        end: spoken(end, endParsed)
      })
    );
  };

  const commitDate = (next: string) => {
    if (date === undefined) setInnerDate(next);
    onDateChange?.(next);
  };

  const commitView = (next: SchedulerView) => {
    if (view === undefined) setInnerView(next);
    onViewChange?.(next);
  };

  useComponentShortcuts(
    'Scheduler',
    {
      today: { keys: 'Mod+Shift+T', handler: () => commitDate(todayProp ?? todayISO()) },
      next: { keys: 'Mod+Shift+ArrowDown', handler: () => navigate(1) },
      previous: { keys: 'Mod+Shift+ArrowUp', handler: () => navigate(-1) },
      viewDay: { keys: 'Mod+Alt+1', handler: () => commitView('day') },
      viewWeek: { keys: 'Mod+Alt+2', handler: () => commitView('week') },
      viewMonth: { keys: 'Mod+Alt+3', handler: () => commitView('month') }
    },
    shortcuts
  );

  const startHour = Math.max(0, Math.min(23, Math.round(dayStartHour)));
  const endHour = Math.max(startHour + 1, Math.min(24, Math.round(dayEndHour)));
  const startMinutes = startHour * 60;
  const endMinutes = endHour * 60;
  const slotStep = Math.max(5, Math.min(120, Math.round(step)));

  const slots = useMemo(() => {
    const list: number[] = [];
    for (let minute = startMinutes; minute < endMinutes; minute += slotStep) list.push(minute);
    return list;
  }, [startMinutes, endMinutes, slotStep]);

  const weekStart = useMemo(
    () => startOfWeek(currentDate, firstDayOfWeek),
    [currentDate, firstDayOfWeek]
  );
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart]
  );

  const columns = useMemo(() => {
    if (currentView === 'week') {
      return weekDays.map((day) => ({
        key: day,
        date: day,
        resourceId: undefined as string | undefined,
        title: ''
      }));
    }
    if (currentView === 'day') {
      if (resources.length > 0) {
        return resources.map((resource) => ({
          key: resource.id,
          date: currentDate,
          resourceId: resource.id,
          title: resource.title
        }));
      }
      return [{ key: currentDate, date: currentDate, resourceId: undefined, title: '' }];
    }
    return [];
  }, [currentView, weekDays, resources, currentDate]);

  const validEvents = useMemo(
    () =>
      visibleEvents
        .map((event) => {
          const start = parseDateTime(event.start);
          const end = parseDateTime(event.end);
          if (!start || !end) return null;
          return { event, start, end };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    [visibleEvents]
  );

  const columnSegments = (column: { key: string; date: string; resourceId?: string }) =>
    layoutEvents(
      validEvents.flatMap((entry) => {
        if (column.date < entry.start.date || column.date > entry.end.date) return [];
        if (column.resourceId) {
          const matches = entry.event.resourceId
            ? entry.event.resourceId === column.resourceId
            : column.key === columns[0]?.key;
          if (!matches) return [];
        }
        const from = column.date === entry.start.date ? entry.start.minutes : 0;
        const to = column.date === entry.end.date ? entry.end.minutes : 24 * 60;
        const start = Math.max(startMinutes, from);
        const end = Math.min(endMinutes, Math.max(to, from + slotStep));
        if (end <= start) return [];
        return [{ event: entry.event, start, end }];
      })
    );

  const title = useMemo(() => {
    if (currentView === 'day') {
      return formatISODateIntl(currentDate, {
        locale: localeTag,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    if (currentView === 'week') {
      const end = addDays(weekStart, 6);
      const short = (iso: string) =>
        formatISODateIntl(iso, { locale: localeTag, day: 'numeric', month: 'short' });
      return `${short(weekStart)} – ${short(end)}`;
    }
    if (currentView === 'month') {
      return formatISODateIntl(currentDate, { locale: localeTag, month: 'long', year: 'numeric' });
    }
    const sorted = [...validEvents].sort((left, right) => left.start.date.localeCompare(right.start.date));
    const first = sorted[0]?.start.date ?? currentDate;
    const last = sorted[sorted.length - 1]?.start.date ?? currentDate;
    const short = (iso: string) =>
      formatISODateIntl(iso, { locale: localeTag, day: 'numeric', month: 'short', year: 'numeric' });
    return first === last ? short(first) : `${short(first)} – ${short(last)}`;
  }, [currentView, currentDate, weekStart, localeTag, validEvents]);

  const navigate = (direction: -1 | 1) => {
    if (currentView === 'month') commitDate(addMonths(currentDate, direction));
    else if (currentView === 'week') commitDate(addDays(currentDate, direction * 7));
    else if (currentView === 'agenda') commitDate(addDays(currentDate, direction * 7));
    else commitDate(addDays(currentDate, direction));
  };

  const focusSlot = (
    container: HTMLElement | null,
    day: string,
    minutes: number,
    resourceId?: string
  ) => {
    if (!container) return;
    const resourceSelector = resourceId ? `[data-fkc-resource="${resourceId}"]` : '';
    const node = container.querySelector<HTMLElement>(
      `[data-fkc-slot][data-fkc-day="${day}"][data-fkc-minutes="${minutes}"]${resourceSelector}`
    );
    node?.focus();
  };

  const monthGrid = useMemo(() => {
    const parsed = parseISODate(currentDate);
    if (!parsed) return [];
    return buildMonthGrid(parsed.year, parsed.month, firstDayOfWeek);
  }, [currentDate, firstDayOfWeek]);

  const monthWeeks = useMemo(() => {
    const weeks: string[][] = [];
    for (let index = 0; index < monthGrid.length; index += 7) {
      weeks.push(monthGrid.slice(index, index + 7));
    }
    return weeks;
  }, [monthGrid]);

  const monthEvents = useMemo(() => {
    const map = new Map<string, SchedulerEvent[]>();
    for (const item of validEvents) {
      const list = map.get(item.start.date) ?? [];
      list.push(item.event);
      map.set(item.start.date, list);
    }
    for (const list of map.values()) {
      list.sort((left, right) => left.start.localeCompare(right.start));
    }
    return map;
  }, [validEvents]);

  const agendaDays = useMemo(() => {
    const sorted = [...validEvents].sort((left, right) => left.event.start.localeCompare(right.event.start));
    const days: Array<{ date: string; events: SchedulerEvent[] }> = [];
    for (const item of sorted) {
      const last = days[days.length - 1];
      if (last && last.date === item.start.date) last.events.push(item.event);
      else days.push({ date: item.start.date, events: [item.event] });
    }
    return days;
  }, [validEvents]);

  const createRange = (day: string, minutes: number, resourceId?: string) => {
    const start = formatDateTime(day, minutes);
    const end = formatDateTime(day, Math.min(endMinutes, minutes + slotStep));
    onCreate?.({ start, end, ...(resourceId ? { resourceId } : {}) });
    announce('created', start, end);
  };

  const moveEvent = (event: SchedulerEvent, deltaMinutes: number, deltaDays: number) => {
    const start = parseDateTime(event.start);
    const end = parseDateTime(event.end);
    if (!start || !end) return;
    const delta = deltaMinutes + deltaDays * MINUTES_IN_DAY;
    const nextStart = fromAbsoluteMinutes(absoluteMinutes(start.date, start.minutes) + delta);
    const nextEnd = fromAbsoluteMinutes(absoluteMinutes(end.date, end.minutes) + delta);
    const startValue = formatDateTime(nextStart.date, nextStart.minutes);
    const endValue = formatDateTime(nextEnd.date, nextEnd.minutes);
    onMove?.(event.id, startValue, endValue);
    announce('moved', startValue, endValue);
  };

  const resizeEvent = (event: SchedulerEvent, deltaMinutes: number, deltaDays: number) => {
    const start = parseDateTime(event.start);
    const end = parseDateTime(event.end);
    if (!start || !end) return;
    const delta = deltaMinutes + deltaDays * MINUTES_IN_DAY;
    const startAbs = absoluteMinutes(start.date, start.minutes);
    let endAbs = absoluteMinutes(end.date, end.minutes) + delta;
    if (endAbs <= startAbs) endAbs = startAbs + slotStep;
    const nextEnd = fromAbsoluteMinutes(endAbs);
    const endValue = formatDateTime(nextEnd.date, nextEnd.minutes);
    onResize?.(event.id, event.start, endValue);
    announce('resized', event.start, endValue);
  };

  const onCreate = readOnly ? undefined : onEventCreateProp;
  const onMove = readOnly ? undefined : onEventMoveProp;
  const onResize = readOnly ? undefined : onEventResizeProp;
  const [selectedId, setSelectedId] = useSelectedId(selectedProp, defaultSelected, onSelect);

  const openEvent = (item: SchedulerEvent) => {
    setSelectedId(item.id);
    if (onOpen) onOpen(item.id);
    else {
      const target = componentHref(item.href);
      if (target && typeof window !== 'undefined') window.location.assign(target);
    }
  };

  const handleEventKey = (event: ReactKeyboardEvent<HTMLElement>, item: SchedulerEvent): boolean => {
    if (event.key === 'Enter') {
      event.preventDefault();
      openEvent(item);
      return true;
    }
    if (!event.altKey) return false;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return false;
    }
    event.preventDefault();
    const rtl = isRtl(event.currentTarget);
    const dayDirection =
      event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : event.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    const minuteDirection = event.key === 'ArrowUp' ? -slotStep : event.key === 'ArrowDown' ? slotStep : 0;
    if (event.shiftKey) resizeEvent(item, minuteDirection, dayDirection);
    else moveEvent(item, minuteDirection, dayDirection);
    return true;
  };

  /**
   * Moves focus to the next non-busy cell in a direction, skipping cells covered by events.
   * `columns` is the current day/resource list, so a column step also moves across days.
   */
  const focusAdjacentSlot = (
    container: HTMLElement,
    day: string,
    minutes: number,
    resourceId: string | undefined,
    deltaColumn: number,
    deltaSlot: number
  ) => {
    const columnIndex = columns.findIndex(
      (column) => column.date === day && column.resourceId === resourceId
    );
    const slotIndex = slots.indexOf(minutes);
    if (columnIndex < 0 || slotIndex < 0) return;

    let nextColumn = columnIndex;
    let nextSlot = slotIndex;
    for (let guard = 0; guard < columns.length + slots.length + 2; guard += 1) {
      nextColumn += deltaColumn;
      nextSlot += deltaSlot;
      if (nextColumn < 0 || nextColumn >= columns.length || nextSlot < 0 || nextSlot >= slots.length) {
        return;
      }
      const column = columns[nextColumn]!;
      const slotMinutes = slots[nextSlot]!;
      const node = container.querySelector<HTMLElement>(
        `[data-fkc-slot][data-fkc-day="${column.date}"][data-fkc-minutes="${slotMinutes}"]${
          column.resourceId ? `[data-fkc-resource="${column.resourceId}"]` : ''
        }`
      );
      if (node && !node.hasAttribute('data-fkc-busy')) {
        setFocusCell({ day: column.date, minutes: slotMinutes, resourceId: column.resourceId });
        node.focus();
        return;
      }
    }
  };

  const handleTimeGridKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const eventNode = target.closest<HTMLElement>('[data-fkc-event]');
    if (eventNode) {
      const item = validEvents.find((entry) => entry.event.id === eventNode.dataset.fkcEvent)?.event;
      if (!item) return;
      if (handleEventKey(event, item)) return;
      const start = parseDateTime(item.start);
      if (!start) return;
      const rtl = isRtl(event.currentTarget);
      const list = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
      const direction = event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : event.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
      if (list) focusSlot(event.currentTarget, addDays(start.date, direction), start.minutes);
      else if (event.key === 'ArrowUp') focusSlot(event.currentTarget, start.date, Math.max(startMinutes, start.minutes - slotStep));
      else if (event.key === 'ArrowDown') focusSlot(event.currentTarget, start.date, Math.min(endMinutes - slotStep, start.minutes + slotStep));
      else return;
      event.preventDefault();
      return;
    }

    const slotNode = target.closest<HTMLElement>('[data-fkc-slot]');
    if (!slotNode) return;
    const day = slotNode.dataset.fkcDay;
    const minutes = Number(slotNode.dataset.fkcMinutes);
    if (!day || Number.isNaN(minutes)) return;

    if (event.key === 'Enter') {
      event.preventDefault();
      createRange(day, minutes, slotNode.dataset.fkcResource);
      return;
    }

    const rtl = isRtl(event.currentTarget);
    let deltaColumn = 0;
    let deltaSlot = 0;
    if (event.key === 'ArrowLeft') deltaColumn = rtl ? 1 : -1;
    else if (event.key === 'ArrowRight') deltaColumn = rtl ? -1 : 1;
    else if (event.key === 'ArrowUp') deltaSlot = -1;
    else if (event.key === 'ArrowDown') deltaSlot = 1;
    else return;
    event.preventDefault();
    focusAdjacentSlot(
      event.currentTarget,
      day,
      minutes,
      slotNode.dataset.fkcResource,
      deltaColumn,
      deltaSlot
    );
  };

  const openDayList = (day: string, trigger: HTMLElement | null) => {
    if (onMoreClick) {
      onMoreClick(day);
      return;
    }
    dayTriggerRef.current = trigger;
    setOpenDay(day);
  };

  const closeDayList = () => {
    const trigger = dayTriggerRef.current;
    setOpenDay(null);
    trigger?.focus();
  };

  const handleMonthKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('[data-fkc-popover]')) return;
    const moreTrigger = target.closest<HTMLElement>('[data-fkc-more-trigger]');
    if (moreTrigger && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openDayList(moreTrigger.dataset.fkcDay!, moreTrigger);
      return;
    }
    const eventNode = target.closest<HTMLElement>('[data-fkc-event]');
    if (eventNode) {
      const item = validEvents.find((entry) => entry.event.id === eventNode.dataset.fkcEvent)?.event;
      if (item) handleEventKey(event, item);
      return;
    }
    const cell = target.closest<HTMLElement>('[data-fkc-month-day]');
    if (!cell) return;
    const day = cell.dataset.fkcMonthDay;
    if (!day) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      createRange(day, startMinutes);
      return;
    }
    const rtl = isRtl(event.currentTarget);
    let next: string | null = null;
    if (event.key === 'ArrowLeft') next = addDays(day, rtl ? 1 : -1);
    else if (event.key === 'ArrowRight') next = addDays(day, rtl ? -1 : 1);
    else if (event.key === 'ArrowUp') next = addDays(day, -7);
    else if (event.key === 'ArrowDown') next = addDays(day, 7);
    else return;
    event.preventDefault();
    const node = event.currentTarget.querySelector<HTMLElement>(`[data-fkc-month-day="${next}"]`);
    node?.focus();
  };

  const targetFromPointer = (event: ReactPointerEvent<HTMLElement>): { day: string; minutes: number } | null => {
    const slot = (event.target as HTMLElement).closest<HTMLElement>('[data-fkc-slot]');
    if (slot?.dataset.fkcDay && slot.dataset.fkcMinutes) {
      const minutes = Number(slot.dataset.fkcMinutes);
      if (!Number.isNaN(minutes)) return { day: slot.dataset.fkcDay, minutes };
    }
    const body = bodyRef.current;
    if (!body) return null;
    const rect = body.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const column = Math.max(
      0,
      Math.min(columns.length - 1, Math.floor(((event.clientX - rect.left) / rect.width) * columns.length))
    );
    const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const minute = startMinutes + Math.floor((ratio * (endMinutes - startMinutes)) / slotStep) * slotStep;
    const date = columns[column]?.date ?? currentDate;
    return { day: date, minutes: Math.min(endMinutes - slotStep, Math.max(startMinutes, minute)) };
  };

  const beginSlotDrag = (event: ReactPointerEvent<HTMLElement>, day: string, minutes: number, resourceId?: string) => {
    if (event.button !== 0) return;
    event.preventDefault();
    suppressClickRef.current = false;
    const element = event.currentTarget;
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // jsdom / older browsers: the body handlers still receive the move while inside the grid.
    }
    dragRef.current = {
      type: 'create',
      day,
      minutes,
      currentDay: day,
      currentMinutes: minutes,
      resourceId,
      captureElement: element,
      pointerId: event.pointerId
    };
  };

  const beginEventDrag = (
    event: ReactPointerEvent<HTMLElement>,
    item: SchedulerEvent,
    type: 'move' | 'resize'
  ) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const start = parseDateTime(item.start);
    if (!start) return;
    suppressClickRef.current = false;
    const element = event.currentTarget;
    try {
      element.setPointerCapture?.(event.pointerId);
    } catch {
      // See beginSlotDrag.
    }
    dragRef.current = {
      type,
      day: start.date,
      minutes: start.minutes,
      currentDay: start.date,
      currentMinutes: start.minutes,
      event: item,
      captureElement: element,
      pointerId: event.pointerId
    };
  };

  /** Releases the capture taken on pointerdown (safe when the API is missing). */
  const releaseDragCapture = (drag: DragState) => {
    if (drag.captureElement && drag.pointerId !== undefined) {
      try {
        drag.captureElement.releasePointerCapture?.(drag.pointerId);
      } catch {
        // Already released or unsupported.
      }
    }
  };

  const handleBodyPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const target = targetFromPointer(event);
    if (!target) return;
    suppressClickRef.current = true;
    dragRef.current.currentDay = target.day;
    dragRef.current.currentMinutes = target.minutes;
  };

  const handleBodyPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const target = targetFromPointer(event) ?? {
      day: drag.currentDay,
      minutes: drag.currentMinutes
    };
    releaseDragCapture(drag);
    dragRef.current = null;

    if (drag.type === 'create') {
      // The drag can go backwards across days: order the two end points before formatting.
      const first = absoluteMinutes(drag.day, drag.minutes);
      const second = absoluteMinutes(target.day, target.minutes);
      const from = first <= second ? { day: drag.day, minutes: drag.minutes } : { day: target.day, minutes: target.minutes };
      const to = first <= second ? { day: target.day, minutes: target.minutes } : { day: drag.day, minutes: drag.minutes };
      const start = formatDateTime(from.day, from.minutes);
      const end = formatDateTime(to.day, Math.min(endMinutes, to.minutes + slotStep));
      onCreate?.({ start, end, ...(drag.resourceId ? { resourceId: drag.resourceId } : {}) });
      announce('created', start, end);
      return;
    }

    if (!drag.event) return;
    const start = parseDateTime(drag.event.start);
    const end = parseDateTime(drag.event.end);
    if (!start || !end) return;

    if (drag.type === 'move') {
      const delta =
        absoluteMinutes(target.day, target.minutes) - absoluteMinutes(drag.day, drag.minutes);
      const nextStart = fromAbsoluteMinutes(absoluteMinutes(start.date, start.minutes) + delta);
      const nextEnd = fromAbsoluteMinutes(absoluteMinutes(end.date, end.minutes) + delta);
      const startValue = formatDateTime(nextStart.date, nextStart.minutes);
      const endValue = formatDateTime(nextEnd.date, nextEnd.minutes);
      onMove?.(drag.event.id, startValue, endValue);
      announce('moved', startValue, endValue);
      return;
    }

    let endAbs = absoluteMinutes(target.day, target.minutes);
    const startAbs = absoluteMinutes(start.date, start.minutes);
    if (endAbs <= startAbs) endAbs = startAbs + slotStep;
    const nextEnd = fromAbsoluteMinutes(endAbs);
    const endValue = formatDateTime(nextEnd.date, nextEnd.minutes);
    onResize?.(drag.event.id, drag.event.start, endValue);
    announce('resized', drag.event.start, endValue);
  };

  const handleBodyPointerCancel = () => {
    const drag = dragRef.current;
    if (drag) releaseDragCapture(drag);
    dragRef.current = null;
    suppressClickRef.current = false;
  };

  const renderEventButton = (
    item: SchedulerEvent,
    style: CSSProperties | undefined,
    position: 'grid' | 'month' | 'agenda'
  ) => {
    const start = parseDateTime(item.start);
    const end = parseDateTime(item.end);
    const time =
      start && end ? `${formatTime(start.minutes)} – ${formatTime(end.minutes)}` : '';
    return (
      <button
        key={item.id}
        type="button"
        {...part('event', {
          className: [
            position === 'month' ? 'fkc-scheduler__chip' : '',
            position === 'agenda' ? 'fkc-scheduler__agendaEvent' : ''
          ]
            .filter(Boolean)
            .join(' '),
          style
        })}
        data-fkc-event={item.id}
        data-fkc-selected={selectedId === item.id ? '' : undefined}
        data-fkc-day={start?.date}
        data-fkc-minutes={start?.minutes}
        aria-label={`${item.title}, ${time}`}
        onPointerDown={
          position === 'grid' ? (event) => beginEventDrag(event, item, 'move') : undefined
        }
        onClick={(event) => {
          if (position === 'month') event.stopPropagation();
          // The click that follows a drag arrives after pointerup: clear the flag here, not there.
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          openEvent(item);
        }}
      >
        <span className="fkc-scheduler__eventTitle">{item.title}</span>{' '}
        {position !== 'month' ? <span className="fkc-scheduler__eventTime">{time}</span> : null}
        {position === 'grid' ? (
          <span
            className="fkc-scheduler__resize"
            aria-hidden="true"
            data-fkc-resize
            onPointerDown={(event) => beginEventDrag(event, item, 'resize')}
          />
        ) : null}
      </button>
    );
  };

  const renderTimeGrid = () => {
    const focusTarget =
      focusCell ??
      (columns[0] && slots[0]
        ? { day: columns[0].date, minutes: slots[0], resourceId: columns[0].resourceId }
        : null);

    return (
    <div
      {...part('grid')}
      role="grid"
      aria-label={label ?? textOf('label')}
      data-fkc-columns={columns.length}
      style={{ '--fkc-scheduler-columns': columns.length } as CSSProperties}
      onKeyDown={handleTimeGridKey}
    >
      <div className="fkc-scheduler__scroll">
        <div
          className="fkc-scheduler__header"
          role="row"
          style={{ '--fkc-scheduler-columns': columns.length } as CSSProperties}
        >
          <span className="fkc-scheduler__corner" aria-hidden="true" />
          {columns.map((column) => {
            const titleText =
              column.resourceId
                ? column.title
                : formatISODateIntl(column.date, {
                    locale: localeTag,
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short'
                  });
            return (
              <span className="fkc-scheduler__columnHeader" role="columnheader" key={column.key}>
                {titleText}
              </span>
            );
          })}
        </div>
        <div
          className="fkc-scheduler__body"
          ref={bodyRef}
          onPointerMove={handleBodyPointerMove}
          onPointerUp={handleBodyPointerUp}
          onPointerCancel={handleBodyPointerCancel}
        >
          <div className="fkc-scheduler__rows" role="rowgroup">
            {slots.map((minutes) => (
              <div className="fkc-scheduler__row" role="row" key={minutes}>
                <span className="fkc-scheduler__time" role="rowheader">
                  {formatTime(minutes)}
                </span>
                <div className="fkc-scheduler__lanes" role="presentation">
                  {columns.map((column) => {
                    const columnEvents = columnSegments(column);
                    const hasEvent = columnEvents.some(
                      (entry) => entry.start <= minutes && entry.end > minutes
                    );
                    const isFocusTarget =
                      focusTarget !== null &&
                      focusTarget.day === column.date &&
                      focusTarget.minutes === minutes &&
                      (focusTarget.resourceId ?? undefined) === (column.resourceId ?? undefined);
                    return (
                      <div
                        key={column.key}
                        role="gridcell"
                        className="fkc-scheduler__slot"
                        data-fkc-slot=""
                        data-fkc-day={column.date}
                        data-fkc-minutes={minutes}
                        data-fkc-resource={column.resourceId}
                        data-fkc-busy={hasEvent ? '' : undefined}
                        aria-hidden={hasEvent ? true : undefined}
                        tabIndex={!hasEvent && isFocusTarget ? 0 : -1}
                        aria-label={`${formatISODateIntl(column.date, {
                          locale: localeTag,
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long'
                        })} ${formatTime(minutes)}`}
                        onFocus={() =>
                          setFocusCell({
                            day: column.date,
                            minutes,
                            resourceId: column.resourceId
                          })
                        }
                        onPointerDown={(event) =>
                          beginSlotDrag(event, column.date, minutes, column.resourceId)
                        }
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="fkc-scheduler__events" role="row">
            <div className="fkc-scheduler__eventsCell" role="gridcell">
            {columns.map((column, columnIndex) => {
              const columnEvents = columnSegments(column);
              return columnEvents.map((entry) => {
                const total = Math.max(1, endMinutes - startMinutes);
                const top = ((entry.start - startMinutes) / total) * 100;
                const height = Math.max(((entry.end - entry.start) / total) * 100, (slotStep / total) * 70);
                const laneWidth = 100 / Math.max(1, columns.length);
                const eventWidth = laneWidth / entry.columns;
                const left = columnIndex * laneWidth + entry.column * eventWidth;
                return renderEventButton(
                  entry.event,
                  {
                    insetInlineStart: `${left}%`,
                    inlineSize: `${eventWidth}%`,
                    insetBlockStart: `${top}%`,
                    blockSize: `${height}%`
                  },
                  'grid'
                );
              });
            })}
            </div>
          </div>
        </div>
      </div>
    </div>
    );
  };

  const renderDayPopover = (day: string, dayTitle: string, list: SchedulerEvent[]) => (
    <div
      className="fkc-scheduler__popover"
      role="dialog"
      aria-label={dayTitle}
      data-fkc-popover={day}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        closeDayList();
      }}
    >
      <div className="fkc-scheduler__popoverHeader">
        <span className="fkc-scheduler__popoverDay">{dayTitle}</span>
        <button
          ref={dayCloseRef}
          type="button"
          className="fkc-scheduler__popoverClose"
          aria-label={textOf('close')}
          data-fkc-close=""
          onClick={(event) => {
            event.stopPropagation();
            closeDayList();
          }}
        >
          ×
        </button>
      </div>
      <ul className="fkc-scheduler__popoverList">
        {list.map((item) => {
          const start = parseDateTime(item.start);
          const end = parseDateTime(item.end);
          const time = start && end ? `${formatTime(start.minutes)} – ${formatTime(end.minutes)}` : '';
          return (
            <li key={item.id}>
              <button
                type="button"
                className="fkc-scheduler__popoverEvent"
                data-fkc-popover-event={item.id}
                onClick={(event) => {
                  event.stopPropagation();
                  openEvent(item);
                  closeDayList();
                }}
              >
                <span
                  className="fkc-scheduler__popoverColour"
                  style={item.color ? { backgroundColor: item.color } : undefined}
                  aria-hidden="true"
                />
                <span className="fkc-scheduler__popoverTime">{time}</span>
                <span className="fkc-scheduler__popoverTitle">{item.title}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const renderMonth = () => (
    <div
      className="fkc-scheduler__month"
      role="grid"
      aria-label={label ?? textOf('label')}
      onKeyDown={handleMonthKey}
    >
      <div className="fkc-scheduler__weekdays" role="row">
        {monthWeeks[0]?.map((day) => (
          <span className="fkc-scheduler__weekday" role="columnheader" key={day}>
            {formatISODateIntl(day, { locale: localeTag, weekday: 'short' })}
          </span>
        ))}
      </div>
      <div role="rowgroup">
        {monthWeeks.map((week) => (
          <div className="fkc-scheduler__week" role="row" key={week[0]}>
            {week.map((day) => {
              const parsed = parseISODate(day);
              const currentParsed = parseISODate(currentDate);
              const outside = parsed && currentParsed ? parsed.month !== currentParsed.month : false;
              const list = monthEvents.get(day) ?? [];
              const max = Math.max(0, Math.round(maxEventsPerDay));
              const visible = list.slice(0, max);
              const hidden = list.length - visible.length;
              const dayTitle = formatISODateIntl(day, {
                locale: localeTag,
                weekday: 'long',
                day: 'numeric',
                month: 'long'
              });
              return (
                <div
                  className="fkc-scheduler__day"
                  role="gridcell"
                  tabIndex={0}
                  key={day}
                  data-fkc-month-day={day}
                  data-fkc-slot=""
                  data-fkc-day={day}
                  data-fkc-minutes={startMinutes}
                  data-fkc-outside={outside ? '' : undefined}
                  onClick={(event) => {
                    const target = event.target as HTMLElement;
                    if (target.closest('button, [data-fkc-popover]')) return;
                    if (list.length > 0) openDayList(day, event.currentTarget);
                  }}
                >
                  {/* The cell is named by its content: the full date, then its events. */}
                  <span className="fkc-scheduler__dayNumber" aria-hidden="true">
                    {parsed?.day}
                  </span>
                  <span className="fkc-visually-hidden">{dayTitle}</span>
                  {visible.map((item) => renderEventButton(item, undefined, 'month'))}
                  {hidden > 0 ? (
                    <button
                      type="button"
                      className="fkc-scheduler__more"
                      data-fkc-more=""
                      data-fkc-more-trigger=""
                      data-fkc-day={day}
                      aria-haspopup="dialog"
                      aria-expanded={openDay === day}
                      onClick={(event) => {
                        event.stopPropagation();
                        openDayList(day, event.currentTarget);
                      }}
                    >
                      {replaceText(textOf('more'), { count: String(hidden) })}
                    </button>
                  ) : null}
                  {list.length > 0 ? (
                    <button
                      type="button"
                      className="fkc-scheduler__dayDots"
                      data-fkc-more-trigger=""
                      data-fkc-day={day}
                      aria-label={`${replaceText(textOf('events'), { count: String(list.length) })}, ${dayTitle}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        openDayList(day, event.currentTarget);
                      }}
                    >
                      <span className="fkc-scheduler__dots" aria-hidden="true">
                        {list.slice(0, 5).map((item) => (
                          <span
                            key={item.id}
                            className="fkc-scheduler__dot"
                            style={item.color ? { backgroundColor: item.color } : undefined}
                          />
                        ))}
                      </span>
                      <span className="fkc-scheduler__dayCount">{list.length}</span>
                    </button>
                  ) : null}
                  {openDay === day && list.length > 0 ? renderDayPopover(day, dayTitle, list) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );

  const renderAgenda = () => (
    <div className="fkc-scheduler__agendaView">
      {agendaDays.length === 0 ? (
        <p {...part('empty')}>{textOf('empty')}</p>
      ) : (
        <ul className="fkc-scheduler__agenda">
          {agendaDays.map((day) => (
            <li className="fkc-scheduler__agendaDay" key={day.date}>
              <span className="fkc-scheduler__agendaDate">
                {formatISODateIntl(day.date, {
                  locale: localeTag,
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </span>
              <ul className="fkc-scheduler__agendaList">
                {day.events.map((item) => (
                  <li key={item.id}>{renderEventButton(item, undefined, 'agenda')}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return withTooltip(
    <div
      ref={setRootRef}
      {...rest}
      {...part('root', { style: colorStyle('scheduler', color, background) })}
      data-fkc-view={currentView}
    >
      <div {...part('toolbar')}>
        <div className="fkc-scheduler__nav">
          <button
            type="button"
            className="fkc-scheduler__navButton"
            data-fkc-nav="previous"
            aria-label={textOf('previous')}
            onClick={() => navigate(-1)}
          >
            <Icon name="chevron-left" size="sm" directional />
          </button>
          <button
            type="button"
            className="fkc-scheduler__navButton"
            data-fkc-nav="next"
            aria-label={textOf('next')}
            onClick={() => navigate(1)}
          >
            <Icon name="chevron-right" size="sm" directional />
          </button>
          <button
            type="button"
            className="fkc-scheduler__today"
            onClick={() => commitDate(todayProp ?? todayISO())}
          >
            {textOf('today')}
          </button>
        </div>
        <span {...part('title')}>{title}</span>
        <div {...part('views')} role="radiogroup" aria-label={textOf('view')}>
          {VIEWS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={option === currentView}
              className="fkc-scheduler__view"
              data-fkc-view-option={option}
              onClick={() => commitView(option)}
            >
              {textOf(option)}
            </button>
          ))}
        </div>
      </div>

      {filterBar ? (
        <div className="fkc-scheduler__filter-bar">
          {cloneElement(filterBar, {
            value: filterState,
            onChange: commitFilters,
            count: visibleEvents.length
          })}
        </div>
      ) : null}

      {currentView === 'agenda' ? renderAgenda() : null}
      {currentView === 'month' ? renderMonth() : null}
      {currentView === 'week' || currentView === 'day' ? renderTimeGrid() : null}

      <span {...part('live')} role="status" aria-live="polite">
        {live}
      </span>
    </div>,
    tooltip
  );
});

Scheduler.displayName = 'Scheduler';
