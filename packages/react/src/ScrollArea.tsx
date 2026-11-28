'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type UIEvent
} from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';
type ScrollAreaPartsProps = PartsProps<'root'>;

export interface ScrollAreaProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    ScrollAreaPartsProps {
  /** Content that scrolls inside the region. */
  children?: ReactNode;
  /** Maximum block size as a CSS length or percentage; no limit by default. */
  maxHeight?: string;
  /** Maximum inline size as a CSS length or percentage; no limit by default. */
  maxWidth?: string;
  /** Axis or axes that can scroll; vertical by default. */
  orientation?: ScrollAreaOrientation;
  /** Shows gradient indicators on the edges that still have content. */
  shadows?: boolean;
  /** Accessible name of the region; without it no role is set. */
  label?: string;
}

type MoreContent = { start: boolean; end: boolean };

const hasMoreContent = (
  element: HTMLDivElement,
  orientation: ScrollAreaOrientation
): MoreContent => {
  const vertical = orientation !== 'horizontal';
  const horizontal = orientation !== 'vertical';
  const more: MoreContent = { start: false, end: false };

  if (vertical) {
    const offset = element.scrollTop;
    const remaining = element.scrollHeight - element.clientHeight - offset;
    more.start = offset > 1;
    more.end = remaining > 1;
  }

  if (horizontal) {
    const offset = Math.abs(element.scrollLeft);
    const remaining = element.scrollWidth - element.clientWidth - offset;
    more.start = more.start || offset > 1;
    more.end = more.end || remaining > 1;
  }

  return more;
};

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  inputProps,
  ref
) {
  const props = useDefaults('ScrollArea', inputProps);
  const part = useParts<'root'>('scroll-area', props);
  const {
    children,
    maxHeight,
    maxWidth,
    orientation = 'vertical',
    shadows = false,
    label,
    onScroll,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState<MoreContent>({ start: false, end: false });

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const applyMore = useCallback(
    (element: HTMLDivElement) => {
      const next = hasMoreContent(element, orientation);
      setMore((current) =>
        current.start === next.start && current.end === next.end ? current : next
      );
    },
    [orientation]
  );

  useEffect(() => {
    if (!shadows) return;
    const element = rootRef.current;
    if (!element) return;

    const update = () => applyMore(element);
    update();

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(update);
      observer.observe(element);
      const content = element.firstElementChild;
      if (content) observer.observe(content);
    }
    window.addEventListener('resize', update);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [applyMore, shadows]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    if (shadows) applyMore(event.currentTarget);
    onScroll?.(event);
  };

  const root = part('root');
  const rootStyle = {
    ...root.style,
    ...(maxHeight !== undefined ? { maxHeight } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {})
  };

  return withTooltip(
    <div
      {...rest}
      {...(label ? { role: 'region', 'aria-label': label } : {})}
      ref={setRootRef}
      className={root.className}
      tabIndex={rest.tabIndex ?? 0}
      data-fkc-orientation={orientation}
      data-fkc-more-start={shadows && more.start ? '' : undefined}
      data-fkc-more-end={shadows && more.end ? '' : undefined}
      style={rootStyle}
      onScroll={handleScroll}
    >
      {children}
    </div>,
    tooltip
  );
});

ScrollArea.displayName = 'ScrollArea';
