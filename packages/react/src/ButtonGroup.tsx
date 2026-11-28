'use client';

import { forwardRef, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ButtonGroupOrientation = 'horizontal' | 'vertical';
export type ButtonGroupSize = 'sm' | 'md' | 'lg';
type ButtonGroupPartsProps = PartsProps<'root'>;

export interface ButtonGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    ButtonGroupPartsProps {
  /** Direction of the row. */
  orientation?: ButtonGroupOrientation;
  /** Group-level size token; children keep their own props. */
  size?: ButtonGroupSize;
  /** Merge borders and radii between neighbours (default true). */
  attached?: boolean;
  /** Accessible name of the group. */
  label?: string;
  className?: string;
  /** The Buttons in the group. */
  children?: ReactNode;
}

export const ButtonGroup = forwardRef<HTMLDivElement, ButtonGroupProps>(function ButtonGroup(
  inputProps,
  ref
) {
  const props = useDefaults('ButtonGroup', inputProps);
  const part = useParts<'root'>('button-group', props);
  const {
    orientation,
    size,
    attached,
    label,
    children,
    role,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const warned = useRef(false);
  const resolvedRole = role ?? 'group';
  const resolvedLabel = ariaLabel || label;
  const resolvedOrientation = orientation ?? 'horizontal';
  const resolvedSize = size ?? 'md';
  const resolvedAttached = attached ?? true;

  if (process.env.NODE_ENV !== 'production' && !warned.current) {
    if (resolvedRole === 'group' && !resolvedLabel && !ariaLabelledBy) {
      warned.current = true;
      console.error(
        '[ForgeKC] <ButtonGroup> has role="group" but no label. Add a label for an accessible name.'
      );
    }
  }

  const root = part('root');

  return withTooltip(
    <div
      ref={ref}
      {...rest}
      className={root.className}
      style={root.style}
      role={resolvedRole}
      aria-label={resolvedLabel}
      aria-labelledby={ariaLabelledBy}
      data-fkc-orientation={resolvedOrientation}
      data-fkc-size={resolvedSize}
      data-fkc-attached={resolvedAttached ? 'true' : 'false'}
    >
      {children}
    </div>,
    tooltip
  );
});

ButtonGroup.displayName = 'ButtonGroup';
