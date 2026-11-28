'use client';

import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type FieldGroupPart = 'legend' | 'error';
type FieldGroupPartsProps = PartsProps<FieldGroupPart>;

export interface FieldGroupProps
  extends Omit<HTMLAttributes<HTMLFieldSetElement>, 'children'>,
    FieldGroupPartsProps {
  /** Legend of the fieldset. */
  label?: string;
  /** Marks the group invalid; a string is also used as the visible error message. */
  error?: boolean | string;
  /** Visible error message; marks the group invalid when not empty. */
  errorMessage?: string;
  children?: ReactNode;
}

export function FieldGroup(inputProps: FieldGroupProps) {
  const props = useDefaults('FieldGroup', inputProps);
  const part = useParts<FieldGroupPart>('field-group', props);
  const {
    label,
    error,
    errorMessage,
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
  const reactId = useId();
  const errorId = `${reactId}-error`;
  const message = errorMessage ? errorMessage : typeof error === 'string' && error ? error : undefined;
  const invalid = error === true || Boolean(message);
  const root = part('root');
  const legend = part('legend');
  const errorPart = part('error');

  return withTooltip(
    <fieldset
      {...rest}
      className={root.className}
      style={root.style}
      data-fkc-invalid={invalid ? '' : undefined}
      aria-invalid={invalid ? true : rest['aria-invalid']}
      aria-describedby={[rest['aria-describedby'], message ? errorId : undefined].filter(Boolean).join(' ') || undefined}
    >
      {label ? (
        <legend className={legend.className} style={legend.style}>
          {label}
        </legend>
      ) : null}
      {children}
      {message ? (
        <span className={errorPart.className} style={errorPart.style} id={errorId}>
          {message}
        </span>
      ) : null}
    </fieldset>,
    tooltip
  );
}

FieldGroup.displayName = 'FieldGroup';
