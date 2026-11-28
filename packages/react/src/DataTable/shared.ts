/** Helpers shared by the DataTable entry, engine and column menu (one copy in the bundle). */
import { messagesFor } from '@forgekc/core';
import type { DataTableColumn, DataTableTexts } from '../DataTableEngine';

/** English defaults, resolved once for the whole entry. */
export const DATA_TABLE_TEXTS = messagesFor('datatable');

export const isThenable = (value: unknown): value is Promise<unknown> =>
  !!value && typeof (value as Promise<unknown>).then === 'function';

export const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message || fallback : fallback;

export const labelOf = <T>(column: DataTableColumn<T>): string =>
  typeof column.header === 'string' ? column.header : column.id;

/** Raw or `sortValue` value of a column, with the same semantics used by sorting and filters. */
export const columnValue = <T>(column: DataTableColumn<T>, row: T): unknown =>
  column.sortValue
    ? column.sortValue(row)
    : row != null && typeof row === 'object'
      ? (row as Record<string, unknown>)[column.id]
      : undefined;

/** One text lookup chain (prop, context registry, English defaults) for every DataTable string. */
export const textFor = (
  texts: DataTableTexts | undefined,
  ctxTexts: Record<string, string> | undefined,
  defaults: DataTableTexts
) =>
  <K extends keyof DataTableTexts>(key: K): string =>
    (texts?.[key] ?? ctxTexts?.['datatable.' + key] ?? defaults[key]) ?? '';
