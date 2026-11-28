'use client';

import {
  forwardRef,
  cloneElement,
  isValidElement,
  useCallback,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode
} from 'react';
import { useForgeKC, useShortcut } from './context';
import { messagesFor } from '@forgekc/core';
import { Kbd } from './Kbd';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonPart = 'icon' | 'label' | 'spinner';
type ButtonPartsProps = PartsProps<ButtonPart>;

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'>,
    ButtonPartsProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  /** true = aria-disabled (focus is kept); false = native disabled. Spec section 4. */
  focusableWhenDisabled?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
  /** Requires aria-label — dev error if missing (file 04, section 6). */
  iconOnly?: boolean;
  fullWidth?: boolean;
  /** Native button type; `button` by default so it never submits a form by accident. */
  type?: 'button' | 'submit' | 'reset';
  /** Renders the single child with merged props (router Link, ADR-0004). */
  asChild?: boolean;
  /** Recorded shortcut, e.g. `Mod+K`: shown with Kbd and registered with the shortcut engine. */
  shortcut?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Per-part class names: root, icon, label and spinner. */
  classNames?: Partial<Record<ButtonPart | 'root', string>>;
  /** Per-part inline styles: root, icon, label and spinner. */
  styles?: Partial<Record<ButtonPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay) so the button can be styled from zero. */
  unstyled?: boolean;
  texts?: { loading?: string };
  children?: ReactNode;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('button');

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(inputProps, ref) {
  const props = useDefaults('Button', inputProps);
  const part = useParts<ButtonPart>('button', props);
  const {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    focusableWhenDisabled = false,
    icon,
    iconEnd,
    iconOnly = false,
    fullWidth = false,
    type = 'button',
    asChild = false,
    shortcut,
    color,
    background,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip,
    children,
    onClick,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLButtonElement>(null);
  useContrastWarning('Button', rootRef, color, background);

  useShortcut(
    {
      id: `button.${shortcut}`,
      keys: shortcut ?? '',
      run: () => rootRef.current?.click()
    },
    Boolean(shortcut) && !disabled && !loading
  );

  const shortcutNode = shortcut ? (
    <span className="fkc-button__shortcut" aria-hidden="true">
      <Kbd keys={shortcut.split('+')} />
    </span>
  ) : null;

  const setRootRef = useCallback(
    (node: HTMLButtonElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  if (process.env.NODE_ENV !== 'production') {
    const hasName = Boolean(rest['aria-label'] ?? rest['aria-labelledby']);
    if (iconOnly && !hasName) {
      console.error('[ForgeKC] <Button iconOnly> missing aria-label. Add aria-label.');
    }
  }

  const loadingText = texts?.loading ?? ctxTexts?.['button.loading'] ?? DEFAULT_TEXTS.loading;
  // An icon-only button has no visible text, so its accessible name doubles as the tip.
  const resolvedTooltip =
    tooltip ?? (iconOnly ? (rest['aria-label'] as string | undefined) : undefined);

  const root = part('root', {
    className: fullWidth ? 'fkc-button--full' : undefined,
    style: colorStyle('button', color, background)
  });

  const stateProps = {
    'data-fkc-variant': variant,
    'data-fkc-size': size,
    ...(loading ? { 'data-fkc-loading': '', 'aria-busy': true as const } : {}),
    ...(disabled ? { 'data-fkc-disabled': '' } : {}),
    ...(disabled && focusableWhenDisabled ? { 'aria-disabled': true as const } : {})
  };

  const guard = (event: MouseEvent<HTMLElement>) => {
    if (loading || disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    (onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
  };

  const spinner = loading ? (
    <span className={part('spinner').className} aria-hidden="true" />
  ) : null;

  const status = loading ? (
    <span className={unstyled ? undefined : 'fkc-visually-hidden'} role="status">
      {loadingText}
    </span>
  ) : null;

  if (asChild) {
    if (!isValidElement(children)) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[ForgeKC] <Button asChild> requires exactly one child element.');
      }
      return null;
    }
    const child = children as ReactElement<any>;
    const tag = typeof child.type === 'string' ? child.type.toLowerCase() : '';
    const isNativeButton =
      tag === 'button' ||
      (tag === 'input' &&
        ['button', 'submit', 'reset', 'image'].includes(
          String(child.props.type ?? 'text').toLowerCase()
        ));
    const isLink = tag === 'a' && Boolean(child.props.href);
    const isInteractive = isNativeButton || isLink || tag === 'summary';
    // A disabled button must leave the tab order unless focusableWhenDisabled is set.
    const locked = disabled && !focusableWhenDisabled;

    const childOnClick = child.props.onClick as
      | ((event: MouseEvent<HTMLElement>) => void)
      | undefined;
    const childOnKeyDown = child.props.onKeyDown as
      | ((event: KeyboardEvent<HTMLElement>) => void)
      | undefined;
    const restOnKeyDown = rest.onKeyDown as
      | ((event: KeyboardEvent<HTMLElement>) => void)
      | undefined;

    const activate = (event: MouseEvent<HTMLElement>) => {
      if (loading || disabled) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      childOnClick?.(event);
      if (!event.defaultPrevented) {
        (onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event);
      }
    };

    // Enter and Space activate a child that is not natively interactive.
    const activateFromKeyboard = (event: KeyboardEvent<HTMLElement>) => {
      childOnKeyDown?.(event);
      restOnKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (loading || disabled) return;
      event.currentTarget.click();
    };

    const merged = [root.className, child.props.className].filter(Boolean).join(' ') || undefined;
    const childChildren = (
      <>
        {child.props.children}
        {shortcutNode}
        {loading ? cloneElement(spinner!, { key: 'fkc-button-spinner' }) : null}
        {loading ? cloneElement(status!, { key: 'fkc-button-status' }) : null}
      </>
    );

    const mergedProps: Record<string, unknown> = {
      ...rest,
      ...stateProps,
      className: merged,
      onClick: activate,
      ...(loading || disabled ? { 'aria-disabled': true } : {}),
      style: {
        ...(child.props.style as CSSProperties | undefined),
        ...root.style
      },
      ref: setRootRef
    };

    if (isNativeButton) {
      if (locked) mergedProps.disabled = true;
    } else if (isLink) {
      if (locked) {
        mergedProps.href = undefined;
        mergedProps.tabIndex = -1;
      }
    } else if (typeof child.type === 'string') {
      // A plain non-interactive element (a span, a div) becomes a keyboard button. A component child (a router Link,
      // for example) renders its own element and keeps its own role.
      mergedProps.role = child.props.role ?? 'button';
      mergedProps.tabIndex = child.props.tabIndex ?? (locked ? -1 : 0);
      mergedProps.onKeyDown = activateFromKeyboard;
    }

    return withTooltip(cloneElement(child, mergedProps, childChildren), resolvedTooltip);
  }

  return withTooltip(
    <button
      {...rest}
      {...stateProps}
      ref={setRootRef}
      type={type}
      className={root.className}
      style={root.style}
      disabled={disabled && !focusableWhenDisabled}
      onClick={guard}
    >
      {icon ? <span className={part('icon').className}>{icon}</span> : null}
      {iconOnly ? children : <span className={part('label').className}>{children}</span>}
      {iconEnd ? (
        <span className={part('icon', { className: 'fkc-button__icon--end' }).className}>
          {iconEnd}
        </span>
      ) : null}
      {spinner}
      {status}
      {shortcutNode}
    </button>,
    resolvedTooltip
  );
});

Button.displayName = 'Button';
