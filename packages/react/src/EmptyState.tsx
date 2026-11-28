'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { defaultMessages } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type EmptyStateVariant = 'no-data' | 'no-results' | 'error' | 'offline' | 'custom';
export type EmptyStatePart =
  | 'illustration'
  | 'content'
  | 'title'
  | 'description'
  | 'actions'
  | 'action'
  | 'secondary';
type EmptyStatePartsProps = PartsProps<EmptyStatePart>;

export interface EmptyStateTexts {
  title?: string;
  noData?: string;
  noResults?: string;
  error?: string;
  offline?: string;
}

export interface EmptyStateProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'>,
    EmptyStatePartsProps {
  /** `no-data`, `no-results`, `error`, `offline` or `custom`; selects the default title. */
  variant?: EmptyStateVariant;
  /** Defaults to empty.<variant>; custom renders none unless given (rule 1). */
  title?: ReactNode;
  /** Supporting text. */
  description?: ReactNode;
  /** Defaults to the own icon for the variant (rule 2); custom → none. */
  illustration?: ReactNode;
  /** Primary action. */
  action?: ReactNode;
  /** Secondary action. */
  secondaryAction?: ReactNode;
  /** Overrides for the default titles (`title` applies to the current variant). */
  texts?: EmptyStateTexts;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TITLES: Record<Exclude<EmptyStateVariant, 'custom'>, string> = {
  'no-data': defaultMessages['empty.noData'],
  'no-results': defaultMessages['empty.noResults'],
  error: defaultMessages['empty.error'],
  offline: defaultMessages['empty.offline']
};

const ICON_BY_VARIANT: Record<Exclude<EmptyStateVariant, 'custom'>, 'home' | 'search' | 'alert' | 'info'> = {
  'no-data': 'home',
  'no-results': 'search',
  error: 'alert',
  offline: 'info'
};

/** The "nothing to show" block (A32, spec/components/EmptyState.md). */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  inputProps,
  ref
) {
  const props = useDefaults('EmptyState', inputProps);
  const part = useParts<EmptyStatePart>('empty-state', props);
  const {
    variant = 'no-data',
    title,
    description,
    illustration,
    action,
    secondaryAction,
    texts,
    color,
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
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('EmptyState', rootRef, color, undefined);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  const key = variant === 'custom' ? null : (`empty.${variant === 'no-data' ? 'noData' : variant === 'no-results' ? 'noResults' : variant}` as const);
  const variantKey: keyof EmptyStateTexts =
    variant === 'no-data'
      ? 'noData'
      : variant === 'no-results'
        ? 'noResults'
        : variant === 'error'
          ? 'error'
          : 'offline';
  const defaultTitle =
    variant === 'custom'
      ? texts?.title
      : (texts?.[variantKey] ??
        texts?.title ??
        ctxTexts?.[key!] ??
        DEFAULT_TITLES[variant as Exclude<EmptyStateVariant, 'custom'>]);
  const resolvedTitle = title ?? defaultTitle;
  const showIllustration = illustration !== undefined || variant !== 'custom';
  const root = part('root', { style: colorStyle('empty-state', color, undefined) });
  const illustrationPart = part('illustration');
  const contentPart = part('content');
  const titlePart = part('title');
  const descriptionPart = part('description');
  const actionsPart = part('actions');
  const actionPart = part('action');
  const secondaryPart = part('secondary');

  return withTooltip(
    <div
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      data-fkc-variant={variant}
    >
      {showIllustration ? (
        // the built-in icon is decorative; a custom illustration keeps whatever accessibility the caller gave it
        <span
          className={illustrationPart.className}
          style={illustrationPart.style}
          aria-hidden={illustration === undefined ? 'true' : undefined}
        >
          {illustration ?? (
            <Icon name={ICON_BY_VARIANT[variant as Exclude<EmptyStateVariant, 'custom'>]} />
          )}
        </span>
      ) : null}
      <div className={contentPart.className} style={contentPart.style}>
        {resolvedTitle ? (
          <p className={titlePart.className} style={titlePart.style}>
            {resolvedTitle}
          </p>
        ) : null}
        {description ? (
          <p className={descriptionPart.className} style={descriptionPart.style}>
            {description}
          </p>
        ) : null}
        {action || secondaryAction ? (
          <div className={actionsPart.className} style={actionsPart.style}>
            {action ? (
              <span className={actionPart.className} style={actionPart.style}>
                {action}
              </span>
            ) : null}
            {secondaryAction ? (
              <span className={secondaryPart.className} style={secondaryPart.style}>
                {secondaryAction}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>,
    tooltip
  );
});

EmptyState.displayName = 'EmptyState';
