'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { Alert } from './Alert';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type AnnouncementBarVariant = 'info' | 'success' | 'warning' | 'danger';
export type AnnouncementBarPart = 'icon' | 'content' | 'action' | 'dismiss';
type AnnouncementBarPartsProps = PartsProps<AnnouncementBarPart>;

export interface AnnouncementBarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    AnnouncementBarPartsProps {
  /** Message shown in the bar. */
  children: ReactNode;
  /** Severity: `info`, `success`, `warning` or `danger`. */
  variant?: AnnouncementBarVariant;
  /** Shows the dismiss button and allows the bar to be hidden. */
  dismissible?: boolean;
  /** Remembers the dismissal in localStorage under `fkc-announcement:<storageKey>`. */
  storageKey?: string;
  /** A link or button shown next to the message. */
  action?: ReactNode;
  /** Accessible name of the region. */
  label?: string;
  /** Called when the dismiss button is activated. */
  onDismiss?: () => void;
  /** Overrides for the visible texts. */
  texts?: { dismiss?: string };
  /** Text colour, token name or CSS colour; feeds `--fkc-announcement-bar-fg`. */
  color?: string;
  /** Surface colour, token name or CSS colour; feeds `--fkc-announcement-bar-bg`. */
  background?: string;
}

/**
 * @deprecated Use `<Alert variant="banner" … />` instead. This is a thin wrapper that maps the old
 * props to Alert's banner mode; the `fkc-announcement-bar*` classes stay as aliases for one major
 * version. Alert reads the stored dismissal with `useIsomorphicLayoutEffect`, before the first paint.
 */
export const AnnouncementBar = forwardRef<HTMLDivElement, AnnouncementBarProps>(
  function AnnouncementBar(inputProps, ref) {
    const props = useDefaults('AnnouncementBar', inputProps);
    const part = useParts<AnnouncementBarPart>('announcement-bar', props);
    const {
      children,
      variant = 'info',
      dismissible = false,
      storageKey,
      action,
      label,
      onDismiss,
      texts,
      color,
      background,
      // Consumed by useParts; kept out of the DOM rest props.
      className: _className,
      style: _style,
      classNames: _classNames,
      styles: _styles,
      unstyled,
      tooltip,
      'aria-label': ariaLabel,
      ...rest
    } = props;
    const rootRef = useRef<HTMLDivElement>(null);
    useContrastWarning('AnnouncementBar', rootRef, color, background);
    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );
    const root = part('root');

    return (
      <Alert
        {...rest}
        {...({ ref: setRootRef } as object)}
        data-fkc-variant={variant}
        variant="banner"
        tone={variant === 'danger' ? 'error' : variant}
        title={children}
        dismissible={dismissible}
        persist={storageKey}
        action={action}
        label={label ?? ariaLabel}
        onDismiss={onDismiss}
        texts={{ dismiss: texts?.dismiss }}
        className={root.className}
        style={colorStyle('announcement-bar', color, background, root.style)}
        classNames={{
          icon: part('icon').className,
          title: part('content').className,
          action: part('action').className,
          dismiss: part('dismiss').className
        }}
        styles={{
          icon: part('icon').style,
          title: part('content').style,
          action: part('action').style,
          dismiss: part('dismiss').style
        }}
        unstyled={unstyled}
        tooltip={tooltip}
      />
    );
  }
);

AnnouncementBar.displayName = 'AnnouncementBar';
