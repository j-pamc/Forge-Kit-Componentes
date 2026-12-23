'use client';

import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type FocusEvent as ReactFocusEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ComponentType,
  type ReactNode,
  type Ref as ReactRef,
  type SVGProps
} from 'react';
import { linearScale, lttb, niceTicks } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import {
  drawnRows,
  extent,
  fillTemplate,
  finite,
  resolveSeries,
  thinCategoryTicks,
  type ChartDatum,
  type ChartExportFormat,
  type ChartSeriesConfig,
  type ChartType,
  type ResolvedSeries
} from './Charts/data';
import type { ChartsExportProps } from './Charts/export';
import { barPath, linePath, renderPattern, renderShape, slicePath } from './Charts/shapes';
import { prefersReducedMotion, useTween } from './Charts/animate';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type { ChartDatum, ChartExportFormat, ChartSeriesConfig, ChartType } from './Charts/data';

/** Parts mapped by the contract; the SVG internals keep their fixed library classes. */
export type ChartPart =
  | 'title'
  | 'description'
  | 'plot'
  | 'legend'
  | 'status'
  | 'empty'
  | 'toolbar'
  | 'table';

export interface ChartsAxes {
  /** Category axis (the x axis of bars and lines, the numeric x axis of a scatter). */
  x?: {
    /** Axis title drawn under the plot; also the first column header of the table. */
    label?: string;
  };
  /** Value axis. */
  y?: {
    /** Axis title drawn beside the plot. */
    label?: string;
    /** Lower bound of the axis; the data bound when omitted (zero for bars and areas). */
    min?: number;
    /** Upper bound of the axis; the data bound when omitted. */
    max?: number;
    /** Requested number of ticks (default 4); Scale picks readable values. */
    ticks?: number;
  };
}

export interface ChartsStates {
  /** Shows the loading text instead of the plot. */
  loading?: boolean;
  /** Shows an alert instead of the plot; true shows the default text, a string shows that message. */
  error?: boolean | string;
}

type ChartsPartsProps = PartsProps<ChartPart>;

export interface ChartsProps
  extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'children'>,
    ChartsPartsProps {
  /** Chart family to draw. */
  type: ChartType;
  /** One row per category (or per point for a scatter). */
  data: ChartDatum[];
  /** Row field that names the category; the numeric x field of a scatter. */
  x: string;
  /** Row field of each series; an array draws several series. */
  y: string | string[];
  /** Label and, for a combo, drawing type of each y field. */
  series?: ChartSeriesConfig[];
  /** Visible caption and accessible name of the chart. */
  title: string;
  /** Text summary of the trend, used as the accessible description. */
  description?: string;
  /** Explicit chart height in pixels, or the compact view height; when omitted the full chart follows aspectRatio. */
  height?: number;
  /** Width-to-height ratio used when height is omitted (default 16/9). */
  aspectRatio?: number;
  /** Renders a word-sized sparkline from `data` instead of a full chart (default false). */
  compact?: boolean;
  /** Compact view width in pixels (default 120); the first `y` field is the series. */
  width?: number;
  /** Explicit x axis title (same as axes.x.label). */
  xLabel?: string;
  /** Explicit y axis title (same as axes.y.label). */
  yLabel?: string;
  /** Axis titles and value axis bounds. */
  axes?: ChartsAxes;
  /** Shows the series legend (default true). */
  legend?: boolean;
  /** Line and area interpolation: smooth monotone cubic (default), or straight segments. */
  curve?: 'linear' | 'smooth';
  /** Stacks the series of a bar or area chart in each category, instead of drawing them side by side. */
  stacked?: boolean;
  /** Renders the data table visibly as well as for assistive technology (default false). */
  showTable?: boolean;
  /** Formats every value shown in ticks, tooltips, legend and table. */
  formatValue?: (value: number) => string;
  /** Rows above this limit are reduced with lttb in line, area, scatter and combo charts (default 500). */
  maxPoints?: number;
  /** Loading and error states; empty data is detected by the chart itself. */
  states?: ChartsStates;
  /** Download buttons: true for CSV and SVG, or a list of formats (default false). */
  export?: boolean | ChartExportFormat[];
  /** Supplies the toolbar for `export`; pass `ChartsExporter` from `Charts/export` to enable downloads. */
  exportable?: ComponentType<ChartsExportProps>;
  /** Text colour, token name or CSS colour; feeds `--fkc-charts-fg`. */
  color?: string;
  /** Surface colour, token name or CSS colour; feeds `--fkc-charts-bg`. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('charts');
const TOTAL_TEXT = 'Total';

/** Fallback width when the browser has not measured the container yet (SSR and tests). */
const VIEW_WIDTH = 640;
const DEFAULT_ASPECT_RATIO = 16 / 9;
const DEFAULT_TICKS = 4;
const MIN_HEIGHT = 120;

interface Mark {
  index: number;
  label: string;
  /** Position of the category in the drawn rows; the tooltip snaps to it. */
  position: number;
}

interface PointerBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BarBox {
  key: string;
  x: number;
  top: number;
  width: number;
  height: number;
  negative: boolean;
  /** Corner radius: only the segment furthest from the baseline is rounded in a stack. */
  radius: number;
  position: number;
  seriesIndex: number;
  seriesKey: string;
  /** Running total at the top edge of a stacked bar. */
  stack?: number;
  mark: Mark;
}

interface LinePoint {
  x: number;
  y: number;
  /** Lower edge of a stacked area band; omitted for an ordinary line or area. */
  base?: number;
  value: number;
  category: string;
  rowIndex: number;
  position: number;
  mark: Mark;
}

interface LineBox {
  key: string;
  item: ResolvedSeries;
  seriesIndex: number;
  points: LinePoint[];
}

interface Snapshot {
  bars: Array<{ key: string; top: number; height: number }>;
  lines: Array<{ key: string; coords: number[] }>;
}

/** Own SVG charts with a data table alternative (spec: spec/components/Charts.md). */
const ChartsFull = forwardRef<HTMLElement, ChartsProps>(function ChartsFull(
  {
    type,
    data,
    x,
    y,
    series: seriesConfig,
    title,
    description,
    height,
    aspectRatio = DEFAULT_ASPECT_RATIO,
    xLabel,
    yLabel,
    axes,
    legend = true,
    curve = 'smooth',
    stacked = false,
    showTable = false,
    formatValue,
    maxPoints = 500,
    states,
    export: exportProp = false,
    exportable: Exporter,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    ...rest
  },
  ref
) {
  const part = useParts<ChartPart>('charts', {
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled
  });
  const rootRef = useRef<HTMLElement | null>(null);
  useContrastWarning('Charts', rootRef, color, background);
  const { texts: ctxTexts } = useForgeKC();
  /* Pointer and keyboard are separate: a keyboard-focused tooltip wins and pointer leave never clears it. */
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);
  const [focusPosition, setFocusPosition] = useState<number | null>(null);
  const [pinnedPosition, setPinnedPosition] = useState<number | null>(null);
  const [legendSeries, setLegendSeries] = useState<string | null>(null);
  const [pointer, setPointer] = useState<PointerBox | null>(null);
  /** Pointer moves are coalesced to one state update per animation frame. */
  const pointerFrame = useRef<number | null>(null);
  const pendingPointer = useRef<PointerBox | null>(null);
  const queuePointer = (box: PointerBox) => {
    pendingPointer.current = box;
    if (pointerFrame.current !== null) return;
    pointerFrame.current = requestAnimationFrame(() => {
      pointerFrame.current = null;
      setPointer(pendingPointer.current);
    });
  };
  const cancelPointerFrame = () => {
    if (pointerFrame.current !== null) {
      cancelAnimationFrame(pointerFrame.current);
      pointerFrame.current = null;
    }
  };
  useEffect(() => cancelPointerFrame, []);
  const [activeMark, setActiveMark] = useState(0);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  /** Pixel gap between stacked segments, read from --fkc-chart-stack-gap (default 0). */
  const [stackGap, setStackGap] = useState(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const titleId = `fkc-charts-title-${reactId}`;
  const descriptionId = `fkc-charts-description-${reactId}`;
  const patternId = (index: number) => `fkc-charts-pattern-${reactId}-${index}`;
  const gradientId = (index: number) => `fkc-charts-gradient-${reactId}-${index}`;
  const seriesColor = (index: number) => `var(--fkc-chart-${(index % 8) + 1})`;
  const patternStyle = (index: number) =>
    ({ ['--fkc-charts-pattern' as string]: `url(#${patternId(index)})` }) as CSSProperties;

  const text = (key: keyof typeof DEFAULT_TEXTS) => ctxTexts?.[`charts.${key}`] ?? DEFAULT_TEXTS[key];
  const format = formatValue ?? ((value: number) => String(value));

  const rows = Array.isArray(data) ? data : [];
  const seriesList = resolveSeries(type, y, seriesConfig);
  const circular = type === 'pie' || type === 'donut';
  const stackedChart = stacked && (type === 'bar' || type === 'area');
  const drawnSeries = circular ? seriesList.slice(0, 1) : seriesList;
  const firstSeries = drawnSeries[0];
  /* At least one series always stays visible, even if the data changed under stale hidden keys. */
  const visibleSeries = drawnSeries.filter((item) => !hiddenKeys.includes(item.key));
  const shownSeries = visibleSeries.length > 0 ? visibleSeries : drawnSeries.slice(0, 1);
  const drawn = drawnRows(rows, firstSeries?.key, type, maxPoints);
  const sampled = drawn.length < rows.length;
  const scatter = type === 'scatter';
  const xNumber = (row: ChartDatum) => finite(row[x]);
  const categoryOf = (row: ChartDatum) => (scatter ? format(xNumber(row) ?? 0) : String(row[x] ?? ''));
  const valueOf = (row: ChartDatum, key: string) => finite(row[key]);

  /** A pie draws the positive values of the first series, one slice per row. */
  const pieValues = firstSeries ? drawn.map((index) => Math.max(0, valueOf(rows[index]!, firstSeries.key) ?? 0)) : [];
  const pieTotal = pieValues.reduce((total, value) => total + value, 0);
  const hasValues = drawn.some((index) => drawnSeries.some((item) => valueOf(rows[index]!, item.key) !== null));
  const scatterXs = scatter ? drawn.map((index) => xNumber(rows[index]!)).filter((value): value is number => value !== null) : [];
  const isEmpty = !hasValues || drawn.length === 0 || (circular && pieTotal <= 0) || (scatter && scatterXs.length === 0);
  const dataKey = useMemo(
    () =>
      [
        type,
        stackedChart ? 'stacked' : '',
        x,
        drawnSeries.map((item) => `${item.key}:${item.label}`).join('|'),
        drawnRows(rows, drawnSeries[0]?.key, type, maxPoints)
          .map((index) => JSON.stringify(rows[index]))
          .join('|')
      ].join('\u0001'),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `rows` identity is the signal that the data changed; pointer moves must not re-hash it
    [rows, type, stackedChart, x, maxPoints, drawnSeries.map((item) => item.key).join('|')]
  );

  useEffect(() => {
    setHoverPosition(null);
    setFocusPosition(null);
    setPinnedPosition(null);
    setLegendSeries(null);
    setPointer(null);
    setActiveMark(0);
    setHiddenKeys([]);
  }, [dataKey]);

  /* A pinned touch tooltip is dismissed by a press anywhere outside the plot. */
  useEffect(() => {
    if (pinnedPosition === null) return;
    const onPointerDown = (event: PointerEvent) => {
      if (plotRef.current?.contains(event.target as Node)) return;
      setPinnedPosition(null);
      setPointer(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [pinnedPosition]);

  /* Width follows the card: measure the plot, then keep up with ResizeObserver.
     Browsers without it (and the first SSR/test render) keep the measured/current width. */
  useEffect(() => {
    const host = plotRef.current;
    if (!host) return;
    const applyWidth = (width: number) => {
      const next = Math.round(width);
      if (Number.isFinite(next) && next > 0) setContainerWidth(next);
    };
    applyWidth(host.getBoundingClientRect().width || host.clientWidth || 0);
    if (stackedChart) {
      const own = getComputedStyle(host).getPropertyValue('--fkc-chart-stack-gap');
      const inherited = getComputedStyle(host.parentElement ?? host).getPropertyValue('--fkc-chart-stack-gap');
      const root = getComputedStyle(document.documentElement).getPropertyValue('--fkc-chart-stack-gap');
      const parsed = Number.parseFloat(own || inherited || root);
      setStackGap(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
    }
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) applyWidth(entry.contentRect.width);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [dataKey, stackedChart, states?.error, states?.loading, isEmpty]);

  const chartWidth = containerWidth > 0 ? containerWidth : VIEW_WIDTH;
  const explicitHeight = typeof height === 'number' && Number.isFinite(height) ? Math.max(MIN_HEIGHT, height) : null;
  const safeAspectRatio =
    typeof aspectRatio === 'number' && Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : DEFAULT_ASPECT_RATIO;
  const plotHeight = explicitHeight ?? Math.max(MIN_HEIGHT, Math.round(chartWidth / safeAspectRatio));
  const root = part('root', {
    style: colorStyle('charts', color, background, {
      ..._style,
      ['--fkc-charts-height' as string]: `${plotHeight}px`
    } as CSSProperties)
  });
  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLElement | SVGSVGElement | null }).current = node;
    },
    [ref]
  );
  const rootProps = {
    ...rest,
    ref: setRootRef,
    className: root.className,
    'data-fkc-type': type,
    'data-fkc-stacked': stackedChart ? '' : undefined,
    style: root.style
  };

  const caption = (
    <>
      <figcaption className={part('title').className} style={part('title').style} id={titleId}>
        {title}
      </figcaption>
      {description ? (
        <p className={part('description').className} style={part('description').style} id={descriptionId}>
          {description}
        </p>
      ) : null}
    </>
  );


  /* ---------- scales (Scale, P17) ---------- */
  const yAxis = axes?.y;
  const xAxis = axes?.x;
  const xAxisLabel = xAxis?.label ?? xLabel;
  const yAxisLabel = yAxis?.label ?? yLabel;
  const margin = { top: 16, right: 16, bottom: 32 + (xAxisLabel ? 16 : 0), left: 48 + (yAxisLabel ? 16 : 0) };
  const plotWidth = Math.max(0, chartWidth - margin.left - margin.right);
  const plotAreaHeight = plotHeight - margin.top - margin.bottom;
  const baseline = plotHeight - margin.bottom;
  const hasBar = shownSeries.some((item) => item.kind === 'bar');
  const hasArea = shownSeries.some((item) => item.kind === 'area');
  const band = hasBar;
  /* Only the visible series shape the value axis: hiding one rescales the rest. */
  const values = drawn.flatMap((index) => {
    if (stackedChart) {
      let positive = 0;
      let negative = 0;
      for (const item of shownSeries) {
        const value = valueOf(rows[index]!, item.key);
        if (value === null) continue;
        if (value >= 0) positive += value;
        else negative += value;
      }
      return [positive, negative];
    }
    return shownSeries.map((item) => valueOf(rows[index]!, item.key)).filter((value): value is number => value !== null);
  });
  let [low, high] = extent(values);
  if (hasBar || hasArea) {
    low = Math.min(low, 0);
    high = Math.max(high, 0);
  }
  if (typeof yAxis?.min === 'number' && Number.isFinite(yAxis.min)) low = yAxis.min;
  if (typeof yAxis?.max === 'number' && Number.isFinite(yAxis.max)) high = yAxis.max;
  const yTicks = niceTicks(low, high, yAxis?.ticks ?? DEFAULT_TICKS);
  const yScale = linearScale([yTicks.min, yTicks.max], [baseline, margin.top]);
  const zeroY = Math.min(baseline, Math.max(margin.top, yScale.map(0)));

  const [scatterLow, scatterHigh] = extent(scatterXs);
  const xTicks = scatter ? niceTicks(scatterLow, scatterHigh, 5) : null;
  const xScale = xTicks ? linearScale([xTicks.min, xTicks.max], [margin.left, margin.left + plotWidth]) : null;
  const categoryX = (position: number) => {
    if (band) return margin.left + ((position + 0.5) / drawn.length) * plotWidth;
    return drawn.length === 1 ? margin.left + plotWidth / 2 : margin.left + (position / (drawn.length - 1)) * plotWidth;
  };
  const pointX = (position: number) => {
    if (xScale) return xScale.map(xNumber(rows[drawn[position]!]!) ?? 0);
    return categoryX(position);
  };

  /* ---------- marks, keyboard and tooltip ---------- */
  const marks: Mark[] = [];
  const nextMark = (label: string, position: number): Mark => {
    const mark = { index: marks.length, label, position };
    marks.push(mark);
    return mark;
  };

  const moveFocus = (index: number) => {
    const total = marks.length;
    if (total <= 0) return;
    const next = ((index % total) + total) % total;
    setActiveMark(next);
    svgRef.current?.querySelectorAll<SVGElement>('[tabindex]')[next]?.focus();
  };

  const onMarkKeyDown = (index: number) => (event: ReactKeyboardEvent<SVGElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveFocus(index + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveFocus(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveFocus(marks.length - 1);
    }
  };

  /* Pointer coordinates in plot space; tests and SSR fall back to the drawing units. */
  const localPointer = (clientX: number, clientY: number): PointerBox => {
    const rect = plotRef.current?.getBoundingClientRect();
    const width = rect && rect.width > 0 ? rect.width : chartWidth;
    const height = rect && rect.height > 0 ? rect.height : plotHeight;
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0), width, height };
  };

  /* Hover targets are the static hit areas, never the mark that moves on hover. Leaving one hit
     area straight into a neighbouring one is not a leave: the tooltip stays put while the category
     changes, so there is no empty frame between neighbouring marks. */
  const hoverAt = (position: number, event: ReactMouseEvent<SVGElement>) => {
    queuePointer(localPointer(event.clientX, event.clientY));
    if (focusPosition === null) setHoverPosition(position);
  };
  const leaveHit = (event: ReactMouseEvent<SVGElement>) => {
    if ((event.relatedTarget as Element | null)?.hasAttribute?.('data-fkc-hit')) return;
    setHoverPosition(null);
  };
  const hitProps = (position: number) => ({
    className: 'fkc-charts__hit-area',
    'data-fkc-hit': '',
    onMouseOver: (event: ReactMouseEvent<SVGElement>) => hoverAt(position, event),
    onMouseLeave: leaveHit
  });

  const markProps = (mark: Mark) => ({
    tabIndex: mark.index === activeMark ? 0 : -1,
    role: 'img' as const,
    'aria-label': mark.label,
    onMouseOver: (event: ReactMouseEvent<SVGElement>) => hoverAt(mark.position, event),
    onMouseLeave: leaveHit,
    onFocus: (event: ReactFocusEvent<SVGElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setPointer(localPointer(rect.right, rect.top));
      setActiveMark(mark.index);
      setFocusPosition(mark.position);
      setHoverPosition(null);
    },
    onBlur: () => setFocusPosition(null),
    onKeyDown: onMarkKeyDown(mark.index)
  });

  /* One category at a time: focus wins over the pointer, a tap pins it until dismissed. */
  const activePosition = focusPosition ?? hoverPosition ?? pinnedPosition;
  const activePointX =
    activePosition === null
      ? 0
      : circular
        ? chartWidth / 2
        : band
          ? categoryX(activePosition)
          : pointX(activePosition);

  const nearestPosition = (clientX: number) => {
    if (drawn.length === 0) return null;
    const rect = svgRef.current?.getBoundingClientRect();
    const measured = rect && rect.width > 0 ? rect.width : chartWidth;
    const localX = ((clientX - (rect?.left ?? 0)) / measured) * chartWidth;
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    for (let position = 0; position < drawn.length; position += 1) {
      const current = Math.abs((band ? categoryX(position) : pointX(position)) - localX);
      if (current < distance) {
        distance = current;
        nearest = position;
      }
    }
    return nearest;
  };

  const trackPointer = (event: ReactMouseEvent | ReactPointerEvent) => {
    if (focusPosition !== null) return;
    const box = localPointer(event.clientX, event.clientY || 0);
    queuePointer(box);
    const position = nearestPosition(event.clientX);
    /* A donut is hovered by angle on its hit areas: snapping to the nearest x would fight the
       slice under the pointer and highlight the wrong one. */
    if (position !== null && !circular) setHoverPosition(position);
  };

  const pinPointer = (event: ReactPointerEvent) => {
    if (event.pointerType !== 'touch') return;
    const box = localPointer(event.clientX, event.clientY);
    const position = nearestPosition(event.clientX);
    if (position === null) return;
    setPointer(box);
    setPinnedPosition(position);
    setHoverPosition(null);
  };

  const clearPointer = () => {
    setHoverPosition(null);
    cancelPointerFrame();
    if (pinnedPosition === null) setPointer(null);
  };

  const toggleSeries = (key: string) => {
    setFocusPosition(null);
    setHoverPosition(null);
    setPinnedPosition(null);
    setLegendSeries(null);
    setPointer(null);
    setActiveMark(0);
    setHiddenKeys((current) => {
      if (current.includes(key)) return current.filter((item) => item !== key);
      const visible = drawnSeries.filter((item) => !current.includes(item.key));
      // At least one series always stays visible.
      if (visible.length <= 1) return current;
      return [...current, key];
    });
  };

  const pointLabel = (seriesLabel: string, category: string, value: number) =>
    fillTemplate(text('value'), { series: seriesLabel, category, value: format(value) });
  const percentLabel = (value: number) =>
    fillTemplate(text('percent'), { percent: String(pieTotal > 0 ? Math.round((value / pieTotal) * 100) : 0) });

  /* The visible series below this one, split by sign so a stack never crosses zero. */
  const stackBase = (rowIndex: number, seriesIndex: number, kind: 'bar' | 'area') => {
    const row = rows[rowIndex]!;
    const value = valueOf(row, drawnSeries[seriesIndex]!.key);
    let positive = 0;
    let negative = 0;
    for (let index = 0; index < seriesIndex; index += 1) {
      const previous = drawnSeries[index]!;
      if (previous.kind !== kind || hiddenKeys.includes(previous.key)) continue;
      const previousValue = valueOf(row, previous.key);
      if (previousValue === null) continue;
      if (previousValue >= 0) positive += previousValue;
      else negative += previousValue;
    }
    return value !== null && value < 0 ? negative : positive;
  };

  const buildBars = (): BarBox[] => {
    const barSeries = drawnSeries
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.kind === 'bar' && shownSeries.includes(item));
    const groupWidth = plotWidth / Math.max(drawn.length, 1);
    const groupGap = groupWidth * 0.3;
    const barGap = stackedChart ? 0 : 4;
    const slotWidth = Math.max(1, (groupWidth - groupGap - barGap * (barSeries.length - 1)) / Math.max(barSeries.length, 1));
    return drawn.flatMap((rowIndex, position) => {
      const row = rows[rowIndex]!;
      const values = barSeries.map(({ item }) => valueOf(row, item.key));
      /* Positive and negative values stack on their own side of the zero baseline. */
      let positive = 0;
      let negative = 0;
      let positiveCount = 0;
      let negativeCount = 0;
      let lastPositive = -1;
      let lastNegative = -1;
      values.forEach((value, slot) => {
        if (value === null) return;
        if (value >= 0) {
          positiveCount += 1;
          lastPositive = slot;
        } else {
          negativeCount += 1;
          lastNegative = slot;
        }
      });
      positiveCount = 0;
      negativeCount = 0;
      return barSeries.flatMap(({ item, index: seriesIndex }, slot) => {
        const value = values[slot]!;
        if (value === null) return [];
        const isNegative = value < 0;
        const base = stackedChart ? (isNegative ? negative : positive) : 0;
        const preceding = stackedChart ? (isNegative ? negativeCount : positiveCount) : 0;
        const total = base + value;
        if (stackedChart) {
          if (isNegative) negative += value;
          else positive += value;
          if (isNegative) negativeCount += 1;
          else positiveCount += 1;
        }
        /* Only the segment furthest from the baseline rounds its outer corners. */
        const radius =
          stackedChart && slot !== (isNegative ? lastNegative : lastPositive) ? 0 : Math.min(4, slotWidth / 2);
        const baseY = yScale.map(base);
        const valueY = yScale.map(total);
        /* Optional CSS gap: shrink the edge that meets the previous segment, never the outer edge. */
        const gap =
          stackedChart && preceding > 0 && stackGap > 0 ? Math.min(stackGap, Math.abs(valueY - baseY) / 2) : 0;
        const startY = isNegative ? baseY + gap : baseY - gap;
        const top = Math.min(valueY, startY);
        const height = Math.abs(valueY - startY);
        const x =
          margin.left +
          position * groupWidth +
          groupGap / 2 +
          (stackedChart ? 0 : slot * (slotWidth + barGap));
        const mark = nextMark(pointLabel(item.label, categoryOf(row), value), position);
        return [
          {
            key: `${item.key}-${rowIndex}`,
            x,
            top,
            width: slotWidth,
            height,
            negative: isNegative,
            radius,
            position,
            seriesIndex,
            seriesKey: item.key,
            stack: stackedChart ? total : undefined,
            mark
          }
        ];
      });
    });
  };

  const buildLine = (item: ResolvedSeries, seriesIndex: number): LineBox => {
    const stackArea = stackedChart && item.kind === 'area';
    const points = drawn.flatMap((rowIndex, position) => {
      const row = rows[rowIndex]!;
      const value = valueOf(row, item.key);
      const px = pointX(position);
      if (value === null || (scatter && xNumber(row) === null)) return [];
      const base = stackArea ? stackBase(rowIndex, seriesIndex, 'area') : null;
      const py = yScale.map(stackArea ? base! + value : value);
      const category = categoryOf(row);
      return [
        {
          x: px,
          y: py,
          base: base === null ? undefined : yScale.map(base),
          value,
          category,
          rowIndex,
          position,
          mark: nextMark(pointLabel(item.label, category, value), position)
        }
      ];
    });
    return { key: item.key, item, seriesIndex, points };
  };

  /* Bars come first in mark/tab order, then the line points of a combo. */
  const bars = !circular && hasBar ? buildBars() : [];
  const lineBoxes = circular
    ? []
    : drawnSeries.flatMap((item, seriesIndex) =>
        item.kind === 'bar' || hiddenKeys.includes(item.key) ? [] : [buildLine(item, seriesIndex)]
      );

  const snapshot: Snapshot = {
    bars: bars.map(({ key, top, height }) => ({ key, top, height })),
    lines: lineBoxes.map(({ key, points }) => ({ key, coords: points.map((point) => point.y) }))
  };
  const animationKey = [
    dataKey,
    shownSeries.map((item) => `${item.key}:${item.kind}`).join(','),
    stackedChart ? 'stacked' : '',
    chartWidth,
    plotHeight,
    curve,
    yTicks.min,
    yTicks.max
  ].join('|');
  const tween = useTween(snapshot, animationKey, !prefersReducedMotion());
  const progress = tween.t;
  const lerp = (from: number, to: number) => from + (to - from) * progress;
  const oldBars = new Map(tween.from.bars.map((box) => [box.key, box]));
  const barsView =
    progress >= 1
      ? bars
      : bars.map((box) => {
          const old = oldBars.get(box.key);
          return old
            ? { ...box, top: lerp(old.top, box.top), height: lerp(old.height, box.height) }
            : box;
        });
  const oldLines = new Map(tween.from.lines.map((line) => [line.key, line]));
  const lineViews =
    progress >= 1
      ? lineBoxes
      : lineBoxes.map((line) => {
          const old = oldLines.get(line.key);
          if (!old || old.coords.length !== line.points.length) return line;
          return {
            ...line,
            points: line.points.map((point, index) => ({ ...point, y: lerp(old.coords[index]!, point.y) }))
          };
        });

  const renderBars = (boxes: BarBox[]) =>
    boxes.map((box) => {
      const dim =
        legendSeries && legendSeries !== box.seriesKey
          ? 'legend'
          : activePosition !== null && activePosition !== box.position
            ? 'category'
            : undefined;
      return (
        <path
          key={box.key}
          className="fkc-charts__mark fkc-charts__bar"
          data-fkc-series={(box.seriesIndex % 8) + 1}
          data-fkc-height={box.height}
          data-fkc-stack={box.stack}
          data-fkc-negative={box.negative ? '' : undefined}
          data-fkc-active={activePosition === box.position ? '' : undefined}
          data-fkc-dim={dim}
          d={barPath(box.x, box.top, box.width, box.height, box.radius, box.negative)}
          fill={seriesColor(box.seriesIndex)}
          style={patternStyle(box.seriesIndex)}
          {...markProps(box.mark)}
        />
      );
    });

  const renderLine = (line: LineBox) => {
    const { item, seriesIndex, points } = line;
    // More than one series: every point shows its shape, so the line is not identified by colour.
    // A single series has nothing to disambiguate, so the markers stay quiet until hover.
    const hideMarkers = (item.kind === 'line' || item.kind === 'area') && seriesList.length <= 1;
    const path = linePath(points, curve);
    const stackedArea = stackedChart && item.kind === 'area';
    const areaPath = points.length
      ? stackedArea
        ? `${path} ${[...points].reverse().map((point) => `L ${point.x} ${point.base ?? zeroY}`).join(' ')} Z`
        : `${path} L ${points[points.length - 1]!.x} ${zeroY} L ${points[0]!.x} ${zeroY} Z`
      : '';
    const highlighted = legendSeries;
    const dim =
      highlighted && highlighted !== item.key ? 'legend' : undefined;
    return (
      <g
        key={item.key}
        className="fkc-charts__series"
        data-fkc-series={(seriesIndex % 8) + 1}
        data-fkc-active={highlighted === item.key ? '' : undefined}
        data-fkc-dim={dim}
        style={patternStyle(seriesIndex)}
      >
        {item.kind === 'area' ? (
          <path className="fkc-charts__mark fkc-charts__area" d={areaPath} fill={`url(#${gradientId(seriesIndex)})`} />
        ) : null}
        {item.kind !== 'point' ? (
          <path className="fkc-charts__mark fkc-charts__line" d={path} pathLength={1} />
        ) : null}
        {points.map((point, pointIndex) => {
          const classes = [
            'fkc-charts__point',
            hideMarkers ? 'fkc-charts__point--marker' : null,
            pointIndex === points.length - 1 ? 'fkc-charts__point--last' : null
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <g
              key={`${item.key}-${point.rowIndex}`}
              className={classes}
              data-fkc-series={(seriesIndex % 8) + 1}
              data-fkc-active={activePosition === point.position ? '' : undefined}
              data-fkc-dim={
                highlighted && highlighted !== item.key
                  ? 'legend'
                  : activePosition !== null && activePosition !== point.position
                    ? 'category'
                    : undefined
              }
              {...markProps(point.mark)}
            >
              <circle className="fkc-charts__hit" cx={point.x} cy={point.y} r={14} />
              {renderShape(seriesIndex, point.x, point.y, 8)}
            </g>
          );
        })}
      </g>
    );
  };

  const renderCircular = () => {
    const cx = chartWidth / 2;
    const cy = plotHeight / 2;
    const radius = Math.max(8, Math.min(plotWidth, plotAreaHeight) / 2 - 8);
    const inner = type === 'donut' ? radius * 0.55 : 0;
    /* Two pixels of surface between neighbours, measured on the outer edge. */
    const gap = drawn.length > 1 ? (2 / radius) * (180 / Math.PI) : 0;
    const activeValue = activePosition !== null ? pieValues[activePosition] ?? 0 : pieTotal;
    const activeLabel = activePosition !== null ? categoryOf(rows[drawn[activePosition]!]!) : TOTAL_TEXT;
    let angle = 0;
    const slices = drawn.map((rowIndex, position) => {
      const value = pieValues[position] ?? 0;
      const sweep = pieTotal > 0 ? (value / pieTotal) * 360 : 0;
      const start = angle;
      angle += sweep;
      // A zero sweep has no area to hover or focus, so it gets neither a mark nor a tab stop.
      if (sweep <= 0) return null;
      const mid = ((start + angle) / 2 - 90) * (Math.PI / 180);
      const popped = activePosition === position;
      const mark = nextMark(
        pointLabel(firstSeries?.label ?? '', categoryOf(rows[rowIndex]!), value),
        position
      );
      return (
        <Fragment key={`${rowIndex}`}>
          <path
            className="fkc-charts__mark fkc-charts__slice"
            data-fkc-series={(position % 8) + 1}
            data-fkc-active={popped ? '' : undefined}
            data-fkc-dim={activePosition !== null && !popped ? 'slice' : undefined}
            d={slicePath(cx, cy, radius, inner, start + gap / 2, Math.max(start + gap / 2, angle - gap / 2))}
            fill={seriesColor(position)}
            style={
              popped
                ? { ...patternStyle(position), transform: `translate(${Math.cos(mid) * 6}px, ${Math.sin(mid) * 6}px)` }
                : patternStyle(position)
            }
            fillRule="evenodd"
            {...markProps(mark)}
          />
          {/* The target stays put while the slice above it pops, so the pointer never falls into
              a gap or onto a neighbour: no flicker, no swapped slice. */}
          <path aria-hidden="true" d={slicePath(cx, cy, radius, inner, start, angle)} {...hitProps(position)} />
        </Fragment>
      );
    });
    return (
      <>
        {slices}
        {inner > 0 ? <circle className="fkc-charts__hole" cx={cx} cy={cy} r={inner} /> : null}
        {inner > 0 ? (
          <g className="fkc-charts__center" aria-hidden="true">
            <text className="fkc-charts__center-value" x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
              {format(activeValue)}
            </text>
            <text
              className="fkc-charts__center-label"
              x={cx}
              y={cy + 20}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {activeLabel}
            </text>
            {activePosition !== null ? (
              <text
                className="fkc-charts__center-percent"
                x={cx}
                y={cy + 36}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {percentLabel(pieValues[activePosition] ?? 0)}
              </text>
            ) : null}
          </g>
        ) : null}
      </>
    );
  };

  const renderAxes = () => {
    const positions = drawn.map((_rowIndex, position) => categoryX(position));
    const labels = drawn.map((rowIndex) => categoryOf(rows[rowIndex]!));
    // Labels sit centred under their point; an end label grows inward only when centring it
    // would cut it at the edge of the drawing (a centred "W1" next to "W2" never touches it).
    const anchors = positions.map((x, position) => {
      const half = ((labels[position] ?? '').length * 6 + 4) / 2;
      if (band || drawn.length === 1) return 'middle' as const;
      if (position === 0 && x - half < 0) return 'start' as const;
      if (position === drawn.length - 1 && x + half > chartWidth) return 'end' as const;
      return 'middle' as const;
    });
    const placement = scatter
      ? { indices: drawn.map((_rowIndex, position) => position), rotated: false }
      : thinCategoryTicks(labels, positions, anchors);
    const xLabels = scatter
      ? null
      : placement.indices.map((position) => {
          const x = positions[position]!;
          const y = baseline + 16;
          return (
            <text
              key={`x-${position}`}
              className="fkc-charts__tick"
              data-fkc-axis="x"
              data-fkc-rotated={placement.rotated ? '' : undefined}
              x={x}
              y={y}
              textAnchor={anchors[position]}
              transform={placement.rotated ? `rotate(-40 ${x} ${y})` : undefined}
            >
              {labels[position]}
            </text>
          );
        });
    return (
      <g className="fkc-charts__axis" aria-hidden="true">
        {yTicks.ticks.map((tick) => {
          const ty = yScale.map(tick);
          return (
            <g key={`tick-${tick}`}>
              <line className="fkc-charts__grid" x1={margin.left} y1={ty} x2={chartWidth - margin.right} y2={ty} />
              <text className="fkc-charts__tick" data-fkc-axis="y" x={margin.left - 8} y={ty + 3} textAnchor="end">
                {format(tick)}
              </text>
            </g>
          );
        })}
        <line className="fkc-charts__axis" x1={margin.left} y1={baseline} x2={chartWidth - margin.right} y2={baseline} />
        {yTicks.min < 0 ? <line className="fkc-charts__zero" x1={margin.left} y1={zeroY} x2={chartWidth - margin.right} y2={zeroY} /> : null}
        {xTicks && xScale
          ? xTicks.ticks.map((tick) => (
              <text key={`xt-${tick}`} className="fkc-charts__tick" data-fkc-axis="x" x={xScale.map(tick)} y={baseline + 16} textAnchor="middle">
                {format(tick)}
              </text>
            ))
          : xLabels}
        {xAxisLabel ? (
          <text className="fkc-charts__axistitle" x={margin.left + plotWidth / 2} y={plotHeight - 4} textAnchor="middle">
            {xAxisLabel}
          </text>
        ) : null}
        {yAxisLabel ? (
          <text
            className="fkc-charts__axistitle"
            transform={`translate(12 ${margin.top + plotAreaHeight / 2}) rotate(-90)`}
            textAnchor="middle"
          >
            {yAxisLabel}
          </text>
        ) : null}
      </g>
    );
  };

  const renderLegend = () => {
    if (!legend) return null;
    if (circular) {
      return (
        <ul className={part('legend').className} style={part('legend').style}>
          {drawn.map((rowIndex, position) => {
            const value = pieValues[position] ?? 0;
            return (
              <li
                key={rowIndex}
                className="fkc-charts__item"
                data-fkc-series={(position % 8) + 1}
                style={patternStyle(position)}
              >
                <svg className="fkc-charts__swatch" viewBox="0 0 12 12" aria-hidden="true">
                  {renderShape(position, 6, 6, 8)}
                </svg>
                <span>{categoryOf(rows[rowIndex]!)}</span>
                <span className="fkc-charts__item-value">{format(value)}</span>
                <span className="fkc-charts__item-percent">{percentLabel(value)}</span>
              </li>
            );
          })}
        </ul>
      );
    }
    return (
      <ul className={part('legend').className} style={part('legend').style}>
        {drawnSeries.map((item, index) => {
          const hidden = hiddenKeys.includes(item.key);
          return (
            <li
              key={item.key}
              className="fkc-charts__item"
              data-fkc-series={(index % 8) + 1}
              style={patternStyle(index)}
              onMouseEnter={() => setLegendSeries(item.key)}
              onMouseLeave={() => setLegendSeries(null)}
            >
              <button
                type="button"
                className="fkc-charts__legend-button"
                aria-pressed={!hidden}
                data-fkc-hidden={hidden ? '' : undefined}
                onClick={() => toggleSeries(item.key)}
                onFocus={() => setLegendSeries(item.key)}
                onBlur={() => setLegendSeries(null)}
              >
                <svg className="fkc-charts__swatch" viewBox="0 0 12 12" aria-hidden="true">
                  {renderShape(index, 6, 6, 8)}
                </svg>
                <span>{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  if (states?.error) {
    return (
      <figure {...rootProps}>
        {caption}
        <p className={part('status').className} style={part('status').style} role="alert">
          {typeof states.error === 'string' ? states.error : text('error')}
        </p>
      </figure>
    );
  }
  if (states?.loading) {
    return (
      <figure {...rootProps} aria-busy="true">
        {caption}
        <p className={part('status').className} style={part('status').style}>{text('loading')}</p>
      </figure>
    );
  }
  if (isEmpty) {
    return (
      <figure {...rootProps} data-fkc-empty="">
        {caption}
        <p className={part('empty').className} style={part('empty').style}>{text('empty')}</p>
      </figure>
    );
  }

  const formats: ChartExportFormat[] = exportProp === true ? ['csv', 'svg'] : Array.isArray(exportProp) ? exportProp : [];
  const toolbar = part('toolbar');
  const exportToolbar =
    Exporter && formats.length > 0 ? (
      <Exporter
        formats={formats}
        title={title}
        rows={rows}
        x={x}
        series={seriesList}
        svgRef={svgRef}
        texts={{ export: text('export'), exportCsv: text('exportCsv'), exportSvg: text('exportSvg') }}
        className={toolbar.className}
        style={toolbar.style}
      />
    ) : null;

  /* ---------- drawing order = mark order = tab order ---------- */
  const barLayer = !circular && hasBar ? renderBars(barsView) : null;
  const lineLayers: ReactNode[] = circular
    ? [<Fragment key="circular">{renderCircular()}</Fragment>]
    : lineViews.map((line) => <Fragment key={line.key}>{renderLine(line)}</Fragment>);
  const patternTotal = Math.max(1, circular ? drawn.length : drawnSeries.length);
  const tableSeries = drawnSeries;
  const tableValue = (row: ChartDatum, key: string) => {
    const value = valueOf(row, key);
    if (value === null) return '';
    return format(circular ? Math.max(0, value) : value);
  };

  const activeRowIndex = activePosition !== null ? drawn[activePosition] : undefined;
  const activeRow = activeRowIndex !== undefined ? rows[activeRowIndex]! : undefined;
  const source = pointer;
  const tooltipWidth = 200;
  const tooltipHeight = 112;
  let tooltipLeft = 0;
  let tooltipTop = 0;
  if (source) {
    tooltipLeft = source.x + 14;
    if (tooltipLeft + tooltipWidth > source.width) tooltipLeft = Math.max(0, source.x - 14 - tooltipWidth);
    tooltipTop = source.y + 14;
    if (tooltipTop + tooltipHeight > source.height) tooltipTop = Math.max(0, source.y - 14 - tooltipHeight);
  }
  const totalValue = shownSeries.reduce((sum, item) => {
    const value = activeRow ? valueOf(activeRow, item.key) : null;
    return value === null ? sum : sum + value;
  }, 0);

  return (
    <figure
      {...rootProps}
      data-fkc-export={formats.length > 0 ? '' : undefined}
      data-fkc-sampled={sampled ? '' : undefined}
    >
      {caption}
      {exportToolbar}
      <div
        className={part('plot').className}
        style={part('plot').style}
        ref={plotRef}
        onPointerMove={trackPointer}
        onPointerLeave={clearPointer}
        onPointerDown={pinPointer}
        onMouseMove={trackPointer}
        onMouseLeave={clearPointer}
      >
        <svg
          ref={svgRef}
          className="fkc-charts__svg"
          viewBox={`0 0 ${chartWidth} ${plotHeight}`}
          width="100%"
          role="group"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {Array.from({ length: patternTotal }, (_pattern, index) => renderPattern(patternId(index), index))}
            {circular
              ? null
              : drawnSeries.map((item, index) =>
                  item.kind === 'area' ? (
                    <linearGradient key={gradientId(index)} id={gradientId(index)} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={seriesColor(index)} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={seriesColor(index)} stopOpacity={0} />
                    </linearGradient>
                  ) : null
                )}
          </defs>
          {circular ? null : renderAxes()}
          {activePosition !== null && !circular ? (
            <>
              {band ? (
                <rect
                  className="fkc-charts__band"
                  aria-hidden="true"
                  x={margin.left + activePosition * (plotWidth / Math.max(drawn.length, 1))}
                  y={margin.top}
                  width={plotWidth / Math.max(drawn.length, 1)}
                  height={plotAreaHeight}
                />
              ) : null}
              <line
                className="fkc-charts__crosshair"
                aria-hidden="true"
                x1={activePointX}
                y1={margin.top}
                x2={activePointX}
                y2={baseline}
              />
            </>
          ) : null}
          {barLayer}
          {lineLayers}
          {circular ? null : (
            <g className="fkc-charts__hits" aria-hidden="true">
              {drawn.map((_rowIndex, position) => {
                const half = plotWidth / Math.max(drawn.length, 1) / 2;
                return (
                  <rect
                    key={position}
                    x={(band ? categoryX(position) : pointX(position)) - half}
                    y={margin.top}
                    width={half * 2}
                    height={plotAreaHeight}
                    {...hitProps(position)}
                  />
                );
              })}
            </g>
          )}
        </svg>
        <div
          className="fkc-charts__tooltip"
          role="status"
          aria-live="polite"
          data-fkc-visible={activePosition !== null ? '' : undefined}
          style={{ left: `${tooltipLeft}px`, top: `${tooltipTop}px` }}
        >
          {activePosition !== null && activeRow ? (
            <>
              <span className="fkc-charts__tooltip-title">{categoryOf(activeRow)}</span>
              <ul className="fkc-charts__tooltip-list">
                {(circular
                  ? firstSeries
                    ? [{ item: firstSeries, index: 0 }]
                    : []
                  : shownSeries.map((item) => ({ item, index: drawnSeries.indexOf(item) }))
                ).map(({ item, index }) => {
                  const value = circular ? pieValues[activePosition] ?? 0 : valueOf(activeRow, item.key);
                  return (
                    <li key={item.key} className="fkc-charts__tooltip-row" data-fkc-series={(index % 8) + 1} style={patternStyle(index)}>
                      <svg className="fkc-charts__tooltip-swatch" viewBox="0 0 8 8" aria-hidden="true">
                        <circle className="fkc-charts__dot" cx={4} cy={4} r={4} fill={seriesColor(index)} />
                      </svg>
                      <span className="fkc-charts__tooltip-name">{item.label}</span>
                      <span className="fkc-charts__tooltip-value">{value === null ? '—' : format(value)}</span>
                      {circular ? <span className="fkc-charts__tooltip-value">{percentLabel(value ?? 0)}</span> : null}
                    </li>
                  );
                })}
              </ul>
              {!circular && shownSeries.length > 1 ? (
                <div className="fkc-charts__tooltip-total">
                  <span>{TOTAL_TEXT}</span>
                  <span className="fkc-charts__tooltip-value">{format(totalValue)}</span>
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
      {sampled ? (
        <p className="fkc-charts__status">{fillTemplate(text('sampled'), { shown: String(drawn.length), total: String(rows.length) })}</p>
      ) : null}
      {renderLegend()}
      {/* a table ignores width and overflow, so the hiding class goes on a wrapper */}
      <div className={showTable ? 'fkc-charts__table-wrap' : 'fkc-visually-hidden'}>
        <table className="fkc-charts__table" aria-label={title}>
          <thead>
            <tr>
              <th scope="col">{xAxis?.label ?? text('category')}</th>
              {tableSeries.map((item) => (
                <th key={item.key} scope="col">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {drawn.map((rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row">{categoryOf(rows[rowIndex]!)}</th>
                {tableSeries.map((item) => (
                  <td key={item.key}>{tableValue(rows[rowIndex]!, item.key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
});

ChartsFull.displayName = 'ChartsFull';

const COMPACT_PADDING = 2;
const roundCompact = (value: number) => Math.round(value * 100) / 100;

/**
 * Compact mode of Charts: a word-sized, labelled image of one series with no axes,
 * no legend and a marker on the last point (the merged Sparkline feature).
 */
const ChartsCompact = forwardRef<SVGSVGElement, ChartsProps>(function ChartsCompact(
  {
    compact: _compact,
    type,
    data,
    x: _x,
    y,
    series: _series,
    title,
    description: _description,
    height = 32,
    aspectRatio: _aspectRatio,
    width = 120,
    xLabel: _xLabel,
    yLabel: _yLabel,
    axes: _axes,
    legend: _legend,
    curve: _curve,
    showTable: _showTable,
    formatValue,
    maxPoints = 120,
    states: _states,
    export: _export,
    color,
    background,
    className,
    style,
    ...rest
  },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const emptyText = ctxTexts?.['charts.empty'] ?? DEFAULT_TEXTS.empty;
  const sparklineTemplate = ctxTexts?.['charts.sparkline'] ?? DEFAULT_TEXTS.sparkline;
  const rows = Array.isArray(data) ? data : [];
  const key = Array.isArray(y) ? y[0]! : y;
  const values = rows
    .map((row) => finite(row[key]))
    .filter((value): value is number => value !== null);
  const format = formatValue ?? ((value: number) => String(value));

  if (values.length === 0) {
    return <span className="fkc-sparkline__empty">{emptyText}</span>;
  }

  const count = values.length;
  const first = values[0]!;
  const last = values[count - 1]!;
  const [min, max] = extent(values);
  const ariaLabel = fillTemplate(sparklineTemplate, {
    label: title,
    count: String(count),
    first: format(first),
    last: format(last),
    min: format(min),
    max: format(max)
  });

  const xScale = linearScale([0, Math.max(1, count - 1)], [COMPACT_PADDING, width - COMPACT_PADDING]);
  // Bars need a domain that contains zero; a flat series is centred instead of pinned to an edge.
  const rawLow = type === 'bar' ? Math.min(0, min) : min;
  const rawHigh = type === 'bar' ? Math.max(0, max) : max;
  const flat = rawLow === rawHigh;
  const yScale = linearScale(
    [flat ? rawLow - 1 : rawLow, flat ? rawHigh + 1 : rawHigh],
    [height - COMPACT_PADDING, COMPACT_PADDING],
    { clamp: true }
  );

  const points = values.map((value, index) => ({
    x: xScale.map(index),
    y: yScale.map(value)
  }));
  const drawn = points.length > maxPoints ? lttb(points, maxPoints) : points;
  const end = drawn[drawn.length - 1]!;
  const linePath = drawn
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${roundCompact(point.x)} ${roundCompact(point.y)}`)
    .join(' ');
  const baseline = height - COMPACT_PADDING;
  const areaPath = `${linePath} L ${roundCompact(end.x)} ${baseline} L ${roundCompact(drawn[0]!.x)} ${baseline} Z`;
  const zeroY = yScale.map(0);
  const band = Math.max(0, width - COMPACT_PADDING * 2) / drawn.length;
  const barWidth = band * 0.6;
  const bars = drawn.map((point, index) => {
    const x = COMPACT_PADDING + index * band + (band - barWidth) / 2;
    const top = Math.min(point.y, zeroY);
    return (
      <rect
        key={index}
        className="fkc-sparkline__bar"
        x={roundCompact(x)}
        y={roundCompact(top)}
        width={roundCompact(barWidth)}
        height={roundCompact(Math.abs(point.y - zeroY))}
      />
    );
  });
  const rootStyle = colorStyle('charts', color, background, {
    ...style,
    ['--fkc-sparkline-width' as string]: `${width}px`,
    ['--fkc-sparkline-height' as string]: `${height}px`
  } as CSSProperties);

  return (
    <svg
      {...(rest as SVGProps<SVGSVGElement>)}
      ref={ref}
      role="img"
      aria-label={ariaLabel}
      className={['fkc-sparkline', className].filter(Boolean).join(' ')}
      style={rootStyle}
      viewBox={`0 0 ${width} ${height}`}
      data-fkc-type={type}
    >
      <g aria-hidden="true">
        {type === 'bar' ? (
          <>
            <line
              className="fkc-sparkline__zero"
              x1={COMPACT_PADDING}
              x2={width - COMPACT_PADDING}
              y1={roundCompact(zeroY)}
              y2={roundCompact(zeroY)}
            />
            {bars}
          </>
        ) : (
          <>
            {type === 'area' ? <path className="fkc-sparkline__area" d={areaPath} /> : null}
            <path className="fkc-sparkline__line" d={linePath} />
            <circle className="fkc-sparkline__end" cx={roundCompact(end.x)} cy={roundCompact(end.y)} r={2} />
          </>
        )}
      </g>
    </svg>
  );
});
ChartsCompact.displayName = 'ChartsCompact';

/** Own SVG charts (full or compact) with a data table alternative (spec: spec/components/Charts.md). */
export const Charts = forwardRef<HTMLElement | SVGSVGElement, ChartsProps>(function Charts(
  inputProps,
  ref
) {
  const props = useDefaults('Charts', inputProps);
  return props.compact ? (
    <ChartsCompact {...props} ref={ref as ReactRef<SVGSVGElement>} />
  ) : (
    <ChartsFull {...props} ref={ref as ReactRef<HTMLElement>} />
  );
});
Charts.displayName = 'Charts';
