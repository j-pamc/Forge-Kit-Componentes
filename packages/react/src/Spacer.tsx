'use client';

import type { HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type SpacerPartsProps = PartsProps<'root'>;

export interface SpacerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    SpacerPartsProps {
  /** Amount of room. */
  size?: 'sm' | 'md' | 'lg';
}

/** Empty flex room (spec/components/Divider.md, section 4.5). */
export function Spacer(inputProps: SpacerProps) {
  const props = useDefaults('Spacer', inputProps);
  const part = useParts<'root'>('spacer', props);
  const {
    size = 'md',
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const root = part('root');

  return withTooltip(
    <div
      {...rest}
      className={root.className}
      style={root.style}
      data-fkc-size={size}
      aria-hidden="true"
    />,
    tooltip
  );
}

Spacer.displayName = 'Spacer';
