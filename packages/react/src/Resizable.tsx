'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { useHydrating } from './shared/hydration';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ResizableOrientation = 'horizontal' | 'vertical';
export type ResizablePart = 'start' | 'handle' | 'end';
type ResizablePartsProps = PartsProps<ResizablePart>;

export interface ResizableProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>,
    ResizablePartsProps {
  start?: ReactNode;
  end?: ReactNode;
  orientation?: ResizableOrientation;
  /** Controlled percentage of the start pane. */
  value?: number;
  /** Initial percentage of the start pane when uncontrolled. Default 50. */
  defaultValue?: number;
  /** Called with the clamped percentage after a change. */
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  persist?: string;
  disabled?: boolean;
  separatorLabel?: string;
  /** Stack the panes (and hide the splitter) on small viewports. Default true. */
  responsiveCollapse?: boolean;
  className?: string;
}

const STORAGE_PREFIX = 'fkc-resizable:';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function readStored(key: string | undefined, fallback: number, min: number, max: number): number {
  if (!key || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return fallback;
    const value = Number(JSON.parse(raw));
    return Number.isFinite(value) ? clamp(value, min, max) : fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key: string | undefined, value: number): void {
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Storage is optional; the splitter still works without it.
  }
}

/** APG Window Splitter with keyboard, pointer and optional local persistence (T8.4). */
export function Resizable(inputProps: ResizableProps) {
  const props = useDefaults('Resizable', inputProps);
  const part = useParts<ResizablePart>('resizable', props);
  const {
    start,
    end,
    orientation = 'horizontal',
    value,
    defaultValue,
    min = 10,
    max = 90,
    step = 2,
    persist,
    disabled,
    separatorLabel,
    responsiveCollapse = true,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts } = useForgeKC();
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const controlledValue = value;
  const initialValue = defaultValue ?? 50;
  const fallback = clamp(Number.isFinite(initialValue) ? initialValue : 50, low, high);
  const hydrating = useHydrating();
  const [innerSize, setInnerSize] = useState(() => (hydrating ? fallback : readStored(persist, fallback, low, high)));
  // After hydration, pick up the stored size the server could not read.
  const restored = useRef(!hydrating);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (persist) setInnerSize(readStored(persist, fallback, low, high));
  }, [persist, fallback, low, high]);
  const current = clamp(controlledValue ?? innerSize, low, high);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const horizontal = orientation === 'horizontal';
  const label = separatorLabel ?? texts?.['resizable.separator'] ?? 'Resize panels';

  const applySize = (next: number) => {
    const clamped = clamp(next, low, high);
    if (controlledValue === undefined) {
      setInnerSize(clamped);
      if (persist) writeStored(persist, clamped);
    }
    props.onChange?.(clamped);
  };

  const isRtl = () => {
    const dir =
      rootRef.current?.closest('[dir]')?.getAttribute('dir') ??
      document.documentElement.getAttribute('dir');
    return dir === 'rtl';
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rtl = horizontal && isRtl();
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        if (horizontal) next = current + (rtl ? -step : step);
        break;
      case 'ArrowLeft':
        if (horizontal) next = current + (rtl ? step : -step);
        break;
      case 'ArrowDown':
        if (!horizontal) next = current + step;
        break;
      case 'ArrowUp':
        if (!horizontal) next = current - step;
        break;
      case 'Home':
        next = low;
        break;
      case 'End':
        next = high;
        break;
      default:
        return;
    }
    if (next !== null) {
      event.preventDefault();
      applySize(next);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    dragging.current = true;
    setIsDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || !dragging.current) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    // The start pane sits on the right in right-to-left, so the size grows from the right edge.
    const percent = horizontal
      ? (((isRtl() ? rect.right - event.clientX : event.clientX - rect.left)) / rect.width) * 100
      : ((event.clientY - rect.top) / rect.height) * 100;
    if (Number.isFinite(percent)) applySize(percent);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    setIsDragging(false);
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  const root = part('root', {
    style: { '--fkc-resizable-size': `${current}%` } as CSSProperties
  });
  const startPart = part('start');
  const handle = part('handle');
  const endPart = part('end');

  // The canonical callback stays in `rest`; the explicit undefined keeps it off the DOM element.
  return withTooltip(
    <div
      {...rest}
      onChange={void 0}
      ref={rootRef}
      className={root.className}
      data-fkc-orientation={orientation}
      data-fkc-responsive={responsiveCollapse ? '' : undefined}
      data-fkc-dragging={isDragging ? '' : undefined}
      style={root.style}
    >
      <div {...startPart} tabIndex={0}>
        {start}
      </div>
      <div
        {...handle}
        role="separator"
        tabIndex={disabled ? -1 : 0}
        aria-orientation={horizontal ? 'vertical' : 'horizontal'}
        aria-valuemin={low}
        aria-valuemax={high}
        aria-valuenow={Math.round(current)}
        aria-label={label}
        aria-disabled={disabled || undefined}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => {
          if (!disabled) applySize(fallback);
        }}
      />
      <div {...endPart} tabIndex={0}>
        {end}
      </div>
    </div>,
    tooltip
  );
}

Resizable.displayName = 'Resizable';

