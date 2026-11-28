'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { FieldMessages, useFieldMeta } from './field-meta';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type CheckboxPart = 'control' | 'field' | 'indicator' | 'label';
type CheckboxPartsProps = PartsProps<CheckboxPart>;

/** Native `<input>` attributes that stay on the control; every other DOM prop goes to the root. */
const CONTROL_PROPS = new Set([
  'autoCapitalize',
  'autoComplete',
  'autoCorrect',
  'autoFocus',
  'enterKeyHint',
  'form',
  'inputMode',
  'list',
  'pattern',
  'placeholder',
  'readOnly',
  'spellCheck'
]);

function splitRest(rest: Record<string, unknown>) {
  const control: Record<string, unknown> = {};
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (CONTROL_PROPS.has(key) || key.startsWith('aria-')) control[key] = value;
    else root[key] = value;
  }
  return { control, root };
}

/**
 * A checkbox with an optional label, hint and error line. `className`, `style` and every other
 * DOM prop land on the root `<div>`; `classNames`/`styles` target the control, field, indicator
 * and label parts; `unstyled` drops the `fkc-*` classes. Attributes that belong to the native
 * control — `id`, `name`, `value`, `required`, `autoFocus`, `autoComplete`, `inputMode`, `form`
 * and every `aria-*` (including the ids `FormField` passes) — stay on the `<input>`, which is the
 * ref target.
 */
export interface CheckboxProps
  extends Omit<
      InputHTMLAttributes<HTMLInputElement>,
      | 'onChange'
      | 'checked'
      | 'defaultChecked'
      | 'children'
      | 'color'
      | 'size'
      | 'value'
    >,
    CheckboxPartsProps {
  /** Text color for the label: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color for the box: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Checked state (controlled). */
  checked?: boolean;
  /** Initial checked state (uncontrolled). */
  defaultChecked?: boolean;
  /** Receives the boolean, not the event. */
  onChange?: (checked: boolean) => void;
  /** Value submitted with the form when checked. */
  value?: string;
  /** Mixed state; cleared by the next change. */
  indeterminate?: boolean;
  /** Visible label. */
  label?: ReactNode;
  /** Error state or message; a truthy value sets `aria-invalid` on the field. */
  error?: boolean | string;
  /** Explicit error message; overrides a string `error` and is linked by `aria-describedby`. */
  errorMessage?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Control size, exposed as `data-fkc-size` on the root. */
  size?: 'sm' | 'md' | 'lg';
  /** Form field name. */
  name?: string;
  /** Autocomplete hint forwarded to the native control. */
  autoComplete?: string;
  /** Marks the field as required. */
  required?: boolean;
  disabled?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  inputProps,
  ref
) {
  const props = useDefaults('Checkbox', inputProps);
  const part = useParts<CheckboxPart>('checkbox', props);
  const {
    id,
    checked,
    defaultChecked = false,
    onChange,
    value,
    indeterminate = false,
    label,
    error,
    errorMessage,
    hint,
    size = 'md',
    name,
    autoComplete,
    required,
    disabled,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { control: controlRest, root: rootRest } = splitRest(
    rest as Record<string, unknown>
  );
  const reactId = useId();
  const fieldId = `${reactId}-field`;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const meta = useFieldMeta({ hint, error, errorMessage });
  const describedBy =
    [controlRest['aria-describedby'] as string | undefined, meta.describedBy]
      .filter(Boolean)
      .join(' ') || undefined;
  useContrastWarning('Checkbox', rootRef, color, background);

  const isControlled = checked !== undefined;

  // The mixed state lives in React as well as in the DOM: the browser clears the
  // `indeterminate` property on activation, so the root attribute and the CSS that reads it
  // must switch with it instead of following the prop alone.
  const [mixed, setMixed] = useState(indeterminate);
  const lastIndeterminate = useRef(indeterminate);
  if (lastIndeterminate.current !== indeterminate) {
    lastIndeterminate.current = indeterminate;
    setMixed(indeterminate);
  }

  const setRef = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  // indeterminate is not a serializable attribute — it is applied directly to the DOM.
  // Re-applied after every render so an external reset cannot leave the box out of sync.
  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = mixed;
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setMixed(false);
    if (inputRef.current) inputRef.current.indeterminate = false;
    onChange?.(event.target.checked);
  };

  const rootPart = part('root', { style: colorStyle('checkbox', color, background) });
  const controlPart = part('control');
  const fieldPart = part('field');
  const indicatorPart = part('indicator');
  const labelPart = part('label');

  return withTooltip(
    <div
      {...(rootRest as HTMLAttributes<HTMLDivElement>)}
      ref={rootRef}
      className={rootPart.className}
      style={rootPart.style}
      data-fkc-size={size}
      data-fkc-invalid={meta.invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-state={mixed ? 'indeterminate' : undefined}
    >
      <label
        className={controlPart.className}
        style={controlPart.style}
        htmlFor={id ?? fieldId}
      >
        <input
          {...(controlRest as InputHTMLAttributes<HTMLInputElement>)}
          ref={setRef}
          id={id ?? fieldId}
          type="checkbox"
          className={fieldPart.className}
          style={fieldPart.style}
          value={value}
          name={name}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          checked={checked}
          defaultChecked={isControlled ? undefined : defaultChecked}
          aria-invalid={meta.invalid ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
        />
        <span className={indicatorPart.className} style={indicatorPart.style} aria-hidden="true" />
        <span className={labelPart.className} style={labelPart.style}>
          {label}
        </span>
      </label>
      <FieldMessages meta={meta} hint={hint} />
    </div>,
    tooltip
  );
});

Checkbox.displayName = 'Checkbox';
