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
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type UIEvent
} from 'react';
import { applyFilters, type FilterField, type FilterState } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { useVirtualWindow } from './useVirtualWindow';
import type { FilterBarProps } from './FilterBar';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type VirtualListPart = 'spacer' | 'item';
type VirtualListPartsProps = PartsProps<VirtualListPart>;

export interface VirtualListProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    VirtualListPartsProps {
  /** The full ordered list of rows, however long. */
  items: unknown[];
  /** Stable identity of a row, used as the React key. */
  getKey: (item: unknown, index: number) => string;
  /** Content of one row, rendered only while the row is in the window. */
  renderItem: (item: unknown, index: number) => ReactNode;
  /** A `<FilterBar fields={…} />` element rendered above the list; cloned with `value`, `onChange` and `count`. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Fixed row height in pixels. */
  itemHeight?: number;
  /** Height of the scrolling viewport in pixels. */
  height?: number;
  /** Rows rendered beyond each edge of the viewport. */
  overscan?: number;
  /** Accessible name of the list; defaults to the registry text. */
  label?: string;
  /** Called with the row index whenever the active row moves. */
  onActiveChange?: (index: number) => void;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('virtualList');

export const VirtualList = forwardRef<HTMLDivElement, VirtualListProps>(function VirtualList(
  inputProps,
  ref
) {
  const props = useDefaults('VirtualList', inputProps);
  const part = useParts<VirtualListPart>('virtual-list', props);
  const {
    items,
    getKey,
    renderItem,
    filterBar,
    filters,
    defaultFilters,
    onFiltersChange,
    itemHeight = 40,
    height = 320,
    overscan = 6,
    label,
    onActiveChange,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    onKeyDown,
    onScroll,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const listRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const [active, setActive] = useState(0);
  const warnedTallRow = useRef(false);

  // Rows are opaque, so the fields come from the composed FilterBar element.
  const filterFields = useMemo<FilterField[]>(
    () => filterBar?.props.fields ?? [],
    [filterBar]
  );

  const filtersControlled = filters !== undefined;
  const [innerFilters, setInnerFilters] = useState<FilterState>(
    () => defaultFilters ?? { search: '', filters: [] }
  );
  const filterState = filters ?? innerFilters;
  const commitFilters = (next: FilterState) => {
    if (!filtersControlled) setInnerFilters(next);
    onFiltersChange?.(next);
  };

  // Rows are opaque, so filtering only runs with explicit fields.
  const visibleItems = useMemo(
    () => (filterFields.length > 0 ? applyFilters(items, filterFields, filterState) : items),
    [items, filterFields, filterState]
  );

  const activeIndex = visibleItems.length === 0 ? -1 : Math.min(active, visibleItems.length - 1);
  const windowing = useVirtualWindow({
    count: visibleItems.length,
    enabled: visibleItems.length > 0,
    listRef,
    overscan,
    estimate: itemHeight,
    rowSelector: '[role="listitem"]'
  });

  const { onScroll: syncScroll } = windowing;

  // A shorter list cannot leave the scroll position past its new end.
  useEffect(() => {
    const node = listRef.current;
    if (!node) return;
    const maxTop = Math.max(0, visibleItems.length * itemHeight - height);
    if (node.scrollTop > maxTop) {
      node.scrollTop = maxTop;
      syncScroll();
    }
  }, [visibleItems, itemHeight, height, syncScroll]);

  // The fixed row height is what windowing needs, but a taller row would be clipped by the CSS.
  // Measure the rendered rows and warn once so the caller can raise itemHeight.
  useLayoutEffect(() => {
    if (process.env.NODE_ENV === 'production' || warnedTallRow.current) return;
    const node = listRef.current;
    if (!node) return;
    const rendered = node.querySelectorAll<HTMLElement>('.fkc-virtual-list__item');
    for (const row of rendered) {
      if (row.scrollHeight > itemHeight) {
        warnedTallRow.current = true;
        console.warn(
          `[ForgeKC] <VirtualList> row taller than itemHeight (${row.scrollHeight}px > ${itemHeight}px); raise itemHeight.`
        );
        break;
      }
    }
  });

  const pageSize = itemHeight > 0 ? Math.max(1, Math.floor(height / itemHeight)) : 1;
  const rowId = (index: number) => `${baseId}-row-${index}`;

  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(visibleItems.length - 1, index));
    setActive(next);
    windowing.scrollToIndex(next);
    onActiveChange?.(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (visibleItems.length === 0) return;
    let next: number | null = null;
    if (event.key === 'ArrowDown') next = activeIndex + 1;
    else if (event.key === 'ArrowUp') next = activeIndex - 1;
    else if (event.key === 'PageDown') next = activeIndex + pageSize;
    else if (event.key === 'PageUp') next = activeIndex - pageSize;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = visibleItems.length - 1;
    if (next === null) return;
    event.preventDefault();
    moveTo(next);
  };

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    onScroll?.(event);
    windowing.onScroll();
  };

  const root = part('root', { style: colorStyle('virtual-list', props.color, props.background) });
  const hasOwnBlockSize =
    root.style?.blockSize !== undefined || root.style?.height !== undefined;

  const setListRef = useCallback(
    (node: HTMLDivElement | null) => {
      listRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const rows: ReactNode[] = [];
  for (let index = windowing.start; index < windowing.end && index < visibleItems.length; index++) {
    const item = visibleItems[index];
    rows.push(
      <div
        key={getKey(item, index)}
        id={rowId(index)}
        role="option"
        aria-selected={index === activeIndex}
        className={part('item').className}
        style={{ ...part('item').style, blockSize: itemHeight }}
        aria-setsize={visibleItems.length}
        aria-posinset={index + 1}
        data-fkc-active={index === activeIndex ? '' : undefined}
      >
        {renderItem(item, index)}
      </div>
    );
  }

  const list = (
    <div
      {...rest}
      ref={setListRef}
      role="listbox"
      tabIndex={0}
      aria-label={label ?? ctxTexts?.['virtualList.label'] ?? DEFAULT_TEXTS.label}
      aria-activedescendant={activeIndex >= 0 ? rowId(activeIndex) : undefined}
      className={root.className}
      onKeyDown={handleKeyDown}
      onScroll={handleScroll}
      style={{ ...root.style, ...(hasOwnBlockSize ? {} : { blockSize: height }) }}
    >
      {visibleItems.length > 0 ? (
        <>
          <div
            className={part('spacer').className}
            aria-hidden="true"
            style={{ ...part('spacer').style, blockSize: windowing.padStart }}
          />
          {rows}
          <div
            className={part('spacer').className}
            aria-hidden="true"
            style={{ ...part('spacer').style, blockSize: windowing.padEnd }}
          />
        </>
      ) : null}
    </div>
  );

  if (!filterBar) return list;

  return (
    <div className="fkc-virtual-list-container">
      <div className="fkc-virtual-list__filter-bar">
        {cloneElement(filterBar, {
          value: filterState,
          onChange: commitFilters,
          count: visibleItems.length
        })}
      </div>
      {list}
    </div>
  );
});

VirtualList.displayName = 'VirtualList';
