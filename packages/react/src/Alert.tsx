'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { defaultMessages } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error' | 'banner';
/** Tone of a `banner`; `error` is exposed as `danger`, the banner vocabulary. */
export type AlertTone = 'info' | 'success' | 'warning' | 'error';
export type AlertPart =
  | 'icon'
  | 'content'
  | 'title'
  | 'description'
  | 'action'
  | 'dismiss';
type AlertPartsProps = PartsProps<AlertPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts `classNames.<part>`
 * and `styles.<part>`, and every other DOM prop (`id`, `aria-*`, `data-*`, …) lands on the root.
 */
export interface AlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>,
    AlertPartsProps {
  /** Severity, or `banner` for the full-width announcement mode (merged from AnnouncementBar). */
  variant?: AlertVariant;
  /** Tone of a `banner`, also used to pick its text-based icon. */
  tone?: AlertTone;
  /** Storage key that remembers a banner dismissal under `fkc-announcement:<key>`. */
  persist?: string;
  /** Short heading of the message. */
  title: ReactNode;
  /** Message body. */
  description?: ReactNode;
  /** Renders the dismiss button — for a banner the button also hides it on its own. */
  dismissible?: boolean;
  /** Shows a dismiss button and is called when it is activated. */
  onDismiss?: () => void;
  /** Consumer content (e.g. a retry button). */
  action?: ReactNode;
  /** Accessible name of a `banner` region; wins over a native `aria-label`. */
  label?: string;
  /** Overrides for the dismiss text. */
  texts?: { dismiss?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_DISMISS = defaultMessages['alert.dismiss'];
const DEFAULT_BANNER_DISMISS = defaultMessages['announcementBar.dismiss'];
const DEFAULT_BANNER_LABEL = defaultMessages['announcementBar.label'];

const ICON_BY_VARIANT: Record<AlertVariant, 'info' | 'check' | 'alert' | 'x'> = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'x',
  banner: 'info'
};

/** A banner keeps AnnouncementBar's non-color severity marks, including the check icon. */
const BANNER_ICON_BY_TONE: Record<AlertTone, ReactNode> = {
  info: 'i',
  success: <Icon name="check" size="sm" />,
  warning: '!',
  error: '!!'
};

const BANNER_STORAGE_PREFIX = 'fkc-announcement:';

/** Controls that can take over focus when a dismissed banner leaves the document. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Layout effect on the client, effect on the server: the stored dismissal lands before the first paint. */
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The next focusable control after the banner, or the previous one when nothing follows it. */
const nextFocusTarget = (root: HTMLElement): HTMLElement | null => {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !root.contains(el) && el.getAttribute('aria-hidden') !== 'true'
  );
  const following = candidates.find(
    (el) => (root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  );
  if (following) return following;
  const preceding = candidates.filter(
    (el) => (root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) !== 0
  );
  return preceding[preceding.length - 1] ?? null;
};

/** Inline message (A19): role follows the severity — alert for errors (spec rule 1). */
export function Alert(inputProps: AlertProps) {
  const props = useDefaults('Alert', inputProps);
  const part = useParts<AlertPart>('alert', props);
  const {
    variant = 'info',
    tone = 'info',
    persist,
    title,
    description,
    dismissible = false,
    onDismiss,
    action,
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const focusAfterRef = useRef<HTMLElement | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  useContrastWarning('Alert', rootRef, color, background);

  const banner = variant === 'banner';
  const dismissLabel = banner
    ? texts?.dismiss ?? ctxTexts?.['announcementBar.dismiss'] ?? DEFAULT_BANNER_DISMISS
    : ctxTexts?.['alert.dismiss'] ?? DEFAULT_DISMISS;
  const regionLabel =
    label ?? rest['aria-label'] ?? ctxTexts?.['announcementBar.label'] ?? DEFAULT_BANNER_LABEL;
  // A banner keeps the old data-fkc-variant vocabulary; consumers may override it (legacy markup).
  const legacyVariant = (rest as Record<string, unknown>)['data-fkc-variant'];
  const dataVariant = banner
    ? typeof legacyVariant === 'string'
      ? legacyVariant
      : tone === 'error'
        ? 'danger'
        : tone
    : variant;
  const showDismiss = banner ? dismissible : dismissible && Boolean(onDismiss);
  const root = part('root', { style: colorStyle('alert', color, background) });
  const iconPart = part('icon');
  const contentPart = part('content');
  const titlePart = part('title');
  const descriptionPart = part('description');
  const actionPart = part('action');
  const dismissPart = part('dismiss');

  // Remember where focus was when the alert appeared so a dismissal can return it (rule 8).
  useEffect(() => {
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== document.body &&
      !rootRef.current?.contains(active)
    ) {
      returnFocusRef.current = active;
    }
  }, []);

  // A stored banner dismissal is read before paint, follows the current key, and only applies
  // while the banner is dismissible.
  useIsomorphicLayoutEffect(() => {
    if (!banner || !dismissible || !persist) {
      setBannerDismissed(false);
      return;
    }
    try {
      setBannerDismissed(window.localStorage.getItem(BANNER_STORAGE_PREFIX + persist) === 'true');
    } catch {
      /* storage unavailable — the banner stays visible */
      setBannerDismissed(false);
    }
  }, [banner, dismissible, persist]);

  // Apply the focus target after the banner has left the document.
  useEffect(() => {
    if (!bannerDismissed) return;
    const target = focusAfterRef.current;
    focusAfterRef.current = null;
    if (target?.isConnected) target.focus();
  }, [bannerDismissed]);

  const handleDismiss = () => {
    const target = returnFocusRef.current;
    try {
      onDismiss?.();
    } finally {
      if (target?.isConnected) target.focus();
    }
  };

  const handleBannerDismiss = () => {
    // The button loses focus when the banner unmounts: move it to a neighbouring control.
    const active = document.activeElement;
    if (rootRef.current && active instanceof HTMLElement && rootRef.current.contains(active)) {
      focusAfterRef.current = nextFocusTarget(rootRef.current);
    }
    if (persist) {
      try {
        window.localStorage.setItem(BANNER_STORAGE_PREFIX + persist, 'true');
      } catch {
        /* storage unavailable — the dismissal only lasts for this mount */
      }
    }
    setBannerDismissed(true);
    onDismiss?.();
  };

  if (banner && bannerDismissed) return null;

  return (
    <div
      {...rest}
      key={variant}
      ref={rootRef}
      className={root.className}
      role={banner ? 'region' : variant === 'error' ? 'alert' : 'status'}
      aria-label={banner ? regionLabel : rest['aria-label']}
      data-fkc-variant={dataVariant}
      data-fkc-banner={banner ? '' : undefined}
      data-fkc-tone={banner ? tone : undefined}
      style={root.style}
    >
      <span className={iconPart.className} style={iconPart.style} aria-hidden="true">
        {banner ? BANNER_ICON_BY_TONE[tone] : <Icon name={ICON_BY_VARIANT[variant]} size="sm" />}
      </span>
      <div className={contentPart.className} style={contentPart.style}>
        <p className={titlePart.className} style={titlePart.style}>
          {title}
        </p>
        {description ? (
          <p className={descriptionPart.className} style={descriptionPart.style}>
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <div className={actionPart.className} style={actionPart.style}>
          {action}
        </div>
      ) : null}
      {showDismiss ? (
        <CloseButton
          className={dismissPart.className}
          style={dismissPart.style}
          size="md"
          label={dismissLabel}
          unstyled={_unstyled}
          onClick={banner ? handleBannerDismiss : handleDismiss}
        />
      ) : null}
    </div>
  );
}

Alert.displayName = 'Alert';
