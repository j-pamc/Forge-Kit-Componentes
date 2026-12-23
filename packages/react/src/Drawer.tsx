'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent as ReactSyntheticEvent
} from 'react';
import { defaultMessages } from '@forgekc/core';
import { useForgeKC } from './context';
import { handleFooterKeyDown, NativeDialog } from './dialog-frame';
import { Button } from './Button';
import { CloseButton } from './CloseButton';
import { colorStyle, useContrastWarning } from './color-props';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';

export type DrawerPart =
  | 'header'
  | 'heading'
  | 'title'
  | 'description'
  | 'close'
  | 'body'
  | 'footer'
  | 'separator';
export type DrawerSide = 'start' | 'end' | 'top' | 'bottom';
/** `xl` is kept as a legacy alias for consumers migrating from Dialog. */
export type DrawerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
/** `closing` keeps the panel in the top layer until its exit transition ends; `closed` is the last paint before unmount. */
export type DrawerState = 'open' | 'closing' | 'closed';
export type DrawerAction = {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
};

export interface DrawerProps extends PartsProps<DrawerPart> {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Heading; also the accessible name. */
  title?: string;
  /** Short secondary line under the title, linked with aria-describedby. */
  description?: string;
  /** start/end flip automatically in RTL via logical CSS. */
  side?: DrawerSide;
  /** Panel width for the side drawers (height for top/bottom); `full` fills the viewport. */
  size?: DrawerSize;
  /** Modal (inert page behind) when true. */
  modal?: boolean;
  /** Closes with a swipe gesture on touch screens. */
  swipeToClose?: boolean;
  /** Lets the user drag the panel edge to resize it. */
  resizable?: boolean;
  /** Storage key that remembers the resized size in localStorage. */
  persist?: string;
  /** Element focused when the drawer opens. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Element focused on close (default: the opener). */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Sticky actions area, pinned below the scrolling body. */
  footer?: ReactNode;
  /** Literal footer actions, for example Cancel and Save; each one requests close. */
  footerActions?: DrawerAction[];
  /** Text colour, token name (`--my-token`) or CSS colour; feeds `--fkc-drawer-fg`. */
  color?: string;
  /** Surface colour, token name or CSS colour; feeds `--fkc-drawer-bg`. */
  background?: string;
  'aria-label'?: string;
  children?: ReactNode;
}

// Keep in sync with the --fkc-size-* reads in the drawer stylesheet.
const DEFAULT_SIZE: Record<DrawerSize, number> = {
  sm: 320,
  md: 480,
  lg: 640,
  xl: 896,
  full: 480
};
const MIN = 160;
const MAX = 800;
const STEP = 16;
const SWIPE_THRESHOLD = 40;
const DRAG_MIN = 10;
const STORAGE_KEY = 'fkc-drawer-size';
/** Slightly longer than the 180ms exit token, so a dropped transitionend never strands the panel. */
const EXIT_FALLBACK_MS = 240;
/** Reduced motion is a short opacity fade; keep the fallback just above it. */
const REDUCED_EXIT_FALLBACK_MS = 180;
const EXIT_PROPERTIES = new Set(['translate', 'transform', 'opacity']);

const clamp = (value: number) => Math.min(Math.max(value, MIN), MAX);
const isRtl = () => typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
const reducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Restores the persisted size; corrupt/missing data falls back to the default. */
function restoreSize(key: string | undefined, fallback: number): number {
  if (!key) return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const stored = Number((JSON.parse(raw) as Record<string, unknown>)[key]);
    return Number.isFinite(stored) && stored >= MIN && stored <= MAX ? stored : fallback;
  } catch {
    return fallback;
  }
}

function persistSize(key: string, value: number): void {
  try {
    let data: Record<string, unknown> = {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) data = JSON.parse(raw) as Record<string, unknown>;
    data[key] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable or full — resizing still works for the session */
  }
}

/* One page lock for any number of open drawers. The inline property is a fallback for browsers
   without scrollbar-gutter; the stylesheet always locks overflow and reserves the gutter. */
let scrollLocks = 0;
let previousGap = '';
function lockScroll(root: HTMLElement): () => void {
  if (scrollLocks === 0) previousGap = root.style.getPropertyValue('--fkc-drawer-scrollbar-gap');
  scrollLocks += 1;
  const width = Math.max(0, window.innerWidth - root.clientWidth);
  root.style.setProperty('--fkc-drawer-scrollbar-gap', `${width}px`);
  return () => {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) {
      if (previousGap) root.style.setProperty('--fkc-drawer-scrollbar-gap', previousGap);
      else root.style.removeProperty('--fkc-drawer-scrollbar-gap');
    }
  };
}

/**
 * Drawer: a side or bottom panel for navigation and contextual editing. Unlike a centered Dialog,
 * it docks to a viewport edge and slides back there on exit (after the transition has played).
 */
export const Drawer = forwardRef<HTMLDialogElement, DrawerProps>(function Drawer(
  inputProps,
  ref
) {
  const props = useDefaults('Drawer', inputProps);
  const part = useParts<DrawerPart>('drawer', props);
  const {
    open = false,
  onOpenChange,
  title,
  description,
  side = 'start',
  size = 'md',
  modal = true,
  swipeToClose = false,
  resizable = false,
  persist,
  initialFocus,
  returnFocus,
  footer,
  footerActions,
  color,
  background,
  // Consumed by useParts; kept out of the DOM rest props.
  className: _className,
  style: _style,
  classNames: _classNames,
  styles: _styles,
  unstyled: _unstyled,
  tooltip,
  'aria-label': ariaLabel,
  children,
  ...rest
} = props;
  const { texts: ctxTexts } = useForgeKC();
  const titleId = useId();
  const descriptionId = useId();
  const closeLabel = ctxTexts?.['dialog.close'] ?? defaultMessages['dialog.close'];
  const rootRef = useRef<HTMLDialogElement>(null);
  const setRootRef = useCallback(
    (node: HTMLDialogElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('Drawer', rootRef, color, background);
  const root = part('root');

  // `mounted` outlives `state === 'closed'` for one paint so the native frame can close and
  // return focus before the element leaves the document.
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<DrawerState>(open ? 'open' : 'closed');
  const stateRef = useRef(state);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyState = (next: DrawerState) => {
    stateRef.current = next;
    setState(next);
  };
  const clearTimers = () => {
    if (exitTimer.current !== null) clearTimeout(exitTimer.current);
    exitTimer.current = null;
  };
  const finishExit = () => {
    if (stateRef.current !== 'closing') return;
    clearTimers();
    applyState('closed');
  };

  // Unmount the panel only once 'closed' is committed: the native frame's effect (a child, so it
  // runs first) has then closed the dialog and returned focus. A timer could win the race and
  // remove the dialog while it was still open, dropping focus on <body>.
  useEffect(() => {
    if (state === 'closed' && !open) setMounted(false);
  }, [state, open]);

  useEffect(() => {
    clearTimers();
    if (open) {
      setMounted(true);
      applyState('open');
    } else if (stateRef.current === 'open' || stateRef.current === 'closing') {
      applyState('closing');
      exitTimer.current = setTimeout(
        finishExit,
        reducedMotion() ? REDUCED_EXIT_FALLBACK_MS : EXIT_FALLBACK_MS
      );
    }
    return clearTimers;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- finishExit only touches refs and setters
  }, [open]);

  const dialogOpen = state !== 'closed';
  useEffect(() => {
    // A non-modal drawer must leave the page scrollable (spec: "page stays interactive").
    if (!dialogOpen || !modal) return;
    return lockScroll(document.documentElement);
  }, [dialogOpen, modal]);

  // Server and first client render use the default size; a saved size is applied after mount.
  const fallback = DEFAULT_SIZE[size] ?? DEFAULT_SIZE.md;
  const [sizePx, setSizePx] = useState(fallback);
  const latestSize = useRef(sizePx);
  useEffect(() => {
    const next = restoreSize(persist, fallback);
    latestSize.current = next;
    setSizePx(next);
  }, [persist, fallback]);

  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const resizeRef = useRef<{ pointerId: number; x: number; y: number; size: number } | null>(null);

  const commit = (value: number) => {
    const next = clamp(value);
    latestSize.current = next;
    setSizePx(next);
    if (persist) persistSize(persist, next);
  };

  // The separator sits on the panel's inner edge: pulling it away grows the panel.
  const growSign = () => {
    const bySide = side === 'end' || side === 'bottom' ? -1 : 1;
    const byDir = isRtl() && (side === 'start' || side === 'end') ? -1 : 1;
    return bySide * byDir;
  };

  const onSeparatorKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!resizable) return;
    if (event.key === 'Home') {
      event.preventDefault();
      commit(MIN);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      commit(MAX);
      return;
    }
    let delta = 0;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') delta = STEP;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') delta = -STEP;
    if (delta !== 0) {
      event.preventDefault();
      commit(sizePx + delta * growSign());
    }
  };

  const onSeparatorPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizable) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    resizeRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      size: latestSize.current
    };
  };

  const onSeparatorPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = resizeRef.current;
    if (!start || event.pointerId !== start.pointerId) return;
    const delta =
      side === 'start' || side === 'end' ? event.clientX - start.x : event.clientY - start.y;
    commit(start.size + delta * growSign());
  };

  const onSeparatorPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = resizeRef.current;
    if (!start || event.pointerId !== start.pointerId) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    resizeRef.current = null;
    commit(latestSize.current);
  };

  const requestClose = () => {
    if (stateRef.current !== 'open') return;
    onOpenChange?.(false);
  };

  // A drag from the panel (not from a field or a button) past 40px towards its closing edge.
  const onPointerDown = (event: ReactPointerEvent<HTMLDialogElement>) => {
    if (!swipeToClose || stateRef.current !== 'open') return;
    if (
      (event.target as HTMLElement).closest(
        'input, textarea, select, button, a, [contenteditable="true"]'
      )
    )
      return;
    dragRef.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDialogElement>) => {
    const start = dragRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    let closing: number;
    if (side === 'start') closing = isRtl() ? dx : -dx;
    else if (side === 'end') closing = isRtl() ? -dx : dx;
    else if (side === 'top') closing = -dy;
    else closing = dy;
    if (closing >= SWIPE_THRESHOLD) {
      dragRef.current = null;
      setDragging(false);
      requestClose();
      return;
    }
    setDragging(closing >= DRAG_MIN);
  };
  const onPointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const onMotionEnd = (event: ReactSyntheticEvent<HTMLDialogElement>) => {
    if (stateRef.current !== 'closing' || event.target !== event.currentTarget) return;
    const property =
      'propertyName' in event
        ? String(event.propertyName)
        : 'animationName' in event
          ? String(event.animationName)
          : '';
    if (property && !EXIT_PROPERTIES.has(property)) return;
    finishExit();
  };

  const vertical = side === 'start' || side === 'end';
  const rootStyle: CSSProperties = {
    ...(resizable
      ? vertical
        ? { inlineSize: `${sizePx}px` }
        : { blockSize: `${sizePx}px` }
      : {}),
    ..._style
  };

  // Keep a closed, inert frame in the DOM so host components can mount their drawer copy before
  // it is first opened. The panel itself is unmounted only after the exit has finished.
  if (!mounted) {
    return (
      <dialog
        {...rest}
        ref={setRootRef}
        className={root.className}
        style={colorStyle('drawer', color, background, root.style)}
        data-fkc-side={side}
        data-fkc-size={size}
        data-state="closed"
        hidden
        aria-hidden="true"
      />
    );
  }

  return withTooltip(
    <NativeDialog
      {...rest}
      rootRef={setRootRef}
      open={dialogOpen}
      onRequestClose={requestClose}
      base=""
      role="dialog"
      modal={modal}
      titleId={title ? titleId : undefined}
      aria-label={ariaLabel}
      aria-describedby={description ? descriptionId : undefined}
      initialFocus={initialFocus}
      returnFocus={returnFocus}
      className={root.className}
      style={part('root', { style: colorStyle('drawer', color, background, rootStyle) }).style}
      data-fkc-side={side}
      data-fkc-size={size}
      data-fkc-state={dragging ? 'dragging' : undefined}
      data-state={state}
      onTransitionEnd={onMotionEnd}
      onAnimationEnd={onMotionEnd}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className={part('header').className} style={part('header').style}>
        <div className={part('heading').className} style={part('heading').style}>
          {title ? (
            <h2 className={part('title').className} style={part('title').style} id={titleId}>
              {title}
            </h2>
          ) : null}
          {description ? (
            <p
              className={part('description').className}
              style={part('description').style}
              id={descriptionId}
            >
              {description}
            </p>
          ) : null}
        </div>
        <CloseButton
          className={part('close').className}
          style={part('close').style}
          size="md"
          label={closeLabel}
          onClick={requestClose}
        />
      </div>
      <div className={part('body').className} style={part('body').style}>{children}</div>
      {footer || footerActions?.length ? (
        <div
          className={part('footer').className}
          style={part('footer').style}
          onKeyDown={handleFooterKeyDown}
        >
          {footer}
          {footerActions?.map((action) => (
            <Button
              key={action.label}
              variant={action.variant ?? 'secondary'}
              onClick={requestClose}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ) : null}
      {resizable ? (
        <div
          className={part('separator').className}
          style={part('separator').style}
          role="separator"
          aria-orientation={vertical ? 'vertical' : 'horizontal'}
          aria-valuenow={sizePx}
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          tabIndex={0}
          onKeyDown={onSeparatorKeyDown}
          onPointerDown={onSeparatorPointerDown}
          onPointerMove={onSeparatorPointerMove}
          onPointerUp={onSeparatorPointerUp}
          onPointerCancel={onSeparatorPointerUp}
        />
      ) : null}
    </NativeDialog>,
    tooltip
  );
});

Drawer.displayName = 'Drawer';
