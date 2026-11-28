'use client';

import type { ElementType, HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type VisuallyHiddenPartsProps = PartsProps<'root'>;

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLElement>, VisuallyHiddenPartsProps {
  /** Element to render. */
  as?: ElementType;
}

/** Content for assistive technology only (A40). */
export function VisuallyHidden(inputProps: VisuallyHiddenProps) {
  const props = useDefaults('VisuallyHidden', inputProps);
  const part = useParts<'root'>('visually-hidden', props);
  const {
    as: Tag = 'span',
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
    <Tag {...rest} className={root.className} style={root.style} />,
    tooltip
  );
}

VisuallyHidden.displayName = 'VisuallyHidden';
