'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from 'react';
import { colorStyle, cssColor, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type CardVariant = 'outlined' | 'elevated' | 'filled';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardPart = 'media' | 'header' | 'body' | 'footer' | 'actions';
type CardPartsProps = PartsProps<CardPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts `classNames.<part>`
 * and `styles.<part>`, and every other DOM prop lands on the root element.
 */
export interface CardProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    CardPartsProps {
  /** Surface treatment. */
  variant?: CardVariant;
  /** Padding token for the whole card. */
  padding?: CardPadding;
  /** Element to render (default `div`). No role is added. */
  as?: ElementType;
  /** Media content shown above the header (an image, chart…). */
  media?: ReactNode;
  /** Header content, rendered only when given. */
  header?: ReactNode;
  /** Footer content, rendered only when given. */
  footer?: ReactNode;
  /** Actions shown last, below the body/footer. */
  actions?: ReactNode;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** The body, rendered only when given. */
  children?: ReactNode;
}

/** A part is shown only when it carries content; an empty or whitespace-only string is absent. */
const hasPart = (part: ReactNode): boolean =>
  part != null && !(typeof part === 'string' && part.trim() === '');

/** A bordered surface that groups related content. */
export const Card = forwardRef<HTMLElement, CardProps>(function Card(inputProps, ref) {
  const props = useDefaults('Card', inputProps);
  const part = useParts<CardPart>('card', props);
  const {
    as: Tag = 'div',
    variant = 'outlined',
    padding = 'md',
    media,
    header,
    footer,
    actions,
    children,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    role,
    tabIndex,
    onClick,
    onKeyDown,
    ...rest
  } = props;
  const rootRef = useRef<HTMLElement>(null);
  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('Card', rootRef, color, background);

  const clickable = Boolean(onClick);
  const footerColor = cssColor(color);
  const root = part('root', {
    style: {
      ...(colorStyle('card', color, background) ?? {}),
      ...(footerColor ? { '--fkc-card-footer-fg': footerColor } : null)
    } as CSSProperties
  });
  const headerPart = part('header');
  const bodyPart = part('body');
  const footerPart = part('footer');
  const mediaPart = part('media');
  const actionsPart = part('actions');

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (!clickable || event.defaultPrevented || event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      event.currentTarget.click();
    }
  };

  return (
    <Tag
      {...rest}
      ref={setRootRef}
      role={role ?? (clickable ? 'button' : undefined)}
      tabIndex={clickable ? (tabIndex ?? 0) : tabIndex}
      className={root.className}
      data-fkc-variant={variant}
      data-fkc-padding={padding}
      data-fkc-clickable={clickable ? 'true' : undefined}
      style={root.style}
      onClick={onClick}
      onKeyDown={handleKeyDown}
    >
      {hasPart(media) ? (
        <div className={mediaPart.className} style={mediaPart.style}>
          {media}
        </div>
      ) : null}
      {hasPart(header) ? (
        <div className={headerPart.className} style={headerPart.style}>
          {header}
        </div>
      ) : null}
      {hasPart(children) ? (
        <div className={bodyPart.className} style={bodyPart.style}>
          {children}
        </div>
      ) : null}
      {hasPart(footer) ? (
        <div className={footerPart.className} style={footerPart.style}>
          {footer}
        </div>
      ) : null}
      {hasPart(actions) ? (
        <div className={actionsPart.className} style={actionsPart.style}>
          {actions}
        </div>
      ) : null}
    </Tag>
  );
});

Card.displayName = 'Card';
