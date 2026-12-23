'use client';

import {
  cloneElement,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import { applyFilters, createDragSession, type DragSession, type FilterField, type FilterState } from '@forgekc/behaviors';
import type { FilterBarProps } from './FilterBar';
import {
  addDays,
  addMonths,
  compareISODate,
  formatISODateIntl,
  isValidISODate,
  messagesFor,
  parseISODate,
  startOfWeek,
  weekdayIndex
} from '@forgekc/core';
import { useForgeKC } from './context';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { isRtl } from './dir';
import { Button } from './Button';
import { Icon } from './Icon';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { useSelectedId } from './shared/selection';
import { useGanttShortcuts } from './shared/shortcuts';
import { fillTemplate, initials } from './shared/format';
import { capturePointer, releasePointer } from './shared/pointer';
import { isOverdueISO, startOfQuarter, todayISO as currentISODate } from './shared/planning-date';
import { Popover } from './Popover';
import { Select } from './Select';
import { SimpleMenu as DropdownMenu } from './DropdownMenu/simple';
import {
  computeSchedule,
  dayNumber,
  isoOf,
  isWorkingDay,
  type ScheduleCalendar
} from './Gantt/schedule';

export type { ScheduleCalendar } from './Gantt/schedule';

export type GanttScale = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** Measures before the browser paints, without the server-side layout-effect warning. */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface GanttTask {
  /** Stable id used by the callbacks and by dependsOn. */
  id: string;
  /** Visible task name. */
  name: string;
  /** Inclusive ISO start date, for example 2026-11-12. */
  start: string;
  /** Inclusive ISO end date, for example 2026-11-20. */
  end: string;
  /** Optional phase or workstream; consecutive tasks with the same group read as one block. */
  group?: string;
  /** Completion percentage from 0 to 100, drawn only with `showProgress`. */
  progress?: number;
  /** Ids of the predecessor tasks drawn as dependencies. */
  dependsOn?: string[];
  /** Draws a diamond on the date instead of a bar; a task with equal start and end is one too. */
  milestone?: boolean;
  /** Chart colour slot (1 to 8), a semantic tone, a token name or a CSS colour for this bar only. */
  color?: number | string;
  /** Display name of the assignee, shown as initials in the bar and in the details. */
  assignee?: string;
  /** Link opened by the Open action of the details popover (an `<a href>`). */
  href?: string;
}

/** Minimal part mapping for the budgeted planning entry; other classes stay untouched. */
export type GanttPart = 'toolbar' | 'row' | 'bar';
type GanttPartsProps = PartsProps<GanttPart>;

export interface GanttProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'>,
    GanttPartsProps {
  /** Tasks of the timeline, in table order. */
  items?: GanttTask[];
  /** Visible date scale of the timeline, weekly by default. */
  scale?: GanttScale;
  /** Initial date scale when the component is uncontrolled, weekly by default. */
  defaultScale?: GanttScale;
  /** Called with the chosen scale when the scale control changes. */
  onScaleChange?: (scale: GanttScale) => void;
  /** A `<FilterBar fields={…} />` element rendered under the toolbar; cloned with `value`, `onChange` and `count`, and the tasks are filtered by it. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Disables moving, resizing, linking and creating tasks; selecting and opening still work. */
  readOnly?: boolean;
  /** Called with the new inclusive ISO dates when a task is moved or resized; dependencies are passed on a link drop. */
  onTaskChange?: (id: string, start: string, end: string, dependencies?: string[]) => void;
  /** Called when the dependency dot is dropped on another bar, with the source and target task ids. */
  onDependencyCreate?: (link: { from: string; to: string }) => void;
  /** Selected task id: the task whose details popover is open. Controlled when given. */
  selected?: string | null;
  /** Initially selected task id when uncontrolled. */
  defaultSelected?: string | null;
  /** Called with the task id when a task is selected, and with `null` when the selection is cleared. */
  onSelect?: (id: string | null) => void;
  /** Called with the task id when the Open action of the details popover is used (when the task has no `href`). */
  onOpen?: (id: string) => void;
  /** Called by the "+ New" row and by a drag on empty canvas; a draft carries the inclusive ISO dates. */
  onCreate?: (draft?: { start: string; end: string }) => void;
  /** Accessible name of the component, the table and the timeline region. */
  label?: string;
  /** BCP-47 tag for the Intl date labels. */
  locale?: string;
  /** Working weekdays (0 to 6) and ISO holidays; non-working days are shaded and left out of durations. */
  calendar?: ScheduleCalendar;
  /** Computes the critical path and marks critical tasks, conflicts and slack (default false). */
  showCritical?: boolean;
  /** Draws the progress fill inside each bar (default false, like Notion). */
  showProgress?: boolean;
  /** ISO date of the "today" marker; defaults to the current local date. */
  today?: string;
  /** Tallest canvas before it scrolls vertically, in pixels or any CSS length (default 560). */
  maxHeight?: number | string;
  /** Text color, feeding `--fkc-gantt-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-gantt-bg`. */
  background?: string;
  /** Per-part class names: root, toolbar, row and bar. */
  classNames?: Partial<Record<GanttPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<GanttPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
  /** Overrides for the built-in texts. */
  texts?: {
    label?: string;
    scale?: string;
    day?: string;
    week?: string;
    month?: string;
    quarter?: string;
    year?: string;
    dates?: string;
    assignee?: string;
    progress?: string;
    dependsOn?: string;
    none?: string;
    percent?: string;
    duration?: string;
    moved?: string;
    resized?: string;
    linked?: string;
    rejected?: string;
    empty?: string;
    critical?: string;
    slack?: string;
    conflict?: string;
    overdue?: string;
    cycle?: string;
    today?: string;
    previous?: string;
    next?: string;
    emptyHint?: string;
    open?: string;
    group?: string;
    newTask?: string;
  };
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('gantt');

const SCALES: GanttScale[] = ['day', 'week', 'month', 'quarter', 'year'];
const ROW_HEIGHT = 40;
const DEFAULT_MAX_HEIGHT = 560;
const MAX_TICKS = 1000;
/** Notion-like dependency routing: a 12px stub on both sides and 6px rounded corners. */
const CONNECTOR_GAP = 12;
const CONNECTOR_RADIUS = 6;
const BAR_HEIGHT = 28;

/** Approximate width of one day in pixels per scale, used until the body has been measured. */
const DAY_WIDTH: Record<GanttScale, number> = { day: 80, week: 24, month: 8, quarter: 2, year: 1 };

/** Formatting options of the bottom header row per scale; quarter labels are built by hand. */
const TICK_FORMAT: Record<GanttScale, Intl.DateTimeFormatOptions> = {
  // The day scale names the weekday (M, T, W…); its number stays in the today circle.
  day: { weekday: 'narrow' },
  week: { day: 'numeric' },
  month: { month: 'short' },
  quarter: {},
  year: { year: 'numeric' }
};

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

interface RoutePoint {
  x: number;
  y: number;
}

const roundCoordinate = (value: number) => Math.round(value * 100) / 100;

/**
 * Orthogonal polyline with rounded corners, used by the dependency connectors.
 * Straight runs between points, quadratic corners of at most `radius` pixels.
 */
function roundedPath(points: RoutePoint[], radius = CONNECTOR_RADIUS): string {
  const clean: RoutePoint[] = [];
  for (const point of points) {
    const last = clean[clean.length - 1];
    if (!last || Math.abs(last.x - point.x) > 0.01 || Math.abs(last.y - point.y) > 0.01) {
      clean.push(point);
    }
  }
  if (clean.length === 0) return '';
  const parts = [`M ${roundCoordinate(clean[0]!.x)} ${roundCoordinate(clean[0]!.y)}`];
  for (let index = 1; index < clean.length - 1; index += 1) {
    const previous = clean[index - 1]!;
    const current = clean[index]!;
    const next = clean[index + 1]!;
    const incoming = Math.hypot(current.x - previous.x, current.y - previous.y);
    const outgoing = Math.hypot(next.x - current.x, next.y - current.y);
    const corner = Math.min(radius, incoming / 2, outgoing / 2);
    if (corner < 0.01) {
      parts.push(`L ${roundCoordinate(current.x)} ${roundCoordinate(current.y)}`);
      continue;
    }
    parts.push(
      `L ${roundCoordinate(current.x + ((previous.x - current.x) / incoming) * corner)} ${
        roundCoordinate(current.y + ((previous.y - current.y) / incoming) * corner)
      }`
    );
    parts.push(
      `Q ${roundCoordinate(current.x)} ${roundCoordinate(current.y)} ${
        roundCoordinate(current.x + ((next.x - current.x) / outgoing) * corner)
      } ${roundCoordinate(current.y + ((next.y - current.y) / outgoing) * corner)}`
    );
  }
  const last = clean[clean.length - 1]!;
  parts.push(`L ${roundCoordinate(last.x)} ${roundCoordinate(last.y)}`);
  return parts.join(' ');
}

const TONE_TOKENS = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];

/** Per-task bar colour: a chart slot number, a semantic tone, a token name or any CSS colour. */
function barColor(tone: number | string | undefined): string | undefined {
  if (tone === undefined || tone === null || tone === '') return undefined;
  if (typeof tone === 'number') {
    return `var(--fkc-chart-${Math.max(1, Math.min(8, Math.round(tone)))})`;
  }
  if (tone.startsWith('--')) return `var(${tone})`;
  return TONE_TOKENS.includes(tone) ? `var(--fkc-color-${tone})` : tone;
}

/** Runs of consecutive matches, as percentages of the track width. */
function percentRuns(totalDays: number, matches: (offset: number) => boolean) {
  const runs: Array<{ start: number; width: number }> = [];
  let open: number | null = null;
  for (let offset = 0; offset <= totalDays; offset += 1) {
    if (offset < totalDays && matches(offset)) {
      if (open === null) open = offset;
    } else if (open !== null) {
      runs.push({
        start: (open / totalDays) * 100,
        width: ((offset - open) / totalDays) * 100
      });
      open = null;
    }
  }
  return runs;
}

interface GanttTick {
  date: string;
  span: number;
}

interface GanttRange {
  startDay: number;
  endDay: number;
  totalDays: number;
  ticks: GanttTick[];
}

function buildRange(dates: string[], scale: GanttScale, offset = 0): GanttRange | null {
  if (dates.length === 0) return null;
  let min = dates.reduce((a, b) => (a < b ? a : b));
  let max = dates.reduce((a, b) => (a > b ? a : b));

  // The previous/next controls move the whole window by one period before the edges are aligned.
  if (offset !== 0) {
    min = shiftISO(min, scale, offset);
    max = shiftISO(max, scale, offset);
  }

  let start = min;
  let end = max;
  if (scale === 'week') {
    start = startOfWeek(min, 1);
    end = addDays(startOfWeek(max, 1), 6);
  } else if (scale !== 'day') {
    start =
      scale === 'month'
        ? `${min.slice(0, 7)}-01`
        : scale === 'quarter'
          ? startOfQuarter(min)
          : `${min.slice(0, 4)}-01-01`;
    end =
      scale === 'month'
        ? addDays(addMonths(`${max.slice(0, 7)}-01`, 1), -1)
        : scale === 'quarter'
          ? addDays(addMonths(startOfQuarter(max), 3), -1)
          : `${max.slice(0, 4)}-12-31`;
  }

  const startDay = dayNumber(start)!;
  const endDay = dayNumber(end)!;
  const totalDays = Math.max(1, endDay - startDay + 1);
  const monthly = scale === 'month' || scale === 'quarter' || scale === 'year';
  const step = scale === 'week' ? 7 : scale === 'month' ? 1 : scale === 'quarter' ? 3 : scale === 'year' ? 12 : 1;
  const ticks: GanttTick[] = [];

  let cursor = start;
  while (dayNumber(cursor)! <= endDay && ticks.length < MAX_TICKS) {
    const next = monthly ? addMonths(cursor, step) : addDays(cursor, step);
    const offsetDays = dayNumber(cursor)!;
    const span = dayNumber(next)! - offsetDays;
    ticks.push({ date: cursor, span: Math.max(1, Math.min(span, endDay - offsetDays + 1)) });
    cursor = next;
  }

  return { startDay, endDay, totalDays, ticks };
}

function shiftISO(value: string, scale: GanttScale, amount: number): string {
  const months = scale === 'month' ? 1 : scale === 'quarter' ? 3 : scale === 'year' ? 12 : 0;
  return months
    ? addMonths(value, amount * months)
    : addDays(value, amount * (scale === 'week' ? 7 : 1));
}

type DragKind = 'move' | 'resize-start' | 'resize-end';

interface PointerDrag {
  type: DragKind;
  taskId: string;
  startX: number;
  width: number;
  units: number;
  startDay: number;
  endDay: number;
}

interface DraftDrag {
  anchor: number;
  start: number;
  end: number;
  row: number;
  /** False until the pointer actually leaves the anchor day; a click alone creates nothing. */
  moved: boolean;
}

const cssSize = (value: number | string) => (typeof value === 'number' ? `${value}px` : value);

/** Stable empty array so a missing collection does not create a new identity every render. */
const EMPTY_TASKS: GanttTask[] = [];

export const Gantt = forwardRef<HTMLDivElement, GanttProps>(function Gantt(inputProps, ref) {
  const props = useDefaults('Gantt', inputProps);
  const part = useParts<GanttPart>('gantt', props);
  const {
    items,
    scale,
    defaultScale = 'week',
    onScaleChange,
    filterBar,
    onTaskChange: onTaskChangeProp,
    onDependencyCreate: onDependencyCreateProp,
    onOpen,
    selected: selectedProp,
    defaultSelected,
    onSelect,
    filters,
    defaultFilters,
    onFiltersChange,
    readOnly = false,
    onCreate: onTaskCreateProp,
    label,
    locale,
    calendar,
    showCritical = false,
    showProgress = false,
    today,
    maxHeight = DEFAULT_MAX_HEIGHT,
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
  const allTasks = items ?? EMPTY_TASKS;
  const { config, texts: ctxTexts } = useForgeKC();
  const regional = config?.['regional'] as { locale?: string } | undefined;
  const localeTag = locale ?? regional?.locale ?? 'en';

  const onTaskChange = readOnly ? undefined : onTaskChangeProp;
  const onDependencyCreate = readOnly ? undefined : onDependencyCreateProp;
  const onCreate = readOnly ? undefined : onTaskCreateProp;

  const providedFields = filterBar?.props.fields;
  const filterFields = useMemo<FilterField[]>(() => {
    if (providedFields) return providedFields;
    const fields: FilterField[] = [{ id: 'name', label: 'Name', type: 'text', get: (task: GanttTask) => task.name }];
    const groups = [...new Set(allTasks.map((task) => task.group).filter((value): value is string => !!value))];
    if (groups.length > 0) {
      fields.push({ id: 'group', label: 'Group', type: 'select', options: groups.map((value) => ({ value, label: value })), get: (task: GanttTask) => task.group });
    }
    const people = [...new Set(allTasks.map((task) => task.assignee).filter((value): value is string => !!value))];
    if (people.length > 0) {
      fields.push({ id: 'assignee', label: 'Assignee', type: 'select', options: people.map((value) => ({ value, label: value })), get: (task: GanttTask) => task.assignee });
    }
    return fields;
  }, [allTasks, providedFields]);
  const filtersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<FilterState>(() => defaultFilters ?? { search: '', filters: [] });
  const filterState = filters ?? innerFilters;
  const commitFilters = (next: FilterState) => {
    if (!filtersControlled) setInnerFilters(next);
    onFiltersChange?.(next);
  };
  const tasks = useMemo(() => applyFilters(allTasks, filterFields, filterState), [allTasks, filterFields, filterState]);

  const [innerScale, setInnerScale] = useState<GanttScale>(defaultScale);
  const [selectedId, setSelectedId] = useSelectedId(selectedProp, defaultSelected, onSelect);
  const [viewOffset, setViewOffset] = useState(0);
  const [todayPulse, setTodayPulse] = useState(0);
  const [live, setLive] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; start: string; end: string } | null>(null);
  /** Drag previews are coalesced to one state update per animation frame. */
  const previewFrame = useRef<number | null>(null);
  const pendingPreview = useRef<{ id: string; start: string; end: string } | null>(null);
  const queuePreview = (next: { id: string; start: string; end: string } | null) => {
    pendingPreview.current = next;
    if (previewFrame.current !== null) return;
    previewFrame.current = requestAnimationFrame(() => {
      previewFrame.current = null;
      setPreview(pendingPreview.current);
    });
  };
  const cancelPreviewFrame = () => {
    if (previewFrame.current !== null) {
      cancelAnimationFrame(previewFrame.current);
      previewFrame.current = null;
    }
  };
  const [draft, setDraft] = useState<{ start: number; end: number; row: number } | null>(null);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [linkPoint, setLinkPoint] = useState<{ x: number; y: number } | null>(null);
  /** Keyboard-accessible dependency target chosen in the details popover. */
  const [linkTarget, setLinkTarget] = useState<string | null>(null);
  /** The body of the drawing in CSS pixels; the dependency SVG uses it as its viewBox. */
  const [chartSize, setChartSize] = useState({ width: 0, height: 0 });

  const currentScale = scale ?? innerScale;
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  /** Visible centre day captured before a scale change, restored once that scale is drawn. */
  const pendingCenterRef = useRef<{ scale: GanttScale; day: number } | null>(null);
  const pendingTodayRef = useRef(false);
  /** Task ids before a "+ New" click, so the row it adds can take focus. */
  const pendingNewRef = useRef<Set<string> | null>(null);
  const dragRef = useRef<PointerDrag | null>(null);
  const draftRef = useRef<DraftDrag | null>(null);
  const linkRef = useRef<string | null>(null);
  const sessionRef = useRef<DragSession<PointerDrag, object> | null>(null);
  const pointRef = useRef({ x: 0, y: 0 });
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Gantt', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  /** One marker id per chart, so several Gantts on a page cannot share an arrowhead. */
  const arrowId = `fkc-gantt-arrow-${useId().replace(/:/g, '')}`;

  const realToday = useMemo(() => currentISODate(), []);
  const todayISO = today ?? realToday;

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key as keyof NonNullable<GanttProps['texts']>] ??
    ctxTexts?.[`gantt.${key}`] ??
    DEFAULT_TEXTS[key];

  /** An icon with its words: a state is never told by the icon or the colour alone. */
  const flag = (name: string, color: string, text: string) => (
    <span className="fkc-gantt__flag">
      <Icon name={name} size="sm" color={color} />
      {text}
    </span>
  );

  const resolvedLabel = label ?? textOf('label');
  const maxHeightValue = cssSize(maxHeight);

  /** Valid task dates and whether the plan spans more than one year (T702). Today always sits inside the span. */
  const { dates, showYear } = useMemo(() => {
    const list = tasks.flatMap((task) => [task.start, task.end]).filter(isValidISODate);
    const firstYear = parseISODate(list[0] ?? '')?.year;
    const showYear = list.some((value) => parseISODate(value)?.year !== firstYear);
    const span = [...list];
    if (list.length > 0 && isValidISODate(todayISO)) {
      const base = buildRange(list, currentScale);
      const day = dayNumber(todayISO);
      if (base && day !== null && (day < base.startDay || day > base.endDay)) {
        // Room on both sides of a distant today, so centring it cannot hit the scroll limit.
        const pad = Math.max(14, Math.ceil(720 / DAY_WIDTH[currentScale]));
        span.push(addDays(todayISO, -pad), addDays(todayISO, pad));
      }
      span.push(todayISO);
    }
    return { dates: span, showYear };
  }, [tasks, todayISO, currentScale]);
  const range = useMemo(
    () => buildRange(dates, currentScale, viewOffset),
    [dates, currentScale, viewOffset]
  );

  /** Pixels per day, measured when possible so labels and drags use the real width. */
  const dayWidth = useMemo(() => {
    if (!range) return 0;
    return chartSize.width > 0
      ? chartSize.width / range.totalDays
      : DAY_WIDTH[currentScale];
  }, [chartSize.width, range, currentScale]);

  /** The tasks drawn right now; during a drag the preview dates replace the stored ones. */
  const displayTasks = useMemo(
    () =>
      preview === null
        ? tasks
        : tasks.map((task) =>
            task.id === preview.id ? { ...task, start: preview.start, end: preview.end } : task
          ),
    [tasks, preview]
  );

  /**
   * Dependency connectors: leave the predecessor, travel in the row gaps and enter the successor
   * from 12px before its left edge. The vertical corridor is picked so it never crosses a bar.
   */
  const connectors = useMemo(() => {
    if (!range) return [];
    const width = chartSize.width;
    const rowHeight = tasks.length > 0 && chartSize.height > 0 ? chartSize.height / tasks.length : ROW_HEIGHT;
    const indexById = new Map(displayTasks.map((task, index) => [task.id, index]));
    const output: Array<{ key: string; d: string; from: string; to: string; points: string }> = [];
    const xOf = (day: number) =>
      (clampPercent(((day - range.startDay) / range.totalDays) * 100) / 100) * width;

    /** Bar rectangles, used only to keep the vertical part of a connector out of the bars. */
    const boxes = displayTasks.map((task, index) => {
      const startDay = dayNumber(task.start);
      const endDay = dayNumber(task.end);
      if (startDay === null || endDay === null || endDay < startDay) return null;
      const left = xOf(startDay);
      const right = xOf(endDay + 1);
      const top = (index + 0.5) * rowHeight - BAR_HEIGHT / 2;
      return {
        x1: Math.min(left, right),
        x2: Math.max(left, right),
        y1: top,
        y2: top + BAR_HEIGHT
      };
    });

    const freeCorridor = (x: number, from: number, to: number) => {
      const top = Math.min(from, to);
      const bottom = Math.max(from, to);
      if (bottom - top < 0.01) return true;
      return !boxes.some(
        (box) =>
          box !== null &&
          box.x1 + 0.01 < x &&
          x < box.x2 - 0.01 &&
          box.y1 + 0.01 < bottom &&
          top < box.y2 - 0.01
      );
    };

    displayTasks.forEach((task, index) => {
      for (const dependencyId of task.dependsOn ?? []) {
        const predecessorIndex = indexById.get(dependencyId);
        if (predecessorIndex === undefined || predecessorIndex === index) continue;
        const predecessor = displayTasks[predecessorIndex]!;
        const predecessorEnd = dayNumber(predecessor.end);
        const taskStart = dayNumber(task.start);
        if (predecessorEnd === null || taskStart === null) continue;

        const xEdge = xOf(predecessorEnd + 1);
        const xTarget = xOf(taskStart);
        const xStart = xEdge + CONNECTOR_GAP;
        const xApproach = xTarget - CONNECTOR_GAP;
        const yFrom = (predecessorIndex + 0.5) * rowHeight;
        const yTo = (index + 0.5) * rowHeight;
        // Horizontal runs happen on the line between rows, never across a bar area.
        const gapFrom = index > predecessorIndex ? (predecessorIndex + 1) * rowHeight : predecessorIndex * rowHeight;
        const gapTo = index > predecessorIndex ? index * rowHeight : (index + 1) * rowHeight;

        // Prefer the stub right after the predecessor; fall back to another gap-free corridor.
        const candidates = [xStart, xApproach];
        for (const box of boxes) {
          if (!box) continue;
          candidates.push(box.x1 - CONNECTOR_GAP, box.x2 + CONNECTOR_GAP);
        }
        const seen = new Set<number>();
        let corridor = xStart;
        let best = Number.POSITIVE_INFINITY;
        for (const candidate of candidates) {
          const x = roundCoordinate(candidate);
          if (!Number.isFinite(x) || seen.has(x)) continue;
          seen.add(x);
          if (x < -CONNECTOR_GAP || (width > 0 && x > width + CONNECTOR_GAP)) continue;
          if (!freeCorridor(x, gapFrom, gapTo)) continue;
          const cost = Math.abs(x - xStart) + Math.abs(x - xApproach);
          if (cost < best - 0.01) {
            best = cost;
            corridor = x;
          }
        }

        const points: RoutePoint[] = [
          { x: xEdge, y: yFrom },
          { x: xStart, y: yFrom },
          { x: xStart, y: gapFrom },
          { x: corridor, y: gapFrom },
          { x: corridor, y: gapTo },
          { x: xApproach, y: gapTo },
          { x: xApproach, y: yTo },
          { x: xTarget, y: yTo }
        ];
        output.push({
          key: `${task.id}-${dependencyId}`,
          from: dependencyId,
          to: task.id,
          d: roundedPath(points),
          points: points
            .map((point) => `${roundCoordinate(point.x)},${roundCoordinate(point.y)}`)
            .join(' ')
        });
      }
    });

    return output;
  }, [displayTasks, tasks.length, range, chartSize]);

  /** Temporary cubic curve from the source bar's right edge to the pointer while linking. */
  const linkPath = useMemo(() => {
    if (!linkFrom || !linkPoint || !range) return null;
    const index = displayTasks.findIndex((task) => task.id === linkFrom);
    const task = displayTasks[index];
    const endDay = task ? dayNumber(task.end) : null;
    if (!task || endDay === null) return null;
    const width = chartSize.width || 1;
    const rowHeight =
      tasks.length > 0 && chartSize.height > 0 ? chartSize.height / tasks.length : ROW_HEIGHT;
    const x1 =
      (clampPercent(((endDay + 1 - range.startDay) / range.totalDays) * 100) / 100) * width;
    const y1 = (index + 0.5) * rowHeight;
    const x2 = linkPoint.x;
    const y2 = linkPoint.y;
    const curve = Math.max(24, Math.abs(x2 - x1) / 2);
    return `M ${roundCoordinate(x1)} ${roundCoordinate(y1)} C ${roundCoordinate(x1 + curve)} ${roundCoordinate(y1)}, ${roundCoordinate(x2 - curve)} ${roundCoordinate(y2)}, ${roundCoordinate(x2)} ${roundCoordinate(y2)}`;
  }, [linkFrom, linkPoint, range, displayTasks, tasks.length, chartSize]);

  const schedule = useMemo(() => (showCritical ? computeSchedule(tasks, calendar) : null), [showCritical, tasks, calendar]);

  /** Runs of non-working days inside the range, as percentages of the track (day and week scales only). */
  const offRuns = useMemo(() => {
    if (!range || !calendar || (currentScale !== 'day' && currentScale !== 'week')) return [];
    return percentRuns(range.totalDays, (offset) => !isWorkingDay(isoOf(range.startDay + offset), calendar));
  }, [range, calendar, currentScale]);

  /** Top header row: one cell per month (day, week, month, quarter) or per decade (year). */
  const groups = useMemo(() => {
    if (!range) return [];
    const byMonth = currentScale === 'day' || currentScale === 'week';
    const output: Array<{ key: string; label: string; span: number }> = [];
    for (const tick of range.ticks) {
      const parsed = parseISODate(tick.date)!;
      const decade = Math.floor(parsed.year / 10) * 10;
      const key =
        currentScale === 'year'
          ? String(decade)
          : byMonth
            ? `${parsed.year}-${parsed.month}`
            : String(parsed.year);
      const label =
        currentScale === 'year'
          ? `${decade}s`
          : byMonth
            ? formatISODateIntl(tick.date, {
                locale: localeTag,
                month: 'long',
                year: 'numeric'
              })
            : String(parsed.year);
      const last = output[output.length - 1];
      if (last && last.key === key) last.span += tick.span;
      else output.push({ key, label, span: tick.span });
    }
    return output;
  }, [range, currentScale, localeTag]);

  /**
   * Saturdays and Sundays are shaded on the day and week scales, whether or not a calendar was given.
   * A non-working weekend is already shaded by `offRuns`, so only shade weekends the calendar keeps
   * working: two layers would make those days darker than the other non-working days.
   */
  const weekendRuns = useMemo(() => {
    if (!range || (currentScale !== 'day' && currentScale !== 'week')) return [];
    return percentRuns(range.totalDays, (offset) => {
      const iso = isoOf(range.startDay + offset);
      const weekday = weekdayIndex(iso, 0);
      return (weekday === 0 || weekday === 6) && (!calendar || isWorkingDay(iso, calendar));
    });
  }, [range, currentScale, calendar]);

  /** Percentage position of the today line, or null when today is outside the drawn range. */
  const todayPosition = useMemo(() => {
    if (!range) return null;
    const day = dayNumber(todayISO);
    if (day === null || day < range.startDay || day > range.endDay) return null;
    return ((day - range.startDay + 0.5) / range.totalDays) * 100;
  }, [range, todayISO]);
  const todayDay = parseISODate(todayISO)?.day ?? null;

  const progressOf = (task: GanttTask) => Math.round(clampPercent(task.progress ?? 0));
  /** A task is overdue when its inclusive end is before today and it is not complete. */
  const isOverdue = (task: GanttTask) =>
    isOverdueISO(task.end, todayISO) && progressOf(task) < 100;

  /** Compact table date ("Nov 2"), with the year only for a multi-year plan or when full is set. */
  const formatDay = (value: string, full = false) =>
    isValidISODate(value)
      ? formatISODateIntl(value, {
          locale: localeTag,
          day: 'numeric',
          month: 'short',
          year: full || showYear ? 'numeric' : undefined
        })
      : value;

  /** Full date, used by titles and announcements regardless of the project's year span. */
  const formatFullDay = (value: string) => formatDay(value, true);

  /** "Nov 2 → 6" inside one month, "Nov 2 → Dec 4" across months, like Notion. */
  const dateRangeText = (task: GanttTask) => {
    const start = parseISODate(task.start);
    const end = parseISODate(task.end);
    if (!start || !end) return `${task.start} → ${task.end}`;
    const endLabel = start.year === end.year && start.month === end.month ? String(end.day) : formatDay(task.end);
    return `${formatDay(task.start)} → ${endLabel}`;
  };

  const dateRangeTitle = (task: GanttTask) => `${formatFullDay(task.start)} → ${formatFullDay(task.end)}`;

  const announce = (key: 'moved' | 'resized', task: GanttTask, start: string, end: string) => {
    setLive(fillTemplate(textOf(key), { name: task.name, start: formatFullDay(start), end: formatFullDay(end) }));
  };

  /** A shifted date must land on a working day: roll in the direction of the drag/key press. */
  const snapWorking = (value: string, direction: number) => {
    if (!calendar || isWorkingDay(value, calendar)) return value;
    let day = value;
    while (!isWorkingDay(day, calendar)) day = addDays(day, direction < 0 ? -1 : 1);
    return day;
  };

  const shiftDate = (value: string, scale: GanttScale, amount: number) =>
    snapWorking(shiftISO(value, scale, amount), amount);

  const changeTask = (
    task: GanttTask,
    start: string,
    end: string,
    key: 'moved' | 'resized',
    dependencies?: string[]
  ) => {
    if (compareISODate(end, start) < 0) {
      setLive(textOf('rejected'));
      return;
    }
    if (!onTaskChange) return; // nothing changed: do not announce a move that did not happen
    if (dependencies) onTaskChange(task.id, start, end, dependencies);
    else onTaskChange(task.id, start, end);
    announce(key, task, start, end);
  };

  /** Pointer drags snap to whole days and share the same onTaskChange path as the keyboard. */
  const moveDays = (task: GanttTask, amount: number) => {
    const start = shiftDate(task.start, 'day', amount);
    const from = dayNumber(task.start);
    const to = dayNumber(task.end);
    // Preserve the duration: snapping the end independently would stretch a task across a weekend.
    const end = from !== null && to !== null ? isoOf((dayNumber(start) ?? from) + (to - from)) : task.end;
    changeTask(task, start, end, 'moved');
  };

  const resizeEndDays = (task: GanttTask, amount: number) =>
    changeTask(task, task.start, shiftDate(task.end, 'day', amount), 'resized');

  const resizeStartDays = (task: GanttTask, amount: number) =>
    changeTask(task, shiftDate(task.start, 'day', amount), task.end, 'resized');

  /** A focused bar: Enter or Space opens its details, arrows move it, Up/Down/Home/End walk the bars. */
  const handleBarKeyDown = (event: ReactKeyboardEvent<HTMLElement>, task: GanttTask) => {
    const key = event.key;
    if (event.target !== event.currentTarget) return;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      event.currentTarget.click();
      return;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      const bars = [
        ...(rootRef.current?.querySelectorAll<HTMLElement>('.fkc-gantt__bar[data-fkc-task]') ?? [])
      ];
      const current = bars.indexOf(event.currentTarget);
      const next =
        key === 'Home' ? 0 : key === 'End' ? bars.length - 1 : current + (key === 'ArrowDown' ? 1 : -1);
      const target = bars[Math.max(0, Math.min(bars.length - 1, next))];
      if (target && target !== event.currentTarget) {
        event.preventDefault();
        target.focus();
      }
      return;
    }
    if ((key !== 'ArrowLeft' && key !== 'ArrowRight') || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    const rtl = isRtl(event.currentTarget);
    const forward = key === 'ArrowRight' ? !rtl : rtl;
    const amount = forward ? 1 : -1;
    if (event.altKey) resizeStartDays(task, amount);
    else if (event.shiftKey) resizeEndDays(task, amount);
    else moveDays(task, amount);
  };

  const getSession = (): DragSession<PointerDrag, object> => {
    if (!sessionRef.current) {
      const timeline = {};
      sessionRef.current = createDragSession<PointerDrag, object>({
        threshold: 3,
        targets: () => [timeline],
        targetAt: () => timeline,
        onDrop: (drag) => {
          if (drag.width <= 0) return;
          const amount = Math.round(((pointRef.current.x - drag.startX) / drag.width) * drag.units);
          const task = latest.current.tasks.find((candidate) => candidate.id === drag.taskId);
          if (!task) return;
          if (drag.type === 'move') {
            if (amount !== 0) latest.current.move(task, amount);
            return;
          }
          // A resize cannot cross the opposite edge.
          const smallest = drag.startDay - drag.endDay;
          const largest = drag.endDay - drag.startDay;
          const safe =
            drag.type === 'resize-end'
              ? Math.max(amount, smallest)
              : Math.min(amount, largest);
          if (safe === 0) return;
          if (drag.type === 'resize-end') latest.current.resizeEnd(task, safe);
          else latest.current.resizeStart(task, safe);
        },
        announce: (event) => {
          if (event.type === 'pickup') setDraggingId(event.item.taskId);
        }
      });
    }
    return sessionRef.current;
  };

  const latest = useRef<{
    tasks: GanttTask[];
    move: typeof moveDays;
    resizeEnd: typeof resizeEndDays;
    resizeStart: typeof resizeStartDays;
  }>(null!);
  latest.current = { tasks, move: moveDays, resizeEnd: resizeEndDays, resizeStart: resizeStartDays };

  useEffect(
    () => () => {
      sessionRef.current?.destroy();
      sessionRef.current = null;
      cancelPreviewFrame();
    },
    []
  );

  /** Measure the drawing in pixels, so connectors and labels use the real scale. */
  useIsomorphicLayoutEffect(() => {
    const element = bodyRef.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      setChartSize((current) =>
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height }
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [tasks.length, currentScale]);

  /** Restore the date that was centred before a scale change, now that the new layout exists. */
  useIsomorphicLayoutEffect(() => {
    const pending = pendingCenterRef.current;
    if (!pending || pending.scale !== currentScale) return;
    pendingCenterRef.current = null;
    const scroller = scrollRef.current;
    if (!scroller || !range) return;
    const ratio = clamp((pending.day - range.startDay + 0.5) / range.totalDays, 0, 1);
    const target = Math.max(0, ratio * scroller.scrollWidth - scroller.clientWidth / 2);
    if (typeof scroller.scrollTo === 'function') {
      scroller.scrollTo({ left: target, behavior: 'auto' });
    } else {
      scroller.scrollLeft = target;
    }
  }, [currentScale, range]);

  /** Today scrolls after the window has been reset, so it centres the real today date. */
  useIsomorphicLayoutEffect(() => {
    if (!pendingTodayRef.current) return;
    pendingTodayRef.current = false;
    const scroller = scrollRef.current;
    const day = dayNumber(todayISO);
    if (!scroller || !range || day === null) return;
    const ratio = clamp((day - range.startDay + 0.5) / range.totalDays, 0, 1);
    const target = Math.max(0, ratio * scroller.scrollWidth - scroller.clientWidth / 2);
    const reduceMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (typeof scroller.scrollTo === 'function') {
      scroller.scrollTo({ left: target, behavior: reduceMotion ? 'auto' : 'smooth' });
    } else {
      scroller.scrollLeft = target;
    }
  }, [todayPulse, range, todayISO]);

  const trackPoint = (event: { clientX: number; clientY: number }) => {
    pointRef.current = { x: event.clientX, y: event.clientY };
  };

  const previewDates = (drag: PointerDrag, amount: number) => {
    let start = drag.startDay;
    let end = drag.endDay;
    if (drag.type === 'move') {
      start += amount;
      end += amount;
    } else if (drag.type === 'resize-start') {
      start = Math.min(start + amount, end);
    } else {
      end = Math.max(end + amount, start);
    }
    return { start: snapWorking(isoOf(start), amount), end: snapWorking(isoOf(end), amount) };
  };

  const beginDrag = (
    event: ReactPointerEvent<HTMLElement>,
    task: GanttTask,
    type: DragKind
  ) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    dragMovedRef.current = false;
    const startDay = dayNumber(task.start);
    const endDay = dayNumber(task.end);
    if (startDay === null || endDay === null || !range) return;
    const drag: PointerDrag = {
      type,
      taskId: task.id,
      startX: event.clientX,
      width: trackRef.current?.getBoundingClientRect().width ?? 0,
      units: range.totalDays,
      startDay,
      endDay
    };
    dragRef.current = drag;
    trackPoint(event);
    capturePointer(event.currentTarget, event.pointerId);
    getSession().pointerDown(drag, pointRef.current);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    trackPoint(event);
    const dx = event.clientX - drag.startX;
    if (drag.width > 0 && Math.abs(dx) >= 3) {
      if (!dragMovedRef.current) {
        dragMovedRef.current = true;
        setSelectedId(null);
      }
      const amount = Math.round((dx / drag.width) * drag.units);
      queuePreview({ id: drag.taskId, ...previewDates(drag, amount) });
    } else {
      queuePreview(null);
    }
    getSession().pointerMove(pointRef.current);
  };

  // A cancelled gesture (capture lost, touch interrupted) must not leave a stale drag for the next pointerup.
  const cancelDrag = () => {
    if (dragRef.current) getSession().pointerCancel();
    dragRef.current = null;
    setDraggingId(null);
    cancelPreviewFrame();
    setPreview(null);
  };

  const finishDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    trackPoint(event);
    releasePointer(event.currentTarget, event.pointerId);
    getSession().pointerUp(pointRef.current);
    setDraggingId(null);
    cancelPreviewFrame();
    setPreview(null);
    // The click that follows a real drag is swallowed once; a plain press-and-release is a click.
    if (dragMovedRef.current) setTimeout(() => (dragMovedRef.current = false), 0);
  };

  /** Pointer handlers every bar and resize handle shares. */
  const dragProps = {
    onPointerMove: moveDrag,
    onPointerUp: finishDrag,
    onPointerCancel: cancelDrag
  };

  /** Drag the round dot on a bar's right edge onto another bar to add a dependency. */
  const linkPointAt = (event: { clientX: number; clientY: number }) => {
    const rect = bodyRef.current?.getBoundingClientRect();
    setLinkPoint({
      x: event.clientX - (rect?.left ?? 0),
      y: event.clientY - (rect?.top ?? 0)
    });
  };

  const beginLink = (event: ReactPointerEvent<HTMLElement>, task: GanttTask) => {
    if ((!onTaskChange && !onDependencyCreate) || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    linkRef.current = task.id;
    setLinkFrom(task.id);
    linkPointAt(event);
    capturePointer(event.currentTarget, event.pointerId);
  };

  const moveLink = (event: ReactPointerEvent<HTMLElement>) => {
    if (!linkRef.current) return;
    linkPointAt(event);
  };

  const finishLink = (event: ReactPointerEvent<HTMLElement>) => {
    const from = linkRef.current;
    linkRef.current = null;
    setLinkFrom(null);
    setLinkPoint(null);
    if (!from || (!onTaskChange && !onDependencyCreate)) return;
    const node =
      typeof document.elementFromPoint === 'function'
        ? document.elementFromPoint(event.clientX, event.clientY)
        : null;
    const hovered = node?.closest?.('.fkc-gantt__bar[data-fkc-task]') as HTMLElement | null;
    let targetId = hovered?.dataset.fkcTask;
    if (!targetId) {
      // The splitter handle or a tooltip can sit over the bar while dragging. Fall back to the
      // bar rectangles so the link still lands on the task the pointer is actually over.
      for (const bar of document.querySelectorAll<HTMLElement>('.fkc-gantt__bar[data-fkc-task]')) {
        const rect = bar.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom
        ) {
          targetId = bar.dataset.fkcTask;
          break;
        }
      }
    }
    if (!targetId || targetId === from) return;
    const target = tasks.find((task) => task.id === targetId);
    if (!target) return;
    if (onDependencyCreate) {
      onDependencyCreate({ from, to: target.id });
    } else {
      const dependencies = target.dependsOn ?? [];
      if (dependencies.includes(from)) return;
      onTaskChange?.(target.id, target.start, target.end, [...dependencies, from]);
    }
    const source = tasks.find((task) => task.id === from);
    if (source) {
      setLive(
        fillTemplate(textOf('linked'), { name: source.name, dependency: target.name })
      );
    }
  };

  const cancelLink = () => {
    linkRef.current = null;
    setLinkFrom(null);
    setLinkPoint(null);
  };

  /** Drag on empty canvas to draw a draft bar and create a task with those dates. */
  const beginDraft = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!onCreate || !range || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('.fkc-gantt__bar')) return;
    const rect = bodyRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const perDay = rect.width / range.totalDays;
    const anchor = clamp(Math.floor((event.clientX - rect.left) / perDay), 0, range.totalDays - 1);
    const row = clamp(Math.floor((event.clientY - rect.top) / ROW_HEIGHT), 0, Math.max(0, tasks.length - 1));
    draftRef.current = { anchor, start: anchor, end: anchor, row, moved: false };
    setDraft({ start: anchor, end: anchor, row });
    capturePointer(event.currentTarget, event.pointerId);
  };

  const moveDraft = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = draftRef.current;
    if (!active || !range) return;
    const rect = bodyRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const perDay = rect.width / range.totalDays;
    const offset = clamp(Math.floor((event.clientX - rect.left) / perDay), 0, range.totalDays - 1);
    active.start = Math.min(active.anchor, offset);
    active.end = Math.max(active.anchor, offset);
    if (offset !== active.anchor) active.moved = true;
    setDraft({ start: active.start, end: active.end, row: active.row });
  };

  const finishDraft = (event: ReactPointerEvent<HTMLDivElement>) => {
    const active = draftRef.current;
    draftRef.current = null;
    setDraft(null);
    releasePointer(event.currentTarget, event.pointerId);
    if (!active || !range || !onCreate) return;
    // A click without dragging is not a request to create a one-day task.
    if (!active.moved) return;
    onCreate({
      start: isoOf(range.startDay + active.start),
      end: isoOf(range.startDay + active.end)
    });
  };

  const cancelDraft = () => {
    draftRef.current = null;
    setDraft(null);
  };

  /** The click that ends a drag must not also open the details. */
  const dragMovedRef = useRef(false);
  const toggleSelected = (id: string, next: boolean) => {
    if (next && dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    setSelectedId(next ? id : null);
  };

  /** Everything the old table showed, read from the popover of the selected bar. */
  const taskDetails = (task: GanttTask) => {
    const info = schedule?.tasks.get(task.id);
    const critical = Boolean(showCritical && info?.critical);
    const overdue = isOverdue(task);
    const days = Math.max(1, (dayNumber(task.end) ?? 0) - (dayNumber(task.start) ?? 0) + 1);
    const rows: Array<[string, string]> = [
      [
        textOf('dates'),
        `${dateRangeTitle(task)} · ${fillTemplate(textOf('duration'), { count: String(days) })}`
      ]
    ];
    if (task.group) rows.unshift([textOf('group'), task.group]);
    if (task.assignee) rows.push([textOf('assignee'), task.assignee]);
    if (task.progress !== undefined) {
      rows.push([textOf('progress'), fillTemplate(textOf('percent'), { value: String(progressOf(task)) })]);
    }
    if ((task.dependsOn ?? []).length > 0) rows.push([textOf('dependsOn'), dependsOnText(task)]);
    if (info?.slack !== undefined) rows.push([textOf('slack'), String(info.slack)]);
    const close = () => {
      setLinkTarget(null);
      setSelectedId(null);
    };
    return (
      <div className="fkc-gantt__detail">
        <dl className="fkc-gantt__facts">
          {rows.map(([term, value]) => (
            <div key={term} className="fkc-gantt__fact">
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {critical || info?.conflict || overdue ? (
          <ul className="fkc-gantt__flags">
            {critical ? <li>{flag('star', '--fkc-color-text', textOf('critical'))}</li> : null}
            {info?.conflict ? <li>{flag('alert', '--fkc-color-danger', textOf('conflict'))}</li> : null}
            {overdue ? <li>{flag('clock', '--fkc-color-danger', textOf('overdue'))}</li> : null}
          </ul>
        ) : null}
        {onDependencyCreate && tasks.length > 1 ? (
          <div className="fkc-gantt__link">
            <Select
              size="sm"
              label={textOf('linkTo')}
              options={tasks
                .filter((candidate) => candidate.id !== task.id)
                .map((candidate) => ({ value: candidate.id, label: candidate.name }))}
              value={linkTarget ?? undefined}
              onChange={(value) => setLinkTarget(value ?? null)}
            />
            <Button
              size="sm"
              disabled={!linkTarget}
              onClick={() => {
                if (!linkTarget) return;
                const dependency = tasks.find((candidate) => candidate.id === linkTarget);
                onDependencyCreate({ from: task.id, to: linkTarget });
                setLive(
                  fillTemplate(textOf('linked'), {
                    name: task.name,
                    dependency: dependency?.name ?? linkTarget
                  })
                );
                setLinkTarget(null);
              }}
            >
              {textOf('link')}
            </Button>
          </div>
        ) : null}
        {task.href ? (
          <Button asChild size="sm" className="fkc-gantt__open">
            <SafeLink href={task.href} onClick={close}>
              {textOf('open')}
            </SafeLink>
          </Button>
        ) : onOpen ? (
          <Button
            size="sm"
            className="fkc-gantt__open"
            onClick={() => {
              close();
              onOpen(task.id);
            }}
          >
            {textOf('open')}
          </Button>
        ) : null}
      </div>
    );
  };

  const dependsOnText = (task: GanttTask) => {
    const names = (task.dependsOn ?? [])
      .map((id) => tasks.find((candidate) => candidate.id === id)?.name)
      .filter((name): name is string => Boolean(name));
    return names.length > 0 ? names.join(', ') : textOf('none');
  };

  const handleScale = (next: GanttScale) => {
    if (next === currentScale) return;
    // Keep the date in the middle of the viewport, even though a day is a different width per scale.
    const scroller = scrollRef.current;
    if (scroller && range) {
      const ratio =
        scroller.scrollWidth > 0
          ? (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth
          : 0;
      pendingCenterRef.current = {
        scale: next,
        day: range.startDay + Math.round(ratio * range.totalDays)
      };
    }
    if (scale === undefined) setInnerScale(next);
    setViewOffset(0);
    onScaleChange?.(next);
  };

  /** Asks for a task and remembers the ids so the added bar can take focus. */
  const createTask = (draft?: { start: string; end: string }) => {
    if (!onCreate) return;
    pendingNewRef.current = new Set(tasks.map((task) => task.id));
    if (draft) onCreate(draft);
    else onCreate();
  };

  useEffect(() => {
    const known = pendingNewRef.current;
    if (!known) return;
    const added = tasks.find((task) => !known.has(task.id));
    if (!added) return;
    pendingNewRef.current = null;
    rootRef.current
      ?.querySelector<HTMLElement>(`.fkc-gantt__bar[data-fkc-task="${CSS.escape(added.id)}"]`)
      ?.focus();
  }, [tasks]);

  /** Brings today back to the middle of the scroller, then redraws the unshifted window. */
  const scrollToToday = () => {
    setViewOffset(0);
    pendingTodayRef.current = true;
    setTodayPulse((value) => value + 1);
  };

  useGanttShortcuts({ today: scrollToToday, scale: handleScale, current: currentScale });

  const shiftView = (direction: -1 | 1) => setViewOffset((offset) => offset + direction);

  /** Bottom header row: day numbers, week starts, month names, quarters or years. */
  const tickLabel = (date: string) => {
    if (currentScale === 'quarter') {
      const parsed = parseISODate(date)!;
      return `Q${Math.floor((parsed.month - 1) / 3) + 1}`;
    }
    return formatISODateIntl(date, { locale: localeTag, ...TICK_FORMAT[currentScale] });
  };

  /** The tooltip of a dragged bar: "Nov 2 → Nov 6 · 5 days". */
  const previewText = (start: string, end: string) => {
    const days = (dayNumber(end) ?? 0) - (dayNumber(start) ?? 0) + 1;
    return `${formatDay(start)} → ${formatDay(end)} · ${fillTemplate(textOf('duration'), {
      count: String(Math.max(1, days))
    })}`;
  };

  /** Only dim the other connectors when the hovered bar really has something to highlight. */
  const connectorFocus =
    hoveredId !== null &&
    connectors.some((connector) => connector.from === hoveredId || connector.to === hoveredId);

  return withTooltip(
    <div
      {...rest}
      ref={setRootRef}
      {...part('root', {
        style: {
          '--fkc-gantt-rows': tasks.length,
          '--fkc-gantt-max-height': maxHeightValue,
          ...colorStyle('gantt', color, background)
        } as CSSProperties
      })}
      role="region"
      aria-label={resolvedLabel}
      data-fkc-scale={currentScale}
      data-fkc-linking={linkFrom ? '' : undefined}
      data-fkc-connector-focus={connectorFocus ? '' : undefined}
    >
      <div {...part('toolbar')}>
        <span className="fkc-gantt__title" title={resolvedLabel}>
          {resolvedLabel}
        </span>
        <div className="fkc-gantt__actions">
          <button
            type="button"
            className="fkc-gantt__tool fkc-gantt__today-button"
            onClick={scrollToToday}
          >
            {textOf('today')}
          </button>
          <div className="fkc-gantt__nav">
            <button
              type="button"
              className="fkc-gantt__tool fkc-gantt__icon-button"
              aria-label={textOf('previous')}
              title={textOf('previous')}
              onClick={() => shiftView(-1)}
            >
              <Icon name="chevron-left" size="sm" />
            </button>
            <button
              type="button"
              className="fkc-gantt__tool fkc-gantt__icon-button"
              aria-label={textOf('next')}
              title={textOf('next')}
              onClick={() => shiftView(1)}
            >
              <Icon name="chevron-right" size="sm" />
            </button>
          </div>
          <div className="fkc-gantt__scales">
            <DropdownMenu
              label={textOf('scale')}
              items={SCALES.map((option) => ({
                id: option,
                type: 'radio' as const,
                label: textOf(option),
                checked: option === currentScale,
                onChange: () => handleScale(option)
              }))}
              trigger={
                <button
                  type="button"
                  className="fkc-gantt__tool fkc-gantt__scale"
                  aria-label={`${textOf('scale')}: ${textOf(currentScale)}`}
                >
                  {textOf(currentScale)}
                  <Icon name="chevron-down" size="sm" />
                </button>
              }
            />
          </div>
        </div>
      </div>

      {filterBar ? (
        <div className="fkc-gantt__filter-bar">
          {cloneElement(filterBar, { value: filterState, onChange: commitFilters, count: tasks.length })}
        </div>
      ) : null}

      <div className="fkc-gantt__layout">
        <div className="fkc-gantt__timeline">
          {range ? (
            <div
              className="fkc-gantt__scroll"
              ref={scrollRef}
            >
              <div
                ref={trackRef}
                className="fkc-gantt__track"
                style={
                  {
                    '--fkc-gantt-units': range.totalDays,
                    '--fkc-gantt-rows': tasks.length
                  } as CSSProperties
                }
              >
                <div className="fkc-gantt__header" aria-hidden="true">
                  <div
                    className="fkc-gantt__groups fkc-gantt__header-row"
                    data-fkc-header="groups"
                  >
                    {groups.map((group) => (
                      <span
                        key={group.key}
                        className="fkc-gantt__group"
                        style={{ '--fkc-gantt-span': group.span } as CSSProperties}
                      >
                        {group.label}
                      </span>
                    ))}
                  </div>
                  <div
                    className="fkc-gantt__ticks fkc-gantt__header-row"
                    data-fkc-header="units"
                  >
                    {range.ticks.map((tick) => {
                      const weekday = currentScale === 'day' ? weekdayIndex(tick.date, 0) : null;
                      return (
                        <span
                          key={tick.date}
                          className="fkc-gantt__tick"
                          data-fkc-weekend={weekday === 0 || weekday === 6 ? '' : undefined}
                          data-fkc-today={tick.date === todayISO ? '' : undefined}
                          style={{ '--fkc-gantt-span': tick.span } as CSSProperties}
                        >
                          {tickLabel(tick.date)}
                        </span>
                      );
                    })}
                  </div>
                  {todayPosition !== null ? (
                    <span
                      className="fkc-gantt__today-marker"
                      aria-hidden="true"
                      style={{ '--fkc-gantt-start': `${todayPosition}%` } as CSSProperties}
                    >
                      {todayDay}
                    </span>
                  ) : null}
                </div>
                <div
                  className="fkc-gantt__body"
                  ref={bodyRef}
                  onPointerDown={beginDraft}
                  onPointerMove={(event) => {
                    moveDraft(event);
                    if (linkRef.current) moveLink(event);
                  }}
                  onPointerUp={(event) => {
                    if (linkRef.current) finishLink(event);
                    finishDraft(event);
                  }}
                  onPointerCancel={() => {
                    if (linkRef.current) cancelLink();
                    cancelDraft();
                  }}
                >
                  {offRuns.map((run, index) => (
                    <span
                      key={index}
                      className="fkc-gantt__off"
                      aria-hidden="true"
                      style={{ '--fkc-gantt-start': `${run.start}%`, '--fkc-gantt-width': `${run.width}%` } as CSSProperties}
                    />
                  ))}
                  {weekendRuns.map((run, index) => (
                    <span
                      key={index}
                      className="fkc-gantt__weekend"
                      aria-hidden="true"
                      style={{ '--fkc-gantt-start': `${run.start}%`, '--fkc-gantt-width': `${run.width}%` } as CSSProperties}
                    />
                  ))}
                  <svg
                    className="fkc-gantt__deps"
                    viewBox={`0 0 ${Math.max(1, chartSize.width)} ${Math.max(1, chartSize.height)}`}
                    aria-hidden="true"
                    focusable="false"
                  >
                    <defs>
                      <marker
                        id={arrowId}
                        className="fkc-gantt__marker"
                        viewBox="0 0 6 6"
                        refX="5"
                        refY="3"
                        markerWidth="6"
                        markerHeight="6"
                        markerUnits="userSpaceOnUse"
                        orient="auto"
                      >
                        <path d="M 0 0 L 6 3 L 0 6 Z" fill="var(--fkc-color-text-muted)" />
                      </marker>
                    </defs>
                    {connectors.map((connector) => (
                      <path
                        key={connector.key}
                        className="fkc-gantt__connector"
                        data-fkc-active={
                          hoveredId === connector.from || hoveredId === connector.to ? '' : undefined
                        }
                        data-fkc-points={connector.points}
                        d={connector.d}
                        markerEnd={`url(#${arrowId})`}
                      />
                    ))}
                    {linkPath ? (
                      <path
                        className="fkc-gantt__connector"
                        data-fkc-draft=""
                        d={linkPath}
                      />
                    ) : null}
                  </svg>
                  {draft ? (
                    <span
                      className="fkc-gantt__draft"
                      aria-hidden="true"
                      style={
                        {
                          '--fkc-gantt-start': `${(draft.start / range.totalDays) * 100}%`,
                          '--fkc-gantt-width': `${((draft.end - draft.start + 1) / range.totalDays) * 100}%`,
                          '--fkc-gantt-draft-top': `${draft.row * ROW_HEIGHT + 6}px`
                        } as CSSProperties
                      }
                    />
                  ) : null}
                  <div className="fkc-gantt__rows" role="list" aria-label={resolvedLabel}>
                    {displayTasks.map((task, index) => {
                      const startDay = dayNumber(task.start);
                      const endDay = dayNumber(task.end);
                      if (startDay === null || endDay === null || endDay < startDay) {
                        return <div key={task.id} {...part('row')} role="listitem" />;
                      }
                      const position = {
                        start: clampPercent(((startDay - range.startDay) / range.totalDays) * 100),
                        width: clampPercent(((endDay - startDay + 1) / range.totalDays) * 100)
                      };
                      // A live resize may collapse a bar to one day; keep its handles so the
                      // pointer-up still lands on the same element and the drop is not lost.
                      const milestone =
                        task.milestone === true || (startDay === endDay && preview?.id !== task.id);
                      const center = position.start + position.width / 2;
                      const color = barColor(task.color);
                      const barPx = (endDay - startDay + 1) * dayWidth;
                      const textWidth = task.name.length * 6.5 + 20;
                      const fits = !milestone && barPx >= textWidth;
                      const avatarFits = fits && Boolean(task.assignee) && barPx >= textWidth + 26;
                      const critical = Boolean(showCritical && schedule?.tasks.get(task.id)?.critical);
                      const overdue = isOverdue(task);
                      const groupStart = Boolean(task.group) && displayTasks[index - 1]?.group !== task.group;
                      // A short bar puts its label outside; use the emptier side so it never runs into
                      // the next bar, and cap it at the room that is really there.
                      const anchor = milestone ? center : position.start + position.width;
                      const roomRight =
                        chartSize.width > 0 ? chartSize.width * (1 - anchor / 100) : Number.POSITIVE_INFINITY;
                      const roomLeft =
                        chartSize.width > 0 ? chartSize.width * ((milestone ? center : position.start) / 100) : 0;
                      const labelWidth = Math.min(192, Math.max(32, task.name.length * 6.5 + 20));
                      // An outgoing connector leaves to the right of a short bar, so put its label
                      // on the emptier left side instead of drawing over the arrow and the next task.
                      const outgoing = connectors.some((connector) => connector.from === task.id);
                      const placeLeft =
                        !fits &&
                        chartSize.width > 0 &&
                        ((roomRight < labelWidth && roomLeft > roomRight) ||
                          (outgoing && roomLeft >= labelWidth));
                      const labelRoom =
                        chartSize.width > 0
                          ? Math.max(0, Math.floor((placeLeft ? roomLeft : roomRight) - 4))
                          : 192;
                      const outsideLabel = milestone ? center : position.start + position.width;
                      const barStyle = {
                        '--fkc-gantt-start': `${milestone ? center : position.start}%`,
                        '--fkc-gantt-width': `${position.width}%`,
                        ...(color ? { '--fkc-gantt-bar-bg': color } : null)
                      } as CSSProperties;
                      return (
                        <div
                          key={task.id}
                          {...part('row')}
                          role="listitem"
                          data-fkc-row={task.id}
                          data-fkc-group={groupStart ? task.group : undefined}
                          data-fkc-overdue={overdue ? '' : undefined}
                          onPointerEnter={() => setHoveredId(task.id)}
                          onPointerLeave={() =>
                            setHoveredId((current) => (current === task.id ? null : current))
                          }
                          onMouseEnter={() => setHoveredId(task.id)}
                          onMouseLeave={() =>
                            setHoveredId((current) => (current === task.id ? null : current))
                          }
                        >
                          <Popover
                            title={task.name}
                            placement="bottom"
                            open={selectedId === task.id}
                            onOpenChange={(next) => toggleSelected(task.id, next)}
                            className="fkc-gantt__details"
                            trigger={
                          <div
                            {...part('bar', { className: milestone ? 'fkc-gantt__milestone' : undefined, style: barStyle })}
                            data-fkc-task={task.id}
                            data-fkc-milestone={milestone ? '' : undefined}
                            data-fkc-dragging={draggingId === task.id ? '' : undefined}
                            data-fkc-critical={critical ? '' : undefined}
                            data-fkc-overdue={overdue ? '' : undefined}
                            title={task.name}
                            // The bar opens the details popover, so it is a button, not a plain group.
                            role="button"
                            aria-label={`${task.name}. ${dateRangeText(task)}${
                              overdue ? `. ${textOf('overdue')}` : ''
                            }`}
                            tabIndex={0}
                            onKeyDown={(event) => handleBarKeyDown(event, task)}
                            onFocus={() => setHoveredId(task.id)}
                            onBlur={() =>
                              setHoveredId((current) => (current === task.id ? null : current))
                            }
                            {...dragProps}
                            onPointerDown={(event) => beginDrag(event, task, 'move')}
                          >
                            {milestone ? (
                              <span className="fkc-gantt__diamond" aria-hidden="true" />
                            ) : (
                              <>
                                {showProgress ? (
                                  <span
                                    className="fkc-gantt__fill"
                                    aria-hidden="true"
                                    style={
                                      {
                                        '--fkc-gantt-progress': `${progressOf(task)}%`
                                      } as CSSProperties
                                    }
                                  />
                                ) : null}
                                <span className="fkc-gantt__dot" aria-hidden="true" />
                                {fits ? (
                                  <span className="fkc-gantt__label" aria-hidden="true">
                                    {task.name}
                                  </span>
                                ) : null}
                                {avatarFits ? (
                                  <span
                                    className="fkc-gantt__avatar"
                                    aria-hidden="true"
                                    title={task.assignee}
                                  >
                                    {initials(task.assignee!)}
                                  </span>
                                ) : null}
                                <span
                                  className="fkc-gantt__handle fkc-gantt__handle--start"
                                  aria-hidden="true"
                                  {...dragProps}
                                  onPointerDown={(event) => beginDrag(event, task, 'resize-start')}
                                />
                                <span
                                  className="fkc-gantt__handle fkc-gantt__handle--end"
                                  aria-hidden="true"
                                  {...dragProps}
                                  onPointerDown={(event) => beginDrag(event, task, 'resize-end')}
                                />
                                <span
                                  className="fkc-gantt__link"
                                  aria-hidden="true"
                                  data-fkc-linking={linkFrom === task.id ? '' : undefined}
                                  onPointerMove={moveLink}
                                  onPointerUp={finishLink}
                                  onPointerCancel={cancelLink}
                                  onPointerDown={(event) => beginLink(event, task)}
                                />
                              </>
                            )}
                            {preview?.id === task.id ? (
                              <span className="fkc-gantt__tooltip" aria-hidden="true">
                                {previewText(preview.start, preview.end)}
                              </span>
                            ) : null}
                          </div>
                            }
                          >
                            {taskDetails(task)}
                          </Popover>
                          {milestone || !fits ? (
                            <span
                              className={`fkc-gantt__label fkc-gantt__label--outside fkc-gantt__label--halo${
                                placeLeft ? ' fkc-gantt__label--left' : ''
                              }`}
                              data-fkc-placement={placeLeft ? 'before' : 'after'}
                              aria-hidden="true"
                              style={
                                {
                                  '--fkc-gantt-label-start': `${outsideLabel}%`,
                                  '--fkc-gantt-label-max': `${labelRoom}px`
                                } as CSSProperties
                              }
                            >
                              {task.name}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
                {todayPosition !== null ? (
                  <div
                    className="fkc-gantt__today"
                    data-fkc-today=""
                    aria-hidden="true"
                    style={{ '--fkc-gantt-start': `${todayPosition}%` } as CSSProperties}
                  />
                ) : null}
                {onCreate ? (
                  <button type="button" className="fkc-gantt__new" onClick={() => createTask()}>
                    <Icon name="plus" size="sm" />
                    {textOf('newTask')}
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="fkc-gantt__empty">
              <p className="fkc-gantt__empty-title">{textOf('empty')}</p>
              <p className="fkc-gantt__empty-hint">{textOf('emptyHint')}</p>
              {onCreate ? (
                <button type="button" className="fkc-gantt__new" onClick={() => createTask()}>
                  <Icon name="plus" size="sm" />
                  {textOf('newTask')}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {schedule?.cycle ? (
        <p className="fkc-gantt__cycle" role="status">
          {textOf('cycle')}
        </p>
      ) : null}

      <span className="fkc-gantt__live" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </span>
    </div>,
    tooltip
  );
});

Gantt.displayName = 'Gantt';


