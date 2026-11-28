'use client';

import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useSyncExternalStore,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { useFormContext } from './Form';
import { defaultMessages } from '@forgekc/core';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export interface FormFieldRenderProps {
  id: string;
  hintId: string;
  errorId: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

export type FormFieldPart = 'label' | 'required' | 'hint' | 'error';
type FormFieldPartsProps = PartsProps<FormFieldPart>;

/** Control attributes are cloned onto the child; every other DOM prop stays on the root. */
const CONTROL_PROPS = new Set(['id', 'name', 'autoComplete', 'inputMode']);

/**
 * `className`, `style` and the root `<div>` attributes land on the wrapper. The attributes that
 * belong to the native control — `id`, `name`, `autoComplete`, `inputMode` and every `aria-*`
 * (including the ids of the hint and error lines FormField generates) — keep going to the child
 * control through the clone or the render prop. All other DOM props land on the root.
 */
export interface FormFieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    FormFieldPartsProps {
  /** Visible label. */
  label?: string;
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the visible error message. */
  error?: boolean | string;
  /** Visible error message; marks the field invalid when not empty. */
  errorMessage?: string;
  /** Marks the field as required. */
  required?: boolean;
  /** Label above (`vertical`) or beside (`horizontal`) the control. */
  orientation?: 'vertical' | 'horizontal';
  /** Native control attributes, cloned onto the child instead of the wrapper. */
  id?: string;
  name?: string;
  autoComplete?: string;
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
  texts?: { required?: string };
  /** Render-prop (recommended) or single element (cloned with ARIA). */
  children: ReactNode | ((field: FormFieldRenderProps) => ReactNode);
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_REQUIRED = defaultMessages['form.required'];
const EMPTY_SUBSCRIBE = () => () => {};

export function FormField(inputProps: FormFieldProps) {
  const props = useDefaults('FormField', inputProps);
  const part = useParts<FormFieldPart>('form-field', props);
  const {
    label,
    hint,
    error,
    errorMessage,
    required = false,
    orientation = 'vertical',
    texts,
    children,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const form = useFormContext();
  const reactId = useId();
  const fieldId = `${reactId}-field`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;

  const controlRest: Record<string, unknown> = {};
  const rootRest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (CONTROL_PROPS.has(key) || key.startsWith('aria-')) controlRest[key] = value;
    else rootRest[key] = value;
  }

  const childIsElement = isValidElement(children);
  const childProps = childIsElement
    ? (children as ReactElement<Record<string, unknown>>).props
    : undefined;
  const controlId =
    typeof childProps?.id === 'string'
      ? childProps.id
      : typeof controlRest.id === 'string'
        ? controlRest.id
        : fieldId;

  // A `name` on the wrapper or on the cloned child joins the field to Form validation errors.
  const fieldName =
    typeof controlRest.name === 'string'
      ? controlRest.name
      : typeof childProps?.name === 'string'
        ? childProps.name
        : undefined;
  const formError = useSyncExternalStore(
    form ? form.subscribeError : EMPTY_SUBSCRIBE,
    () => (form && fieldName ? form.getError(fieldName) : undefined),
    () => undefined
  );

  const message = errorMessage
    ? errorMessage
    : typeof error === 'string' && error
      ? error
      : undefined;
  // Form validation wins over the static error prop so `validate()`/`setError()` are visible.
  const shownMessage = formError ?? message;
  const describedBy =
    [hint ? hintId : null, shownMessage ? errorId : null].filter(Boolean).join(' ') || undefined;
  const invalid = error === true || Boolean(shownMessage);

  // Registration in the Form (focus on first error + summary). Outside a Form, it does nothing.
  // Only the static prop error is registered; `validate()`/`setError()` messages live in the
  // Form's error map, so they never go stale in the field registry.
  useEffect(() => {
    if (!form) return;
    return form.register({ id: controlId, name: fieldName, label, error: message });
  }, [form, controlId, fieldName, label, message]);

  const requiredText = texts?.required ?? ctxTexts?.['form.required'] ?? DEFAULT_REQUIRED;

  let control: ReactNode;
  if (typeof children === 'function') {
    control = children({ id: controlId, hintId, errorId, describedBy, invalid, required });
  } else if (childIsElement) {
    const child = children as ReactElement<Record<string, unknown>>;
    // `required` only belongs on components and native form controls; other host elements are not labelable controls.
    const acceptsRequired =
      typeof child.type !== 'string' || ['input', 'select', 'textarea'].includes(child.type);
    control = cloneElement(child, {
      ...controlRest,
      id: controlId,
      // The control's own ids and the generated hint/error ids are both kept.
      'aria-describedby':
        [childProps?.['aria-describedby'] as string | undefined, controlRest['aria-describedby'] as string | undefined, describedBy]
          .filter(Boolean)
          .join(' ') || undefined,
      // An invalid field is invalid even when the control says otherwise; a clean field keeps the control's own value.
      'aria-invalid': invalid ? true : (childProps?.['aria-invalid'] ?? controlRest['aria-invalid']),
      ...(required ? (acceptsRequired ? { required: true } : { 'aria-required': true }) : {})
    });
  } else {
    control = children;
  }

  const root = part('root', {
    className: orientation === 'horizontal' ? 'fkc-form-field--horizontal' : undefined,
    style: colorStyle('form-field', color, background)
  });
  const labelPart = part('label');
  const requiredPart = part('required');
  const hintPart = part('hint');
  const errorPart = part('error');

  return withTooltip(
    <div
      {...(rootRest as HTMLAttributes<HTMLDivElement>)}
      className={root.className}
      style={root.style}
      data-fkc-invalid={invalid ? '' : undefined}
    >
      {label ? (
        <label {...labelPart} htmlFor={controlId}>
          {label}
          {required ? (
            <span {...requiredPart} aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? (
            <span className={unstyled ? undefined : 'fkc-visually-hidden'}>{requiredText}</span>
          ) : null}
        </label>
      ) : null}
      {control}
      {hint ? (
        <span {...hintPart} id={hintId}>
          {hint}
        </span>
      ) : null}
      {shownMessage ? (
        <span {...errorPart} id={errorId}>
          {shownMessage}
        </span>
      ) : null}
    </div>,
    tooltip
  );
}

FormField.displayName = 'FormField';
