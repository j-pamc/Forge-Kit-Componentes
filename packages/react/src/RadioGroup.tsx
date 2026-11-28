'use client';

import {
  forwardRef,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { FieldMessages, RequiredMark, useFieldMeta } from './field-meta';
import { Radio } from './Radio';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export interface RadioOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export type RadioGroupPart = 'legend' | 'option' | 'field' | 'mark' | 'label';
type RadioGroupPartsProps = PartsProps<RadioGroupPart>;

/**
 * `className`, `style` and every native `<fieldset>` attribute land on the root. The attributes
 * belonging to the native controls (`name`, `value`, `checked`, `disabled`) keep going to the
 * radio `<input>`s: they are derived from the group props, not from the root rest props.
 */
export interface RadioGroupProps
  extends Omit<HTMLAttributes<HTMLFieldSetElement>, 'onChange' | 'defaultValue'>,
    RadioGroupPartsProps {
  /** Choices: `{ value, label, disabled? }`. */
  options: RadioOption[];
  /** Selected value (controlled). */
  value?: string;
  /** Initially selected value (uncontrolled). */
  defaultValue?: string;
  /** Receives the value, not the event. */
  onChange?: (value: string) => void;
  /** Legend of the fieldset; plain text or any node, like the Checkbox label. */
  label?: ReactNode;
  /** Marks the group invalid; a string also becomes the message. */
  error?: boolean | string;
  /** Message shown when invalid; takes precedence over a string `error`. */
  errorMessage?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the group as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Radio size, exposed as `data-fkc-size` on the root. */
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  /** Form field name shared by the radios. */
  name?: string;
  /** Layout of the options: stacked (vertical, default) or a wrapping row (horizontal). */
  orientation?: 'vertical' | 'horizontal';
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/**
 * Native by principle (spec section 4): type=radio inputs with a shared name —
 * single Tab, arrows move and select (RTL included) with no code of our own.
 */
export const RadioGroup = forwardRef<HTMLFieldSetElement, RadioGroupProps>(function RadioGroup(
  inputProps,
  ref
) {
  const props = useDefaults('RadioGroup', inputProps);
  const part = useParts<RadioGroupPart>('radio-group', props);
  const {
    options,
    value,
    defaultValue,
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
    // Consumed by useParts; kept out of the DOM rest props and forwarded to each Radio item.
    className: _className,
    style: _style,
    classNames,
    styles,
    unstyled,
    tooltip,
    ...rest
  } = props;
  const reactId = useId();
  const groupName = name ?? `${reactId}-radio`;
  const meta = useFieldMeta({ hint, error, errorMessage });
  const rootRef = useRef<HTMLFieldSetElement>(null);
  useContrastWarning('RadioGroup', rootRef, color, background);

  const setRootRef = (node: HTMLFieldSetElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<string | undefined>(defaultValue);
  const selected = isControlled ? value : inner;

  const select = (optionValue: string) => {
    if (!isControlled) setInner(optionValue);
    onChange?.(optionValue);
  };

  const root = part('root', { style: colorStyle('radio-group', color, background) });
  const legendPart = part('legend');

  // The item visual lives in Radio. With `unstyled`, Radio keeps only the classes we pass here,
  // so the group keeps its own classes (and drops them all when the group is unstyled).
  const itemClassName = (base: string, custom: string | undefined) =>
    [unstyled ? undefined : base, custom].filter(Boolean).join(' ') || undefined;

  return withTooltip(
    <fieldset
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      disabled={disabled}
      data-fkc-size={size}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-orientation={orientation}
      aria-invalid={meta.invalid ? true : undefined}
      aria-required={required ? true : undefined}
      aria-describedby={[rest['aria-describedby'], meta.describedBy].filter(Boolean).join(' ') || undefined}
    >
      {label ? (
        <legend {...legendPart}>
          {label}
          {required ? <RequiredMark /> : null}
        </legend>
      ) : null}
      {options.map((option) => (
        <Radio
          key={option.value}
          unstyled
          label={option.label}
          name={groupName}
          value={option.value}
          checked={selected === option.value}
          disabled={disabled || option.disabled}
          onChange={() => select(option.value)}
          classNames={{
            root: itemClassName('fkc-radio-group__option', classNames?.option),
            control: itemClassName('fkc-radio-group__field', classNames?.field),
            indicator: itemClassName('fkc-radio-group__mark', classNames?.mark),
            label: itemClassName('fkc-radio-group__label', classNames?.label)
          }}
          styles={{
            root: styles?.option,
            control: styles?.field,
            indicator: styles?.mark,
            label: styles?.label
          }}
        />
      ))}
      <FieldMessages meta={meta} hint={hint} />
    </fieldset>,
    tooltip
  );
});

RadioGroup.displayName = 'RadioGroup';
