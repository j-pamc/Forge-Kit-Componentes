'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject
} from 'react';
import { useForgeKC } from './context';
import { NativeDialog, handleFooterKeyDown } from './dialog-frame';
import { Button } from './Button';
import { CloseButton } from './CloseButton';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { defaultMessages } from '@forgekc/core';

export type DialogPlacement = 'center' | 'start' | 'end' | 'top' | 'bottom';
export type DialogRole = 'dialog' | 'alertdialog';
export type DialogSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';
export type DialogPart =
  | 'header'
  | 'title'
  | 'close'
  | 'body'
  | 'footer'
  | 'error'
  | 'action'
  | 'separator';
type DialogPartsProps = PartsProps<DialogPart>;

export interface DialogTexts {
  /** Shown when onConfirm rejects without an Error carrying a message. */
  error?: string;
}

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root `<dialog>` receives `className`/`style`, each part accepts
 * `classNames.<part>` and `styles.<part>`, and every other DOM prop (`id`, `data-*`, `aria-*`, …)
 * lands on the root `<dialog>` element. The parts are header, title, close, body, footer and the
 * alertdialog/drawer extras (error, action, separator).
 */
export interface DialogProps
  extends Omit<HTMLAttributes<HTMLDialogElement>, 'title' | 'role' | 'onCancel'>,
    DialogPartsProps {
  /** Controlled open state; the dialog is closed until the parent opens it. */
  open?: boolean;
  /** Called with the requested open state on close, confirm and dismissal. */
  onOpenChange?: (open: boolean) => void;
  /** Heading; also the accessible name. Required unless `aria-label` or `aria-labelledby` names the dialog. */
  title?: string;
  /** `center` is a modal dialog; the other placements dock to that viewport edge (Drawer, T1016). */
  placement?: DialogPlacement;
  /** `alertdialog` adds the safe-first confirm/cancel actions and `aria-describedby` (T1016). */
  role?: DialogRole;
  /** Dialog width; `fullscreen` fills the viewport. Side placements use the drawer size table. */
  size?: DialogSize;
  /** Unsaved changes: closing asks for confirmation first (spec rule 4). */
  dirty?: boolean;
  /** Element focused when the dialog opens (default: the first focusable, or cancel for alertdialog). */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Element focused on close (default: the opener). */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Actions area, fixed below the scrolling body. */
  footer?: ReactNode;
  /** `inside` scrolls the body; `outside` scrolls the whole dialog. */
  scrollBehavior?: 'inside' | 'outside';
  /** Text color, feeding `--fkc-dialog-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-dialog-bg`. */
  background?: string;
  /** Accessible name when no visible title is rendered. */
  'aria-label'?: string;
  /** Id of an external label when no visible title is rendered. */
  'aria-labelledby'?: string;
  /** Dialog content, rendered in the scrolling body. */
  children?: ReactNode;
  /** Modal (inert page behind) when true; side placements can stay non-modal. */
  modal?: boolean;
  /** Closes with a swipe gesture on touch screens (side placements only). */
  swipeToClose?: boolean;
  /** Lets the user drag the panel edge to resize it (side placements only). */
  resizable?: boolean;
  /** Persist the resized size per title in localStorage (spec rule 5). */
  persist?: boolean;
  /** Alertdialog body; required with `role="alertdialog"` (aria-describedby). */
  message?: ReactNode;
  /** Alertdialog confirm label; defaults to `confirm.ok`. */
  confirmLabel?: string;
  /** Alertdialog cancel label; defaults to `confirm.cancel`. */
  cancelLabel?: string;
  /** `danger` marks the alertdialog and the confirm button as destructive. */
  tone?: 'neutral' | 'danger';
  /** Alertdialog confirm; a returned promise keeps the dialog busy until it settles. */
  onConfirm?: () => void | Promise<unknown>;
  /** Alertdialog cancel, Escape or dismissal. */
  onCancel?: () => void;
  /** Overrides for the alertdialog texts (provider key: `alertDialog.error`). */
  texts?: DialogTexts;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = {
  close: defaultMessages['dialog.close'],
  confirmClose: defaultMessages['dialog.confirmClose'],
  title: defaultMessages['confirm.title'],
  ok: defaultMessages['confirm.ok'],
  cancel: defaultMessages['confirm.cancel'],
  error: defaultMessages['alertDialog.error']
};

// Keep in sync with the --fkc-size-* tokens used by dialog.css (Drawer sizes, T1222).
const DEFAULT_SIZE: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
  sm: 320,
  md: 480,
  lg: 640,
  xl: 896
};
const MIN = 160;
const MAX = 800;
const STEP = 16;
const SWIPE_THRESHOLD = 40;
const DRAG_MIN = 10;
const STORAGE_KEY = 'fkc-drawer-size';

const clamp = (value: number) => Math.min(Math.max(value, MIN), MAX);
const isRtl = () => typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

/** Restores the persisted size; corrupt/missing data falls back to the default. */
function restoreSize(title: string | undefined, fallback: number): number {
  if (!title) return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const stored = Number((JSON.parse(raw) as Record<string, unknown>)[title]);
    return Number.isFinite(stored) && stored >= MIN && stored <= MAX ? stored : fallback;
  } catch {
    return fallback;
  }
}

function persistSize(title: string, value: number): void {
  try {
    let data: Record<string, unknown> = {};
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) data = JSON.parse(raw) as Record<string, unknown>;
    data[title] = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable or full — resizing still works for the session */
  }
}

export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function DialogComponent(
  inputProps,
  ref
) {
  const props = useDefaults('Dialog', inputProps);
  const part = useParts<DialogPart>('dialog', props);
  const {
    open = false,
    onOpenChange,
    title,
    placement = 'center',
    role = 'dialog',
    size = 'md',
    dirty = false,
    initialFocus,
    returnFocus,
    footer,
    scrollBehavior = 'inside',
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    children,
    modal = true,
    swipeToClose = false,
    resizable = false,
    persist = false,
    message,
    confirmLabel,
    cancelLabel,
    tone = 'neutral',
    onConfirm,
    onCancel,
    texts,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  // The dialog frame is owned by NativeDialog (which does not forward a ref), so the body is
  // measured: its color is inherited from the dialog and the backdrop walk reaches its surface.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [confirming, setConfirming] = useState(false);
  const unnamedWarningShown = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useContrastWarning('Dialog', bodyRef, color, background);

  const alert = role === 'alertdialog';
  const docked = placement !== 'center';

  const heading = alert ? title ?? ctxTexts?.['confirm.title'] ?? DEFAULT_TEXTS.title : title;
  const closeLabel = ctxTexts?.['dialog.close'] ?? DEFAULT_TEXTS.close;
  const confirmText = confirmLabel ?? ctxTexts?.['confirm.ok'] ?? DEFAULT_TEXTS.ok;
  const cancelText = cancelLabel ?? ctxTexts?.['confirm.cancel'] ?? DEFAULT_TEXTS.cancel;
  const errorText = texts?.error ?? ctxTexts?.['alertDialog.error'] ?? DEFAULT_TEXTS.error;
  const promptMessage = ctxTexts?.['dialog.confirmClose'] ?? DEFAULT_TEXTS.confirmClose;
  const promptTitle = ctxTexts?.['confirm.title'] ?? DEFAULT_TEXTS.title;
  const promptOk = ctxTexts?.['confirm.ok'] ?? DEFAULT_TEXTS.ok;
  const promptCancel = ctxTexts?.['confirm.cancel'] ?? DEFAULT_TEXTS.cancel;

  // T1224: a dialog without a title needs an explicit accessible name (title,
  // aria-label or aria-labelledby). Log once, in development only.
  useEffect(() => {
    if (
      process.env.NODE_ENV !== 'production' &&
      !unnamedWarningShown.current &&
      !heading &&
      !ariaLabel &&
      !ariaLabelledBy
    ) {
      unnamedWarningShown.current = true;
      console.error('[ForgeKC] <Dialog> needs a title, aria-label or aria-labelledby');
    }
  }, [heading, ariaLabel, ariaLabelledBy]);

  // A parent that closes the dialog directly must not reopen it with the prompt (or a stale busy state) up.
  useEffect(() => {
    if (!open) {
      setConfirming(false);
      setPending(false);
      setError(null);
    }
  }, [open]);

  // The server and the first client render use the default size; a saved size is applied after mount
  // (reading localStorage during render would hydrate to a different style).
  const fallbackSize = DEFAULT_SIZE[size as keyof typeof DEFAULT_SIZE] ?? DEFAULT_SIZE.md;
  const [sizePx, setSizePx] = useState(fallbackSize);
  const latestSize = useRef(sizePx);
  useEffect(() => {
    const fallback = DEFAULT_SIZE[size as keyof typeof DEFAULT_SIZE] ?? DEFAULT_SIZE.md;
    const next = persist ? restoreSize(title, fallback) : fallback;
    latestSize.current = next;
    setSizePx(next);
  }, [persist, title, size, placement]);

  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const resizeRef = useRef<{ pointerId: number; x: number; y: number; size: number } | null>(null);

  const commit = (value: number) => {
    const next = clamp(value);
    latestSize.current = next;
    setSizePx(next);
    if (persist && title) persistSize(title, next);
  };

  // The separator sits on the panel's inner edge, so pulling it away from the
  // panel grows it. Resolve that direction once here and apply it to both the
  // keyboard and pointer deltas (RTL only flips the horizontal sides).
  const growSign = () => {
    const bySide = placement === 'end' || placement === 'bottom' ? -1 : 1;
    const byDir = isRtl() && (placement === 'start' || placement === 'end') ? -1 : 1;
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

  // Pointer resizing mirrors the keyboard direction (rule 4): horizontal for
  // start/end, vertical for top/bottom; growSign handles side and RTL.
  const onSeparatorPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizable) return;
    event.stopPropagation(); // a separator drag is not a swipeToClose gesture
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
      placement === 'start' || placement === 'end'
        ? event.clientX - start.x
        : event.clientY - start.y;
    commit(start.size + delta * growSign());
  };

  const onSeparatorPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = resizeRef.current;
    if (!start || event.pointerId !== start.pointerId) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    resizeRef.current = null;
    commit(latestSize.current); // same clamp/persist path as the keyboard handler
  };

  const close = () => {
    setConfirming(false);
    onOpenChange?.(false);
  };

  const cancel = () => {
    if (pending) return;
    onCancel?.();
    close();
  };

  const requestClose = () => {
    if (alert) {
      cancel();
      return;
    }
    if (dirty && !confirming) {
      setConfirming(true); // rule 4: ask before closing a dirty dialog
      return;
    }
    close();
  };

  // swipeToClose (spec rule 6): a drag past 40px towards the closing edge.
  const onPointerDown = (event: ReactPointerEvent<HTMLDialogElement>) => {
    if (!swipeToClose || !docked) return;
    // A press inside a field or a button is not a swipe (typing, selecting and clicking keep working).
    if ((event.target as HTMLElement).closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
    dragRef.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDialogElement>) => {
    const start = dragRef.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    let closing: number;
    if (placement === 'start') closing = isRtl() ? dx : -dx;
    else if (placement === 'end') closing = isRtl() ? -dx : dx;
    else if (placement === 'top') closing = -dy;
    else closing = dy;
    if (closing >= SWIPE_THRESHOLD) {
      dragRef.current = null;
      setDragging(false);
      requestClose();
      return;
    }
    setDragging(closing >= DRAG_MIN); // dragging back below the minimum drops the dragging look
  };
  const onPointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const errorFrom = (reason: unknown) =>
    reason instanceof Error && reason.message ? reason.message : errorText;

  const confirm = () => {
    if (pending) return;
    setError(null);
    let result: unknown;
    try {
      result = onConfirm?.();
    } catch (reason) {
      setError(errorFrom(reason));
      return;
    }
    // An async handler keeps the dialog open while the actions are locked, so a failure has a surface.
    if (typeof (result as { then?: unknown } | null)?.then === 'function') {
      setPending(true);
      Promise.resolve(result).then(
        () => {
          setPending(false);
          close();
        },
        (reason: unknown) => {
          setPending(false);
          setError(errorFrom(reason));
        }
      );
      return;
    }
    close();
  };

  const vertical = placement === 'start' || placement === 'end';

  // The legacy alias classes (drawer / alertdialog) are library modifiers: useParts drops them
  // with `unstyled`, together with the fkc-dialog base class.
  const partWithAlias = (name: DialogPart) =>
    part(name, {
      className:
        [
          docked ? `fkc-drawer__${name}` : '',
          alert ? `fkc-alert-dialog__${name}` : ''
        ]
          .filter(Boolean)
          .join(' ') || undefined
    });

  const root = part('root', {
    className:
      [docked ? 'fkc-drawer' : '', alert ? 'fkc-alert-dialog' : '']
        .filter(Boolean)
        .join(' ') || undefined,
    style: {
      ...(resizable && docked
        ? vertical
          ? { inlineSize: `${sizePx}px` }
          : { blockSize: `${sizePx}px` }
        : {}),
      ...(colorStyle('dialog', color, background) ?? {})
    }
  });
  const actionPart = partWithAlias('action');

  return (
    <>
      <NativeDialog
        {...rest}
        rootRef={ref}
        open={open}
        onRequestClose={requestClose}
        // The base class comes from useParts, so a duplicate prefix would be rendered otherwise.
        base=""
        role={role}
        modal={modal}
        // NativeDialog owns aria-labelledby; keep the consumer's id alongside a generated heading.
        titleId={
          [heading && !ariaLabel ? titleId : undefined, ariaLabelledBy].filter(Boolean).join(' ') ||
          undefined
        }
        aria-label={ariaLabel}
        aria-describedby={
          [ariaDescribedBy, alert ? messageId : undefined].filter(Boolean).join(' ') || undefined
        }
        initialFocus={alert ? initialFocus ?? cancelRef : initialFocus}
        returnFocus={returnFocus}
        className={root.className}
        data-fkc-size={size}
        data-fkc-scroll={scrollBehavior}
        data-fkc-placement={placement}
        data-fkc-side={docked ? placement : undefined}
        data-fkc-state={dragging ? 'dragging' : confirming ? 'confirming' : undefined}
        data-fkc-tone={alert && tone === 'danger' ? 'danger' : undefined}
        style={root.style}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div {...partWithAlias('header')}>
          {heading ? (
            <h2 {...partWithAlias('title')} id={titleId}>
              {heading}
            </h2>
          ) : null}
          {!alert ? (
            <CloseButton
              {...partWithAlias('close')}
              size="md"
              label={closeLabel}
              unstyled={_unstyled}
              onClick={requestClose}
            />
          ) : null}
        </div>
        <div {...partWithAlias('body')} ref={bodyRef} id={alert ? messageId : undefined}>
          {alert ? message ?? children : children}
          {alert && error ? (
            <p {...partWithAlias('error')} role="alert">
              {error}
            </p>
          ) : null}
        </div>
        {alert ? (
          <div {...partWithAlias('footer')} onKeyDown={handleFooterKeyDown}>
            <Button
              ref={cancelRef}
              variant="secondary"
              className={actionPart.className}
              style={actionPart.style}
              data-fkc-action="cancel"
              disabled={pending}
              onClick={cancel}
            >
              {cancelText}
            </Button>
            <Button
              variant={tone === 'danger' ? 'danger' : 'primary'}
              className={actionPart.className}
              style={actionPart.style}
              data-fkc-action="confirm"
              data-fkc-tone={tone === 'danger' ? 'danger' : undefined}
              loading={pending}
              onClick={confirm}
            >
              {confirmText}
            </Button>
          </div>
        ) : footer ? (
          <div {...partWithAlias('footer')} onKeyDown={handleFooterKeyDown}>
            {footer}
          </div>
        ) : null}
        {resizable && docked ? (
          <div
            {...partWithAlias('separator')}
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
      </NativeDialog>

      {open && !alert ? (
        <Dialog
          open={confirming}
          role="alertdialog"
          title={promptTitle}
          message={promptMessage}
          confirmLabel={promptOk}
          cancelLabel={promptCancel}
          tone="danger"
          size="sm"
          onConfirm={close}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
});

Dialog.displayName = 'Dialog';
