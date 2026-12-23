import { forwardRef, type AnchorHTMLAttributes, type ElementType } from 'react';
import { componentHref } from './sanitize';

export interface SafeLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Router link of the app (`linkComponent`); a plain anchor by default. */
  as?: ElementType;
}

/**
 * The anchor every data-driven component renders. An unsafe URL (`javascript:`, `data:`) loses its
 * href and falls back to a plain anchor, because router links throw when they get no href.
 */
export const SafeLink = forwardRef<HTMLAnchorElement, SafeLinkProps>(function SafeLink(
  { as = 'a', href, ...rest },
  ref
) {
  const safe = componentHref(href);
  const Component: ElementType = safe === undefined ? 'a' : as;
  return <Component {...rest} {...(ref ? { ref } : null)} href={safe} />;
});
