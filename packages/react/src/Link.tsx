'use client';

import {
  cloneElement,
  forwardRef,
  isValidElement,
  useCallback,
  useRef,
  type HTMLAttributes,
  type ReactElement
} from 'react';
import { Icon } from './Icon';
import { colorStyle, useContrastWarning } from './color-props';
import { safeHref } from './shared/sanitize';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type LinkPart = 'external';
type LinkPartsProps = PartsProps<LinkPart>;

export interface LinkProps
  extends Omit<HTMLAttributes<HTMLAnchorElement>, 'href'>,
    LinkPartsProps {
  /** Destination. The child's own `href` wins when `asChild` is set. */
  href: string;
  /** Opens in a new tab with secured rel and shows the external-link Icon (spec rule 3). */
  external?: boolean;
  /** Render the single child with href/classes merged (router-aware). */
  asChild?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(inputProps, ref) {
  const props = useDefaults('Link', inputProps);
  const part = useParts<LinkPart>('link', props);
  const {
    href,
    external = false,
    asChild = false,
    color,
    children,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const rootRef = useRef<HTMLAnchorElement>(null);
  useContrastWarning('Link', rootRef, color, undefined);
  const setRootRef = useCallback(
    (node: HTMLAnchorElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const root = part('root', { style: colorStyle('link', color, undefined) });
  const externalPart = part('external');
  const resolvedHref = safeHref(href);
  if (process.env.NODE_ENV !== 'production' && resolvedHref === undefined) {
    console.error(`[ForgeKC] <Link> dropped an unsafe href: ${href}`);
  }
  const externalProps = external
    ? { target: '_blank', rel: 'noopener noreferrer', 'data-fkc-external': '' }
    : {};
  const externalIcon = external ? (
    <Icon
      name="external-link"
      size="sm"
      className={externalPart.className}
      style={externalPart.style}
    />
  ) : null;

  if (asChild) {
    if (!isValidElement(children)) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[ForgeKC] <Link asChild> requires exactly one child element.');
      }
      // Degrade to a plain anchor instead of deleting the link when the child is not a single element.
      return withTooltip(
        <a
          {...rest}
          ref={setRootRef}
          className={root.className}
          href={resolvedHref}
          style={root.style}
          {...externalProps}
        >
          {children}
          {externalIcon}
        </a>,
        tooltip
      );
    }
    const child = children as ReactElement<Record<string, unknown>>;
    const childHref = typeof child.props.href === 'string' ? child.props.href : undefined;
    return withTooltip(
      cloneElement(child, {
        ...externalProps,
        ...rest,
        href: safeHref(childHref ?? href),
        className: [root.className, child.props.className as string | undefined]
          .filter(Boolean)
          .join(' '),
        style: { ...(child.props.style as React.CSSProperties | undefined), ...root.style },
        ref: setRootRef,
        children: (
          <>
            {child.props.children}
            {externalIcon}
          </>
        )
      }),
      tooltip
    );
  }

  return withTooltip(
    <a
      {...rest}
      ref={setRootRef}
      className={root.className}
      href={resolvedHref}
      style={root.style}
      {...externalProps}
    >
      {children}
      {externalIcon}
    </a>,
    tooltip
  );
});

Link.displayName = 'Link';
