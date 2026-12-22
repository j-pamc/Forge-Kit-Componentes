'use client';

import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from 'react';

export interface VirtualWindowOptions {
  count: number;
  enabled: boolean;
  /** The scrolling element (the listbox). */
  listRef: RefObject<HTMLElement | null>;
  /** Rows rendered beyond the viewport on each side. */
  overscan?: number;
  /** Row height used until the first rendered option is measured. */
  estimate?: number;
  /** Selector of a rendered row used to measure the row height. */
  rowSelector?: string;
}

export interface VirtualWindow {
  start: number;
  end: number;
  /** Spacer sizes in px that stand in for the rows that are not rendered. */
  padStart: number;
  padEnd: number;
  onScroll: () => void;
  /** Scrolls so that row `index` is fully inside the viewport. */
  scrollToIndex: (index: number) => void;
}

/** Fixed-height windowing for option lists (R6): only the visible rows are in the DOM. */
export function useVirtualWindow({
  count,
  enabled,
  listRef,
  overscan = 6,
  estimate = 32,
  rowSelector = '[role="option"]'
}: VirtualWindowOptions): VirtualWindow {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [rowHeight, setRowHeight] = useState(estimate);
  const [padTop, setPadTop] = useState(0);

  // Sync measurements after every render; setState only fires when a value changed.
  useLayoutEffect(() => {
    const node = listRef.current;
    if (!enabled || !node) return;
    if (node.scrollTop !== scrollTop) setScrollTop(node.scrollTop);
    if (node.clientHeight !== viewport) setViewport(node.clientHeight);
    // Container padding shifts every offset, so it must be measured, not assumed zero.
    const paddingTop = Number.parseFloat(getComputedStyle(node).paddingBlockStart) || 0;
    if (Math.abs(paddingTop - padTop) > 0.5) setPadTop(paddingTop);
    const first = node.querySelector<HTMLElement>(rowSelector);
    // Row pitch = height + the gap below it (cards are spaced with margin, table rows have none).
    const gap = first ? Number.parseFloat(getComputedStyle(first).marginBlockEnd) || 0 : 0;
    const height = first ? first.getBoundingClientRect().height + gap : 0;
    if (height > 0 && Math.abs(height - rowHeight) > 0.5) setRowHeight(height);
  });

  // The viewport changes on window/container resize, not only on scroll.
  useEffect(() => {
    if (!enabled) return;
    const node = listRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      const next = node.clientHeight;
      setViewport((current) => (next === current ? current : next));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, listRef]);

  const onScroll = useCallback(() => {
    const node = listRef.current;
    if (node) setScrollTop(node.scrollTop);
  }, [listRef]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const node = listRef.current;
      if (!node || index < 0) return;
      const style = getComputedStyle(node);
      const before = Number.parseFloat(style.paddingBlockStart) || 0;
      const after = Number.parseFloat(style.paddingBlockEnd) || 0;
      const top = index * rowHeight;
      if (top < node.scrollTop) node.scrollTop = top;
      else if (before + top + rowHeight + after > node.scrollTop + node.clientHeight) {
        node.scrollTop = before + top + rowHeight + after - node.clientHeight;
      }
    },
    [listRef, rowHeight]
  );

  // A row height of 0 (or less) would divide by zero: measure with at least one pixel.
  const unit = Math.max(1, rowHeight);
  const view = viewport || unit * 10;
  const scrolled = Math.max(0, scrollTop - padTop);
  const start = enabled ? Math.max(0, Math.floor(scrolled / unit) - overscan) : 0;
  const end = enabled ? Math.min(count, Math.ceil((scrolled + view) / unit) + overscan) : count;
  return {
    start,
    end,
    padStart: enabled ? start * rowHeight : 0,
    padEnd: enabled ? Math.max(0, count - end) * rowHeight : 0,
    onScroll,
    scrollToIndex
  };
}
