/** Pure helpers of Charts: series resolution, finite values, sampling indexes and CSV text. */
import { lttb } from '@forgekc/behaviors';

export type ChartDatum = Record<string, unknown>;
export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'scatter' | 'combo';
export type ChartExportFormat = 'csv' | 'svg';
export type ChartMarkKind = 'bar' | 'line' | 'area' | 'point';

export interface ChartSeriesConfig {
  /** The row field this configuration applies to (one of the y fields). */
  key: string;
  /** Visible name of the series; defaults to the field name. */
  label?: string;
  /** Drawing type of the series, used by the combo chart only. */
  type?: 'bar' | 'line' | 'area';
}

export interface ResolvedSeries {
  key: string;
  label: string;
  kind: ChartMarkKind;
}

export const fillTemplate = (template: string, values: Record<string, string>) =>
  template.replace(/\{([a-zA-Z]+)\}/g, (match, key: string) => values[key] ?? match);

/** The value when it is a finite number, otherwise null: other values are never drawn. */
export const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/**
 * Lowest and highest value, in one loop. Never `Math.min(...values)`: a chart can carry
 * hundreds of thousands of values and spreading them overflows the call stack.
 */
export const extent = (values: number[]): [number, number] => {
  if (values.length === 0) return [0, 1];
  let low = values[0]!;
  let high = low;
  for (let index = 1; index < values.length; index += 1) {
    const value = values[index]!;
    if (value < low) low = value;
    if (value > high) high = value;
  }
  return [low, high];
};

export interface TickPlacement {
  /** Indexes of the labels to draw, always including the first and the last. */
  indices: number[];
  /** True when the labels need a -40 degree rotation to fit. */
  rotated: boolean;
}

/** Width of a tick label at the --fkc-text-xs token, widened by a little breathing room. */
const tickWidth = (label: string, rotated: boolean) => {
  const width = label.length * 6 + 4;
  return rotated ? width * 0.7 + 2 : width;
};

const tickExtent = (label: string, x: number, anchor: 'start' | 'middle' | 'end', rotated: boolean): [number, number] => {
  const width = tickWidth(label, rotated);
  if (anchor === 'start') return [x, x + width];
  if (anchor === 'end') return [x - width, x];
  return [x - width / 2, x + width / 2];
};

/**
 * Keeps as many category labels as fit: the smallest step whose neighbours never overlap,
 * with the first and last always kept. Falls back to a -40 degree rotation before dropping
 * the last label, so a narrow plot never draws "W1W2" on top of itself.
 */
export const thinCategoryTicks = (
  labels: string[],
  positions: number[],
  anchors: Array<'start' | 'middle' | 'end'>
): TickPlacement => {
  const count = labels.length;
  if (count < 2) return { indices: labels.map((_label, index) => index), rotated: false };
  const fits = (indices: number[], rotated: boolean) => {
    for (let index = 1; index < indices.length; index += 1) {
      const before = indices[index - 1]!;
      const after = indices[index]!;
      const left = tickExtent(labels[before] ?? '', positions[before] ?? 0, anchors[before] ?? 'middle', rotated);
      const right = tickExtent(labels[after] ?? '', positions[after] ?? 0, anchors[after] ?? 'middle', rotated);
      if (left[1] + 8 > right[0]) return false;
    }
    return true;
  };
  for (const rotated of [false, true]) {
    for (let step = 1; step < count; step += 1) {
      const indices: number[] = [];
      for (let index = 0; index < count; index += step) indices.push(index);
      if (indices[indices.length - 1] !== count - 1) indices.push(count - 1);
      if (fits(indices, rotated)) return { indices, rotated };
    }
  }
  return { indices: [0, count - 1], rotated: true };
};

export const resolveSeries = (type: ChartType, y: string | string[], config: ChartSeriesConfig[] | undefined): ResolvedSeries[] => {
  const keys = Array.isArray(y) ? y : [y];
  return keys.map((key, index) => {
    const own = config?.find((item) => item.key === key);
    const kind: ChartMarkKind =
      type === 'scatter'
        ? 'point'
        : type === 'combo'
          ? (own?.type ?? (index === 0 ? 'bar' : 'line'))
          : type === 'bar'
            ? 'bar'
            : type === 'area'
              ? 'area'
              : 'line';
    return { key, label: own?.label ?? key, kind };
  });
};

/**
 * Indexes of the rows to draw. Line, area, scatter and combo reduce the first series with lttb when
 * there are more rows than maxPoints; every series then draws the rows that survive.
 */
export const drawnRows = (rows: ChartDatum[], firstKey: string | undefined, type: ChartType, maxPoints: number): number[] => {
  const all = rows.map((_row, index) => index);
  const reducible = type === 'line' || type === 'area' || type === 'scatter' || type === 'combo';
  if (!reducible || !firstKey || !Number.isFinite(maxPoints) || maxPoints < 3 || rows.length <= maxPoints) return all;
  const points = rows.map((row, index) => ({ x: index, y: finite(row[firstKey]) ?? 0 }));
  return lttb(points, Math.floor(maxPoints)).map((point) => point.x);
};

