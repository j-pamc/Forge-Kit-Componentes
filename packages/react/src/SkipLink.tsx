'use client';

import type { AnchorHTMLAttributes } from 'react';
import { useForgeKC } from './context';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type SkipLinkPartsProps = PartsProps<'root'>;

export interface SkipLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement>, SkipLinkPartsProps {
  /** Target id of the main landmark. */
  href?: string;
  /** Link text (context `appShell.skipToContent`). */
  label?: string;
}

/** The first focusable control: jumps to the main landmark (A40). */
export function SkipLink(inputProps: SkipLinkProps) {
  const props = useDefaults('SkipLink', inputProps);
  const part = useParts<'root'>('skip-link', props);
  const {
    href = '#main',
    label,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts } = useForgeKC();
  const text = label || texts?.['appShell.skipToContent'] || 'Skip to content'; // an empty label must not leave an unnamed link
  const root = part('root');

  return withTooltip(
    <a {...rest} href={href} className={root.className} style={root.style}>
      {text}
    </a>,
    tooltip
  );
}

SkipLink.displayName = 'SkipLink';
