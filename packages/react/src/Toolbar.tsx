'use client';

import {
  Children,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { createRovingFocus } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { isRtl } from './dir';
import { Icon } from './Icon';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';

export type ToolbarOrientation = 'horizontal' | 'vertical';
export type ToolbarSize = 'sm' | 'md' | 'lg';
export type ToolbarPart =
  | 'items'
  | 'item'
  | 'more'
  | 'more-icon'
  | 'overflow'
  | 'overflowitem';
type ToolbarPartsProps = PartsProps<ToolbarPart>;

export interface ToolbarProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'role' | 'aria-label' | 'aria-orientation'
  >,
    ToolbarPartsProps {
  /** Accessible name of the toolbar. */
  label: string;
  /** Layout direction and the arrow-key axis. */
  orientation?: ToolbarOrientation;
  /** Focusable controls placed in the toolbar. */
  children?: ReactNode;
  /** Gap and padding token. */
  size?: ToolbarSize;
  /** Overrides for the overflow button text. */
  texts?: { more?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('toolbar');

/** Controls participate in one tab stop through the roving-focus primitive. */
const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  inputProps,
  ref
) {
  const props = useDefaults('Toolbar', inputProps);
  const part = useParts<ToolbarPart>('toolbar', props);
  const {
    label,
    orientation = 'horizontal',
    children,
    size = 'md',
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('Toolbar', rootRef, color, background);
  const itemsRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const rovingRef = useRef<ReturnType<typeof createRovingFocus> | null>(null);
  const [visibleCount, setVisibleCount] = useState(() => Children.count(children));
  const [overflowOpen, setOverflowOpen] = useState(false);

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const roving = createRovingFocus(root, {
      selector: FOCUSABLE,
      orientation,
      direction: isRtl(root) ? 'rtl' : 'ltr'
    });
    rovingRef.current = roving;
    return () => {
      roving.destroy();
      rovingRef.current = null;
    };
  }, [orientation]);

  // Children can change without changing orientation: keep the single tab stop in step.
  useEffect(() => {
    rovingRef.current?.update();
  }, [children, visibleCount, overflowOpen]);

  const itemCount = Children.count(children);
  useEffect(() => {
    setVisibleCount(itemCount);
    setOverflowOpen(false);
  }, [itemCount]);

  // ResizeObserver decides how many controls fit; without one everything stays visible.
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const root = rootRef.current;
    const items = itemsRef.current;
    if (!root || !items) return;

    const measure = () => {
      const available = root.clientWidth;
      const nodes = Array.from(items.children) as HTMLElement[];
      if (available <= 0 || nodes.length === 0) {
        setVisibleCount(nodes.length);
        return;
      }
      const moreWidth = moreRef.current?.offsetWidth ?? 0;
      let used = moreWidth;
      let fits = 0;
      for (const node of nodes) {
        const width = node.offsetWidth;
        if (used + width > available) break;
        used += width;
        fits += 1;
      }
      setVisibleCount(Math.max(1, fits));
    };

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(items);
    measure();
    return () => observer.disconnect();
  }, [itemCount, orientation]);

  const allItems = Children.toArray(children);
  const visibleItems = allItems.slice(0, visibleCount);
  const hiddenItems = allItems.slice(visibleCount);
  const hasOverflow = hiddenItems.length > 0;
  const moreText = texts?.more ?? ctxTexts?.['toolbar.more'] ?? DEFAULT_TEXTS.more;
  const root = part('root', { style: colorStyle('toolbar', color, background) });
  const itemsPart = part('items');
  const item = part('item');
  const more = part('more');
  const moreIcon = part('more-icon');
  const overflow = part('overflow');
  const overflowItem = part('overflowitem');

  return withTooltip(
    <div
      ref={setRootRef}
      {...rest}
      className={root.className}
      style={root.style}
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      data-fkc-orientation={orientation}
      data-fkc-size={size}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && overflowOpen) {
          setOverflowOpen(false);
          moreRef.current?.focus();
        }
        rest.onKeyDown?.(event);
      }}
    >
      <div {...itemsPart} ref={itemsRef}>
        {visibleItems.map((child, index) => (
          <span {...item} key={index}>
            {child}
          </span>
        ))}
      </div>
      {hasOverflow ? (
        <>
          <button
            ref={moreRef}
            type="button"
            className={more.className}
            style={more.style}
            aria-label={moreText}
            aria-haspopup="menu"
            aria-expanded={overflowOpen}
            onClick={() => setOverflowOpen((open) => !open)}
          >
            <Icon name="more-horizontal" size="sm" {...moreIcon} />
          </button>
          {overflowOpen ? (
            <div {...overflow} role="menu" aria-label={moreText}>
              {hiddenItems.map((child, index) => (
                <div {...overflowItem} role="none" key={index}>
                  {child}
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>,
    tooltip
  );
});

Toolbar.displayName = 'Toolbar';
