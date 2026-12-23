'use client';

import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type ReactNode
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC, useShortcutEngine } from './context';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { Progress } from './Progress';
import { Portal } from './Portal';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import { messagesFor } from '@forgekc/core';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'loading';
export type ToastPart =
  | 'icon'
  | 'content'
  | 'title'
  | 'description'
  | 'action'
  | 'close'
  | 'more';

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface ToastAction {
  onClick: () => void;
  /** Defaults to the toast.undo / toast.retry texts when `kind` is given. */
  label?: ReactNode;
  kind?: 'retry' | 'undo';
}

export interface ToastOptions {
  /** Same id updates the toast in place (spec rule 3). */
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  action?: ToastAction;
  /** ms override; 0 = never auto-close. */
  duration?: number;
}

export interface ToastApi {
  show: (input: ToastOptions & { variant: ToastVariant }) => string;
  success: (input: ReactNode | ToastOptions) => string;
  error: (input: ReactNode | ToastOptions) => string;
  warning: (input: ReactNode | ToastOptions) => string;
  info: (input: ReactNode | ToastOptions) => string;
  loading: (input: ReactNode | ToastOptions) => string;
  /** loading → success/error on the same id; resolves/rejects with the original. */
  promise: <T>(
    promise: Promise<T>,
    texts: {
      loading: ReactNode;
      success: (value: T) => ReactNode;
      error: (error: unknown) => ReactNode;
    }
  ) => Promise<T>;
  /** Without id: dismiss everything. */
  dismiss: (id?: string) => void;
}

export interface ToastProviderProps extends PartsProps<ToastPart> {
  /** Where the region sits on screen. */
  position?: ToastPosition;
  /** Toasts shown at once. */
  maxVisible?: number;
  /** px when number. */
  gap?: number | string;
  /** Accessible name of the region (context `toast.region`). */
  regionLabel?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Per-instance shortcut keys; `focus` (default F8) moves focus to the region, `false` disables it. */
  shortcuts?: ComponentShortcutsProp;
  children?: ReactNode;
}

/** The customization contract for the public Toast component (the provider). */
export interface ToastProps extends ToastProviderProps {}

interface ToastEntry {
  id: string;
  variant: ToastVariant;
  title?: ReactNode;
  description?: ReactNode;
  action?: ToastAction;
  duration: number;
}

interface Timer {
  timeout: ReturnType<typeof setTimeout> | null;
  startedAt: number;
  remaining: number;
}

const AUTO_MS = 5000;
const AUTO_WITH_ACTION_MS = 12000;
/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('toast');

const ICON_BY_VARIANT: Record<Exclude<ToastVariant, 'loading'>, 'check' | 'x' | 'alert' | 'info'> = {
  success: 'check',
  error: 'x',
  warning: 'alert',
  info: 'info'
};

const ToastContext = createContext<ToastApi | null>(null);

const toOptions = (input: ReactNode | ToastOptions): ToastOptions =>
  typeof input === 'object' && input !== null && !isValidElement(input)
    ? (input as ToastOptions)
    : { title: input };

const inert: ToastApi = {
  show: () => '',
  success: () => '',
  error: () => '',
  warning: () => '',
  info: () => '',
  loading: () => '',
  promise: (promise) => promise,
  dismiss: () => undefined
};

let seq = 0;

/** Hosts the toast region and the timing rules (A18, spec/components/Toast.md). */
export function ToastProvider(inputProps: ToastProviderProps) {
  const props = useDefaults('Toast', inputProps);
  const part = useParts<ToastPart>('toast', props);
  const {
    position = 'bottom-right',
    maxVisible = 3,
    gap = 8,
    regionLabel,
    color,
    background,
    // Consumed by useParts; kept out of the provider props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip: _tooltip,
    shortcuts,
    children
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const toastsRef = useRef<ToastEntry[]>([]);
  const timersRef = useRef(new Map<string, Timer>());
  // Hover and focus are independent pause sources: leaving with the pointer must not
  // resume the countdown while a toast still has keyboard focus.
  const pausedRef = useRef({ hover: false, focus: false });
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const focusInsideRef = useRef(false);
  // False after unmount: a promise that settles later must not call show() on a gone provider.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const regionRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Toast', regionRef, color, background);

  const focusRegion = () => {
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      !regionRef.current?.contains(active)
    ) {
      previousFocusRef.current = active;
    }
    regionRef.current?.focus();
  };

  const engine = useShortcutEngine();
  const focusDisabled = shortcuts?.focus === false;
  useComponentShortcuts(
    'Toast',
    { focus: { keys: 'F8', scope: 'global', handler: focusRegion } },
    shortcuts
  );

  const closeLabel = ctxTexts?.['toast.close'] ?? DEFAULT_TEXTS.close;
  const retryLabel = ctxTexts?.['toast.retry'] ?? DEFAULT_TEXTS.retry;
  const undoLabel = ctxTexts?.['toast.undo'] ?? DEFAULT_TEXTS.undo;
  const moreTemplate = ctxTexts?.['toast.more'] ?? DEFAULT_TEXTS.more;
  const visibleLimit = Number.isFinite(maxVisible) ? Math.max(0, Math.trunc(maxVisible)) : toasts.length;
  const visibleToasts = toasts.slice(Math.max(0, toasts.length - visibleLimit));
  const hiddenCount = toasts.length - visibleToasts.length;
  const moreText = moreTemplate.replace('{count}', String(hiddenCount));

  const commit = (next: ToastEntry[]) => {
    toastsRef.current = next;
    setToasts(next);
  };

  const remove = useCallback((id: string) => {
    const region = regionRef.current;
    const toastsInRegion = region
      ? Array.from(region.querySelectorAll<HTMLElement>('.fkc-toast'))
      : [];
    const node = toastsInRegion.find((element) => element.dataset.fkcToastId === id) ?? null;
    const hadFocus = Boolean(node && node.contains(document.activeElement));
    let nextTarget: HTMLElement | null = null;
    if (hadFocus) {
      const index = node ? toastsInRegion.indexOf(node) : -1;
      nextTarget = toastsInRegion[index + 1] ?? toastsInRegion[index - 1] ?? previousFocusRef.current;
    }

    const timer = timersRef.current.get(id);
    if (timer?.timeout) clearTimeout(timer.timeout);
    timersRef.current.delete(id);
    if (hadFocus && nextTarget?.isConnected) nextTarget.focus({ preventScroll: true });
    commit(toastsRef.current.filter((entry) => entry.id !== id));

    if (hadFocus && !nextTarget) {
      queueMicrotask(() => regionRef.current?.focus({ preventScroll: true }));
    }
  }, []);

  const startTimer = (id: string, ms: number) => {
    const existing = timersRef.current.get(id);
    if (existing?.timeout) clearTimeout(existing.timeout);
    if (ms <= 0) {
      timersRef.current.delete(id); // persist: no timer at all (error/loading)
      return;
    }
    if (pausedRef.current.hover || pausedRef.current.focus) {
      timersRef.current.set(id, { timeout: null, startedAt: Date.now(), remaining: ms });
      return;
    }
    timersRef.current.set(id, {
      timeout: setTimeout(() => remove(id), ms),
      startedAt: Date.now(),
      remaining: ms
    });
  };

  const pause = (source: 'hover' | 'focus') => {
    const sources = pausedRef.current;
    if (sources[source]) return;
    const wasPaused = sources.hover || sources.focus;
    sources[source] = true;
    if (wasPaused) return;
    const now = Date.now();
    for (const timer of timersRef.current.values()) {
      if (timer.timeout === null) continue;
      clearTimeout(timer.timeout);
      timer.remaining = Math.max(0, timer.remaining - (now - timer.startedAt));
      timer.timeout = null;
    }
  };

  const resume = (source: 'hover' | 'focus') => {
    const sources = pausedRef.current;
    if (!sources[source]) return;
    sources[source] = false;
    if (sources.hover || sources.focus) return;
    const now = Date.now();
    for (const [id, timer] of [...timersRef.current]) {
      if (timer.timeout !== null) continue;
      if (timer.remaining <= 0) {
        remove(id);
        continue;
      }
      timer.timeout = setTimeout(() => remove(id), timer.remaining);
      timer.startedAt = now;
    }
  };

  const dismiss = useCallback(
    (id?: string) => {
      if (id) {
        remove(id);
        return;
      }
      const returnFocus = focusInsideRef.current ? previousFocusRef.current : null;
      for (const timer of timersRef.current.values()) {
        if (timer.timeout) clearTimeout(timer.timeout);
      }
      timersRef.current.clear();
      commit([]);
      if (returnFocus) {
        queueMicrotask(() => {
          if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
          else regionRef.current?.focus({ preventScroll: true });
        });
      }
    },
    [remove]
  );

  const show = (input: ToastOptions & { variant: ToastVariant }): string => {
    const id = input.id ?? `toast-${++seq}`;
    const duration =
      input.duration !== undefined
        ? input.duration
        : input.variant === 'error' || input.variant === 'loading'
          ? 0 // persist (spec rule 1)
          : input.action
            ? AUTO_WITH_ACTION_MS
            : AUTO_MS;
    const entry: ToastEntry = { ...input, id, duration };

    const next = [...toastsRef.current];
    const index = next.findIndex((toast) => toast.id === id);
    if (index >= 0) next[index] = entry;
    else next.push(entry);
    commit(next);
    startTimer(id, duration); // same id → the countdown restarts (spec rule 3)
    return id;
  };

  const api = useMemo<ToastApi>(() => {
    const withVariant = (variant: ToastVariant) => (input: ReactNode | ToastOptions) =>
      show({ ...toOptions(input), variant });
    return {
      show,
      success: withVariant('success'),
      error: withVariant('error'),
      warning: withVariant('warning'),
      info: withVariant('info'),
      loading: withVariant('loading'),
      promise: (promise, texts) => {
        const id = `toast-promise-${++seq}`;
        show({ id, variant: 'loading', title: texts.loading });
        promise.then(
          (value) => {
            if (alive.current) show({ id, variant: 'success', title: texts.success(value) });
          },
          (error) => {
            if (alive.current) show({ id, variant: 'error', title: texts.error(error) });
          }
        );
        return promise;
      },
      dismiss
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- show and withVariant only touch refs and setters
  }, [dismiss]);

  // Track the last element focused outside the region, so closing the last toast can
  // return focus there instead of leaving it on the body.
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (regionRef.current?.contains(target) || target === document.body) return;
      previousFocusRef.current = target;
    };
    document.addEventListener('focusin', onFocusIn, true);
    return () => document.removeEventListener('focusin', onFocusIn, true);
  }, []);

  // F8 focuses the region (spec rule 6).
  useEffect(() => {
    if (engine || focusDisabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F8') {
        event.preventDefault();
        focusRegion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, focusDisabled]);

  // Never leave timers behind on unmount.
  useEffect(
    () => () => {
      for (const timer of timersRef.current.values()) {
        if (timer.timeout) clearTimeout(timer.timeout);
      }
      timersRef.current.clear();
    },
    []
  );

  const onFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (!focusInsideRef.current) {
      const previous =
        event.relatedTarget instanceof HTMLElement
          ? event.relatedTarget
          : document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
      if (
        previous &&
        previous !== document.body &&
        !event.currentTarget.contains(previous)
      ) {
        previousFocusRef.current = previous;
      }
      focusInsideRef.current = true;
    }
    pause('focus');
  };

  const onBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focusInsideRef.current = false;
      resume('focus');
    }
  };

  const root = part('root', { style: colorStyle('toast', color, background) });
  const icon = part('icon');
  const content = part('content');
  const title = part('title');
  const description = part('description');
  const action = part('action');
  const close = part('close');
  const more = part('more');

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Portal>
        <div
          ref={regionRef}
          className={unstyled ? undefined : 'fkc-toast-region'}
          style={{
            gap: typeof gap === 'number' ? `${gap}px` : gap,
            ...colorStyle('toast', color, background)
          }}
          role="region"
          aria-label={regionLabel ?? ctxTexts?.['toast.region'] ?? DEFAULT_TEXTS.region}
          tabIndex={-1}
          data-fkc-position={position}
          onPointerEnter={() => pause('hover')}
          onPointerLeave={() => resume('hover')}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={(event) => {
            if (event.key === 'Escape') dismiss(); // spec rule 6: inside the region only
          }}
        >
          {hiddenCount > 0 ? (
            <div {...more} role="status">
              {moreText}
            </div>
          ) : null}
          {visibleToasts.map((entry) => (
            <div
              key={entry.id}
              {...root}
              role={entry.variant === 'error' ? 'alert' : 'status'}
              data-fkc-variant={entry.variant}
              data-fkc-toast-id={entry.id}
              tabIndex={-1}
            >
              <span {...icon} aria-hidden="true">
                {entry.variant === 'loading' ? (
                  <Progress shape="spinner" size="sm" />
                ) : (
                  <Icon name={ICON_BY_VARIANT[entry.variant]} size="sm" />
                )}
              </span>
              <div {...content}>
                {entry.title ? <div {...title}>{entry.title}</div> : null}
                {entry.description ? (
                  <div {...description}>{entry.description}</div>
                ) : null}
                {entry.action ? (
                  <button
                    type="button"
                    className={action.className}
                    style={action.style}
                    onClick={() => {
                      entry.action?.onClick();
                      remove(entry.id);
                    }}
                  >
                    {entry.action.label ??
                      (entry.action.kind === 'undo'
                        ? undoLabel
                        : entry.action.kind === 'retry'
                          ? retryLabel
                          : null)}
                  </button>
                ) : null}
              </div>
              <CloseButton
                className={close.className}
                style={close.style}
                unstyled={unstyled}
                size="md"
                label={closeLabel}
                onClick={() => remove(entry.id)}
              />
            </div>
          ))}
        </div>
      </Portal>
    </ToastContext.Provider>
  );
}

ToastProvider.displayName = 'ToastProvider';

/** Push API (A18). Needs a ToastProvider. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ForgeKC] useToast requires a ToastProvider.');
    }
    return inert;
  }
  return context;
}
