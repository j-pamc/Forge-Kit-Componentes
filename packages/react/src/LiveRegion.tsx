'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type LiveRegionPartsProps = PartsProps<'root'>;

export interface LiveRegionProps extends HTMLAttributes<HTMLDivElement>, LiveRegionPartsProps {
  /** `polite` (status) or `assertive` (alert). */
  politeness?: 'polite' | 'assertive';
  /** Text to announce; falls back to `children`. */
  message?: ReactNode;
  /** Sets `aria-busy` while content is updating. */
  busy?: boolean;
  /** Shows the region instead of hiding it visually. */
  visible?: boolean;
  children?: ReactNode;
}

/** Polite/assertive announcements, hidden unless `visible` (A40/P9 seed). */
export function LiveRegion(inputProps: LiveRegionProps) {
  const props = useDefaults('LiveRegion', inputProps);
  const part = useParts<'root'>('live-region', props);
  const {
    politeness = 'polite',
    message,
    busy = false,
    visible = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    children,
    ...rest
  } = props;
  const root = part('root');

  return withTooltip(
    <div
      {...rest}
      className={root.className}
      style={root.style}
      role={politeness === 'assertive' ? 'alert' : 'status'}
      aria-live={politeness}
      aria-atomic="true"
      aria-busy={busy ? 'true' : undefined}
      data-fkc-visible={visible ? '' : undefined}
    >
      {message ?? children}
    </div>,
    tooltip
  );
}

LiveRegion.displayName = 'LiveRegion';
