'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeSize = 'sm' | 'md';
export type BadgePart = 'dot' | 'label' | 'remove';
type BadgePartsProps = PartsProps<BadgePart>;

/**
 * Use Badge for a static status or count, often on another element. It is a label, not a control:
 * use Chip when the user selects, removes or clicks the label.
 *
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts `classNames.<part>`
 * and `styles.<part>`, and every other DOM prop lands on the root element.
 */
export interface BadgeProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
    BadgePartsProps {
  tone?: BadgeTone;
  /** Text and padding token. */
  size?: BadgeSize;
  dot?: boolean;
  removable?: boolean;
  onRemove?: () => void;
  /** Numeric content; values above `max` render as `max+` (for example `99+`). */
  count?: number;
  /** Highest number shown before the `+` suffix. Default 99. */
  max?: number;
  texts?: { remove?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  children?: ReactNode;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('badge');

/** Controls that can take over focus when the badge leaves the document. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The next focusable control after the badge, or the previous one when nothing follows it. */
const nextFocusTarget = (root: HTMLElement): HTMLElement | null => {
  const usable = (element: Element | null): element is HTMLElement =>
    element instanceof HTMLElement &&
    element.matches(FOCUSABLE) &&
    element.getAttribute('aria-hidden') !== 'true';

  // Walk the document from the badge's own position instead of querying the whole document.
  let node: Element | null = root;
  while (node) {
    for (let sibling = node.nextElementSibling; sibling; sibling = sibling.nextElementSibling) {
      if (usable(sibling)) return sibling;
      const inside = sibling.querySelector<HTMLElement>(FOCUSABLE);
      if (usable(inside)) return inside;
    }
    node = node.parentElement;
  }

  node = root;
  while (node) {
    for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
      const candidates = Array.from(sibling.querySelectorAll<HTMLElement>(FOCUSABLE));
      const previous = [...candidates].reverse().find(usable);
      if (previous) return previous;
      if (usable(sibling)) return sibling;
    }
    node = node.parentElement;
  }
  return null;
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  inputProps,
  ref
) {
  const props = useDefaults('Badge', inputProps);
  const part = useParts<BadgePart>('badge', props);
  const {
    tone = 'neutral',
    size = 'md',
    dot = false,
    removable = false,
    onRemove,
    count,
    max = 99,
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
    children,
    onClick,
    onKeyDown,
    role,
    tabIndex,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLSpanElement>(null);
  useContrastWarning('Badge', rootRef, color, background);

  const setRootRef = useCallback(
    (node: HTMLSpanElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const hasText =
    count !== undefined ||
    (children != null && !(typeof children === 'string' && children.trim() === ''));

  if (process.env.NODE_ENV !== 'production') {
    const hasName = Boolean(rest['aria-label'] ?? rest['aria-labelledby']);
    if (!hasText && !hasName) {
      console.error('[ForgeKC] <Badge> no text. Never color alone: add children or aria-label.');
    }
  }

  const removeText = texts?.remove ?? ctxTexts?.['badge.remove'] ?? DEFAULT_TEXTS.remove;
  const showRemove = removable && Boolean(onRemove);
  const clickable = Boolean(onClick);
  /**
   * A clickable badge with a remove button cannot nest both actions: the root becomes a
   * group, the label is the button and the remove control is its sibling (WCAG 4.1.2).
   */
  const splitInteractive = clickable && showRemove;
  const limit = Number.isFinite(max) ? Math.max(0, Math.trunc(max)) : 99;
  const safeCount = count === undefined ? undefined : Number.isFinite(count) ? Math.max(0, Math.trunc(count)) : 0;
  const labelContent =
    safeCount === undefined
      ? children
      : safeCount > limit
        ? `${limit}+`
        : String(safeCount);
  const root = part('root', { style: colorStyle('badge', color, background) });
  const dotPart = part('dot');
  const labelPart = part('label');
  const removePart = part('remove');

  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    // The button disappears with the badge, so focus moves to the next control first.
    const rootNode = rootRef.current;
    if (rootNode) nextFocusTarget(rootNode)?.focus();
    onRemove?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    onKeyDown?.(event);
    if (!clickable || event.defaultPrevented || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  const labelButtonProps = splitInteractive
    ? {
        role: 'button' as const,
        tabIndex: tabIndex ?? 0,
        onClick,
        onKeyDown: handleKeyDown
      }
    : {};

  return withTooltip(
    <span
      ref={setRootRef}
      {...rest}
      role={role ?? (splitInteractive ? 'group' : clickable ? 'button' : 'status')}
      tabIndex={splitInteractive ? undefined : clickable ? tabIndex ?? 0 : tabIndex}
      className={root.className}
      data-fkc-tone={tone}
      data-fkc-size={size}
      data-fkc-clickable={clickable ? 'true' : undefined}
      style={root.style}
      onClick={splitInteractive ? undefined : onClick}
      onKeyDown={splitInteractive ? undefined : handleKeyDown}
    >
      {dot ? (
        <span className={dotPart.className} style={dotPart.style} aria-hidden="true" />
      ) : null}
      <span className={labelPart.className} style={labelPart.style} {...labelButtonProps}>
        {labelContent}
      </span>
      {showRemove ? (
        <button
          type="button"
          className={removePart.className}
          style={removePart.style}
          aria-label={removeText}
          onClick={handleRemove}
        >
          <Icon name="x" size="sm" />
        </button>
      ) : null}
    </span>,
    tooltip
  );
});

Badge.displayName = 'Badge';
