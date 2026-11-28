'use client';

import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import { useFormContext } from './Form';

export interface UseFormFieldOptions<T = unknown> {
  /** Name used by the collected values, `defaultValues`/`values` and `validate` errors. */
  name: string;
  /** Current value of the custom control. */
  value: T;
  /** Called when the form programmatically writes a value (defaults, `reset`, `setValues`). */
  onChange: (value: T) => void;
  /** Optional summary label; falls back to the generated id. */
  label?: string;
  /** Overrides the generated control id. */
  id?: string;
}

export interface UseFormFieldResult {
  /** Apply to the custom control so the label and the error summary can focus it. */
  id: string;
  name: string;
  /** Validation message set by `Form.validate` or `helpers.setError`. */
  error: string | undefined;
  invalid: boolean;
  /** Id of the error node, for `aria-describedby`. */
  errorId: string;
  /** `errorId` when there is an error, otherwise undefined. */
  describedBy: string | undefined;
  /** Spreadable control attributes (`id`, `name`, `aria-invalid`, `aria-describedby`). */
  fieldProps: {
    id: string;
    name: string;
    'aria-invalid': true | undefined;
    'aria-describedby': string | undefined;
  };
}

const EMPTY_SUBSCRIBE = () => () => {};

/**
 * Joins a custom control (ColorPicker, Slider, a third-party editor, …) to the surrounding
 * `<Form>`: its value is collected on submit, `defaultValues`/`values`/`reset()` can write it,
 * and `validate()` messages reach the control and the error summary.
 *
 * The value is read through a ref, so the latest render always wins without re-registering.
 * Outside a `<Form>` the hook is inert and returns an error-free, self-contained field.
 */
export function useFormField<T = unknown>(options: UseFormFieldOptions<T>): UseFormFieldResult {
  const form = useFormContext();
  const reactId = useId();
  const id = options.id ?? `${reactId}-field`;
  const errorId = `${reactId}-error`;

  const valueRef = useRef(options.value);
  valueRef.current = options.value;
  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;
  const nameRef = useRef(options.name);
  nameRef.current = options.name;

  useEffect(() => {
    if (!form) return;
    return form.register({ id, name: options.name, label: options.label });
  }, [form, id, options.name, options.label]);

  useEffect(() => {
    if (!form) return;
    return form.registerControl({
      name: options.name,
      id,
      getValue: () => valueRef.current,
      setValue: (next) => onChangeRef.current(next as T)
    });
  }, [form, id, options.name]);

  const error = useSyncExternalStore(
    form ? form.subscribeError : EMPTY_SUBSCRIBE,
    () => (form ? form.getError(nameRef.current) : undefined),
    () => undefined
  );

  const invalid = Boolean(error);
  const describedBy = error ? errorId : undefined;

  return {
    id,
    name: options.name,
    error,
    invalid,
    errorId,
    describedBy,
    fieldProps: {
      id,
      name: options.name,
      'aria-invalid': invalid ? true : undefined,
      'aria-describedby': describedBy
    }
  };
}
