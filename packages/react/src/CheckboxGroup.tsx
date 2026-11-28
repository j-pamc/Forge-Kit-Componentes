'use client';

import { useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { defaultMessages } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { Checkbox } from './Checkbox';
import { FieldMessages, RequiredMark, useFieldMeta } from './field-meta';
import { useForgeKC } from './context';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export interface CheckboxOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export type CheckboxGroupPart = 'legend';
type CheckboxGroupPartsProps = PartsProps<CheckboxGroupPart>;

/**
 * `className`, `style` and every native `<fieldset>` attribute land on the root. The attributes
 * belonging to the native controls (`name`, `checked`, `disabled`, `size`) keep going to the
 * `<Checkbox>` children: they are derived from the group props, not from the root rest props.
 */
export interface CheckboxGroupProps
  extends Omit<HTMLAttributes<HTMLFieldSetElement>, 'onChange' | 'defaultValue'>,
    CheckboxGroupPartsProps {
  /** Choices: `{ value, label, disabled? }`. */
  options: CheckboxOption[];
  /** Selected values (controlled). */
  value?: string[];
  /** Initially selected values (uncontrolled). */
  defaultValue?: string[];
  /** Emits the full array (value, not the event). */
  onChange?: (values: string[]) => void;
  /** Legend of the fieldset; plain text or any node, like the Checkbox label. */
  label?: ReactNode;
  /** Error state or message; a truthy value sets `aria-invalid` on the fieldset. */
  error?: boolean | string;
  /** Explicit error message; overrides a string `error` and is linked by `aria-describedby`. */
  errorMessage?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the group as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Checkbox size, exposed as `data-fkc-size` on the root. */
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  /** Form field name shared by the checkboxes. */
  name?: string;
  /** Layout of the options: stacked (vertical, default) or a wrapping row (horizontal). */
  orientation?: 'vertical' | 'horizontal';
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

export function CheckboxGroup(inputProps: CheckboxGroupProps) {
  const props = useDefaults('CheckboxGroup', inputProps);
  const part = useParts<CheckboxGroupPart>('checkbox-group', props);
  const {
    options,
    value,
    defaultValue = [],
    onChange,
    label,
    error,
    errorMessage,
    hint,
    required,
    size = 'md',
    disabled,
    name,
    orientation = 'vertical',
    color,
    background,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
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
  const meta = useFieldMeta({ hint, error, errorMessage });
  const rootRef = useRef<HTMLFieldSetElement>(null);
  useContrastWarning('CheckboxGroup', rootRef, color, background);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<string[]>(defaultValue);
  const current = isControlled ? value : inner;

  // A value is the identity of an option, so a repeated value keeps its first option.
  const uniqueOptions = options.filter(
    (option, index) => options.findIndex((item) => item.value === option.value) === index
  );
  const optionValues = uniqueOptions.map((option) => option.value);
  const selected = current.filter((optionValue) => optionValues.includes(optionValue));

  const toggle = (optionValue: string) => {
    const nextSet = new Set(selected);
    if (nextSet.has(optionValue)) {
      nextSet.delete(optionValue);
    } else {
      nextSet.add(optionValue);
    }
    const next = optionValues.filter((item) => nextSet.has(item));
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const describedBy = [ariaDescribedBy, meta.describedBy].filter(Boolean).join(' ') || undefined;
  const hasCallerName = Boolean(ariaLabel || ariaLabelledBy);
  const fallbackLabel = texts?.['checkboxGroup.label'] ?? defaultMessages['checkboxGroup.label'];

  const root = part('root', { style: colorStyle('checkbox-group', color, background) });
  const legendPart = part('legend');
  const hiddenLegendPart = part('legend', { className: 'fkc-visually-hidden' });

  return withTooltip(
    <fieldset
      {...rest}
      ref={rootRef}
      className={root.className}
      style={root.style}
      disabled={disabled}
      data-fkc-size={size}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-orientation={orientation}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-invalid={meta.invalid ? true : ariaInvalid}
      aria-describedby={describedBy}
    >
      {label ? (
        <legend {...legendPart}>
          {label}
          {required ? (
            <RequiredMark />
          ) : null}
        </legend>
      ) : hasCallerName ? null : (
        <legend {...hiddenLegendPart}>
          {fallbackLabel}
          {required ? <RequiredMark /> : null}
        </legend>
      )}
      {uniqueOptions.map((option) => (
        <Checkbox
          key={option.value}
          name={name}
          value={option.value}
          label={option.label}
          checked={selected.includes(option.value)}
          disabled={disabled || option.disabled}
          size={size}
          onChange={() => toggle(option.value)}
        />
      ))}
      <FieldMessages meta={meta} hint={hint} />
    </fieldset>,
    tooltip
  );
}

CheckboxGroup.displayName = 'CheckboxGroup';
