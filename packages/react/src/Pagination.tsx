'use client';

import { useEffect, useState, type HTMLAttributes } from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { Select } from './Select';
import { messagesFor } from '@forgekc/core';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type PaginationPart =
  | 'list'
  | 'item'
  | 'page'
  | 'prev'
  | 'next'
  | 'ellipsis'
  | 'size'
  | 'total'
  | 'status';
type PaginationPartsProps = PartsProps<PaginationPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root `<nav>` receives `className`/`style` and every other DOM prop
 * (`id`, `aria-*`, `data-*`, …); each part accepts `classNames.<part>` and `styles.<part>`.
 */
export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>,
    PaginationPartsProps {
  /** Total number of items. */
  total: number;
  /** Current page, starting at 1 (controlled). */
  page?: number;
  /** Initial page when uncontrolled (default 1). */
  defaultPage?: number;
  /** Items per page. */
  pageSize?: number;
  /** Choices for the page-size select. */
  pageSizeOptions?: number[];
  /** Called with the new page. */
  onChange?: (page: number) => void;
  /** Called with the new page size. */
  onPageSizeChange?: (size: number) => void;
  /** Pages shown around the current one. */
  siblings?: number;
  /** Pages pinned at each end. */
  boundaries?: number;
  /** Compact layout with fewer controls (also applied automatically on small screens). */
  compact?: boolean;
  /** Shows the total count. */
  showTotal?: boolean;
  /**
   * The total is unknown (cursor paging): only Previous, the current page and Next are shown, and Next
   * is enabled when `hasNext` is true. `total` is then only used as a lower bound and is not displayed.
   */
  hasNext?: boolean;
  /** Nav landmark name (defaults to the pagination.nav text). */
  label?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('pagination');

type Entry = number | 'ellipsis';

/** Windowed page list: boundaries at the ends, siblings around the current page. */
function buildPages(page: number, pages: number, siblings: number, boundaries: number): Entry[] {
  const candidates = new Set<number>([1, pages, page]);
  for (let offset = 1; offset <= siblings; offset++) {
    candidates.add(page - offset);
    candidates.add(page + offset);
  }
  for (let boundary = 1; boundary <= boundaries; boundary++) {
    candidates.add(boundary);
    candidates.add(pages - boundary + 1);
  }
  const sorted = [...candidates].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  const entries: Entry[] = [];
  let previous = 0;
  for (const n of sorted) {
    if (previous && n - previous === 2) {
      // A single hidden page is never worth an ellipsis: show it instead.
      entries.push(previous + 1);
    } else if (previous && n - previous > 1) {
      entries.push('ellipsis');
    }
    entries.push(n);
    previous = n;
  }
  return entries;
}

/** A23 pagination (spec/components/Pagination.md): window, live region, sizes. */
export function Pagination(inputProps: PaginationProps) {
  const props = useDefaults('Pagination', inputProps);
  const part = useParts<PaginationPart>('pagination', props);
  const {
    total,
    page: pageProp,
    defaultPage = 1,
    pageSize = 10,
    pageSizeOptions,
    onChange: onChangeProp,
    onPageSizeChange,
    siblings = 1,
    boundaries = 1,
    compact = false,
    showTotal = false,
    hasNext,
    label,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const [innerPage, setInnerPage] = useState(defaultPage);
  const page = pageProp ?? innerPage;
  const onChange = (next: number) => {
    if (pageProp === undefined) setInnerPage(next);
    onChangeProp?.(next);
  };
  const { texts: ctxTexts } = useForgeKC();
  const text = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`pagination.${key}`] ?? DEFAULT_TEXTS[key];

  const sizes =
    !pageSizeOptions || pageSizeOptions.length === 0
      ? []
      : pageSizeOptions.includes(pageSize)
        ? pageSizeOptions
        : [...pageSizeOptions, pageSize].sort((a, b) => a - b);

  const open = hasNext !== undefined;
  const safeTotal = Number.isFinite(total) ? Math.max(0, total) : 0;
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 10;
  const pages = open
    ? Math.max(1, page) + (hasNext ? 1 : 0)
    : Math.max(1, Math.ceil(safeTotal / safePageSize));
  const current = Math.min(Math.max(page, 1), pages);

  // An uncontrolled default beyond the last page is clamped once the page count is known.
  useEffect(() => {
    if (pageProp === undefined && innerPage > pages) setInnerPage(pages);
  }, [pages, innerPage, pageProp]);
  const entries = open ? [current] : buildPages(current, pages, siblings, boundaries);
  const status = open ? `${text('page')} ${current}` : `${text('page')} ${current} ${text('of')} ${pages}`;

  const go = (next: number) => {
    const clamped = Math.min(Math.max(next, 1), pages);
    if (clamped !== current) onChange?.(clamped);
  };

  const root = part('root', { style: colorStyle('pagination', props.color, props.background) });
  const list = part('list');
  const item = part('item');
  const pagePart = part('page');
  const prev = part('prev');
  const nextPart = part('next');
  const ellipsis = part('ellipsis');
  const size = part('size');
  const totalPart = part('total');
  const statusPart = part('status');

  return (
    <nav
      {...rest}
      className={root.className}
      style={root.style}
      aria-label={label ?? rest['aria-label'] ?? text('nav')}
      data-fkc-current={String(current)}
      data-fkc-compact={compact ? '' : undefined}
    >
      <button
        type="button"
        className={prev.className}
        style={prev.style}
        aria-label={text('prev')}
        disabled={current <= 1}
        onClick={() => go(current - 1)}
      >
        <Icon name="chevron-left" size="sm" directional />
      </button>

      <ul className={list.className} style={list.style}>
        {entries.map((entry, index) =>
          typeof entry === 'number' ? (
            <li className={item.className} style={item.style} key={entry}>
              <button
                type="button"
                className={pagePart.className}
                style={pagePart.style}
                aria-current={entry === current ? 'page' : undefined}
                aria-label={open ? `${text('page')} ${entry}` : `${text('page')} ${entry} ${text('of')} ${pages}`}
                onClick={() => go(entry)}
              >
                {entry}
              </button>
            </li>
          ) : (
            <li
              className={item.className}
              style={item.style}
              key={`ellipsis-${index}`}
              aria-hidden="true"
            >
              <span className={ellipsis.className} style={ellipsis.style} aria-hidden="true">…</span>
            </li>
          )
        )}
      </ul>

      <button
        type="button"
        className={nextPart.className}
        style={nextPart.style}
        aria-label={text('next')}
        disabled={current >= pages}
        onClick={() => go(current + 1)}
      >
        <Icon name="chevron-right" size="sm" directional />
      </button>

      {sizes.length > 0 ? (
        <Select
          className={size.className}
          style={size.style}
          size="sm"
          aria-label={text('pageSize')}
          options={sizes.map((n) => ({ value: String(n), label: String(n) }))}
          value={String(pageSize)}
          onChange={(v) => v && onPageSizeChange?.(Number(v))}
        />
      ) : null}

      {showTotal && !open ? (
        <span className={totalPart.className} style={totalPart.style}>
          {text('total')}: {total}
        </span>
      ) : null}

      <span className={statusPart.className} style={statusPart.style} aria-live="polite">
        {status}
      </span>
    </nav>
  );
}

Pagination.displayName = 'Pagination';
