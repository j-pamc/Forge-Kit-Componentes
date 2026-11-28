'use client';

import { forwardRef, type HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type DividerPart = 'label';
type DividerPartsProps = PartsProps<DividerPart>;

export interface DividerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    DividerPartsProps {
  /** `horizontal` or `vertical`. */
  orientation?: 'horizontal' | 'vertical';
  /** Line style. */
  variant?: 'solid' | 'dashed' | 'dotted';
  /** Text shown in the line. */
  label?: string;
  /** Where the label sits on the line. */
  labelPosition?: 'start' | 'center' | 'end';
  /** Space around the line. */
  spacing?: 'none' | 'sm' | 'md';
}

export const Divider = forwardRef<HTMLDivElement, DividerProps>(function Divider(inputProps, ref) {
  const props = useDefaults('Divider', inputProps);
  const part = useParts<DividerPart>('divider', props);
  const {
    orientation = 'horizontal',
    variant = 'solid',
    label,
    labelPosition = 'center',
    spacing = 'md',
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const positionClass =
    labelPosition === 'start'
      ? 'fkc-divider--start'
      : labelPosition === 'end'
        ? 'fkc-divider--end'
        : null;
  const root = part('root', { className: positionClass });
  const labelPart = part('label');

  return withTooltip(
    <div
      {...rest}
      ref={ref}
      role="separator"
      className={root.className}
      style={root.style}
      aria-orientation={orientation}
      data-fkc-orientation={orientation}
      data-fkc-variant={variant}
      data-fkc-spacing={spacing}
    >
      {label ? (
        <span className={labelPart.className} style={labelPart.style}>
          {label}
        </span>
      ) : null}
    </div>,
    tooltip
  );
});

Divider.displayName = 'Divider';
