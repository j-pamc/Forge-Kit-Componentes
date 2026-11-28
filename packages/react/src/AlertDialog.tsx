'use client';

import { type ReactNode, type RefObject } from 'react';
import { colorStyle } from './color-props';
import { Dialog, type DialogSize } from './Dialog';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type AlertDialogPart = 'header' | 'title' | 'body' | 'footer' | 'action';
type AlertDialogPartsProps = PartsProps<AlertDialogPart>;

export interface AlertDialogTexts {
  /** Shown when onConfirm rejects without an Error carrying a message. */
  error?: string;
}

export interface AlertDialogProps extends AlertDialogPartsProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Defaults to the confirm.title text. */
  title?: string;
  /** Required: what is about to happen (aria-describedby). */
  message: ReactNode;
  /** Defaults to confirm.ok / confirm.cancel. */
  confirmLabel?: string;
  /** Text of the cancel button (context `confirm.cancel`). */
  cancelLabel?: string;
  /** `danger` marks the dialog and the confirm button as destructive. */
  tone?: 'default' | 'danger';
  /** Called when the confirm button is activated. A returned promise keeps the dialog busy until it settles. */
  onConfirm?: () => void;
  /** Called on cancel, Escape or dismissal. */
  onCancel?: () => void;
  /** Overrides the texts used by this dialog (provider keys: `confirm.*`, `alertDialog.error`). */
  texts?: AlertDialogTexts;
  /** Defaults to the safe (cancel) button — APG alertdialog (spec rule 6). */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Dialog width. */
  size?: DialogSize;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  'aria-label'?: string;
}

/**
 * @deprecated Use `Dialog` with `role="alertdialog"` (plus `message`, `onConfirm`, `onCancel`) instead.
 * Kept as a thin wrapper for one major version.
 */
export function AlertDialog(inputProps: AlertDialogProps) {
  const props = useDefaults('AlertDialog', inputProps);
  const part = useParts<AlertDialogPart>('alert-dialog', props);
  const {
    open = false,
    onOpenChange,
    title,
    message,
    confirmLabel,
    cancelLabel,
    tone = 'default',
    onConfirm,
    onCancel,
    texts,
    initialFocus,
    size = 'sm',
    color,
    background,
    'aria-label': ariaLabel,
    // Consumed by useParts; kept out of the Dialog props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip: _tooltip,
    ...rest
  } = props;
  const root = part('root', { style: colorStyle('alert-dialog', color, background) });
  // Dialog already renders the `fkc-dialog` and `fkc-alert-dialog` aliases plus the
  // `fkc-dialog__<part>` classes, so only the consumer classes are forwarded.
  const consumerClass = (key: AlertDialogPart | 'root') =>
    [_className, _classNames?.[key]].filter(Boolean).join(' ') || undefined;

  return (
    <Dialog
      {...rest}
      open={open}
      onOpenChange={onOpenChange}
      role="alertdialog"
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      tone={tone}
      onConfirm={onConfirm}
      onCancel={onCancel}
      texts={texts}
      initialFocus={initialFocus}
      size={size}
      className={consumerClass('root')}
      style={root.style}
      classNames={{
        header: consumerClass('header'),
        title: consumerClass('title'),
        body: consumerClass('body'),
        footer: consumerClass('footer'),
        action: consumerClass('action')
      }}
      styles={_styles}
      unstyled={unstyled}
      color={color}
      background={background}
      aria-label={ariaLabel}
    />
  );
}

AlertDialog.displayName = 'AlertDialog';
