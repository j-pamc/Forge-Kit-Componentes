'use client';

import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type RadioPart = 'control' | 'indicator' | 'label';
type RadioPartsProps = PartsProps<RadioPart>;

/**
 * A single radio item: the visual shared by `RadioGroup` and DataTable single selection.
 * `className`/`style` and the `classNames`/`styles` parts customize the label root and its
 * control, indicator and label. Native input attributes (`name`, `value`, `disabled`,
 * `aria-label`, `tabIndex`, …) stay on the `<input>` the ref points to; `onChange` reports the
 * boolean checked state, not the event.
 */
export interface RadioProps
  extends Omit<
      InputHTMLAttributes<HTMLInputElement>,
      'checked' | 'onChange' | 'children' | 'color' | 'size'
    >,
    RadioPartsProps {
  /** Checked state (controlled). */
  checked?: boolean;
  /** Initial state when uncontrolled. */
  defaultChecked?: boolean;
  /** Receives the boolean, not the event. */
  onChange?: (checked: boolean) => void;
  /** Visible label; the wrapping `<label>` also labels the native control. */
  label?: ReactNode;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(inputProps, ref) {
  const props = useDefaults('Radio', inputProps);
  const part = useParts<RadioPart>('radio', props);
  const {
    label,
    checked,
    defaultChecked,
    onChange,
    name,
    value,
    disabled,
    // Consumed by useParts; kept out of the native control attributes.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...controlRest
  } = props;

  const rootPart = part('root');
  const controlPart = part('control');
  const indicatorPart = part('indicator');
  const labelPart = part('label');

  return withTooltip(
    <label className={rootPart.className} style={rootPart.style}>
      <input
        {...controlRest}
        ref={ref}
        type="radio"
        className={controlPart.className}
        style={controlPart.style}
        name={name}
        value={value}
        checked={checked}
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        disabled={disabled}
        onChange={(event) => {
          if (!disabled) onChange?.(event.target.checked);
        }}
      />
      <span {...indicatorPart} aria-hidden="true" />
      <span {...labelPart}>{label}</span>
    </label>,
    tooltip
  );
});

Radio.displayName = 'Radio';
