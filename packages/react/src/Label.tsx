'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

type LabelPartsProps = PartsProps<'root'>;

export interface LabelProps extends HTMLAttributes<HTMLSpanElement>, LabelPartsProps {
  /** Text size token. */
  size?: 'sm' | 'md';
  children?: ReactNode;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

export function Label(inputProps: LabelProps) {
  const props = useDefaults('Label', inputProps);
  const part = useParts<'root'>('label', props);
  const {
    size = 'md',
    children,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    color: _color,
    ...rest
  } = props;
  const root = part('root', { style: colorStyle('label', props.color, undefined) });

  return withTooltip(
    <span {...rest} className={root.className} style={root.style} data-fkc-size={size}>
      {children}
    </span>,
    tooltip
  );
}

Label.displayName = 'Label';
