'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import {
  applyValues,
  clearFormControls,
  collectFormValues,
  flattenValues,
  setPath,
  type CustomControl,
  type FormValidator,
  type FormValues
} from './Form/values';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type { FormValidationResult, FormValidator, FormValues } from './Form/values';

export type FormPart = 'summary';

export interface RegisteredField {
  id: string;
  /** The `name` that joins this field to the collected values and to `validate` errors. */
  name?: string;
  label?: string;
  error?: string;
}

/** A custom control (ColorPicker, Slider, …) registered by `useFormField`. */
export type RegisteredControl = CustomControl;

/** Helpers handed to `onSubmit(values, helpers)`. */
export interface FormHelpers {
  /** Clears or restores `defaultValues` and drops every validation error. */
  reset: () => void;
  /** Sets (or clears, with an empty message) the validation error of one field. */
  setError: (name: string, message?: string) => void;
  /** Merges values into the form, updating native controls and custom controls. */
  setValues: (values: FormValues) => void;
}

interface FormContextValue {
  register: (field: RegisteredField) => () => void;
  registerControl: (control: RegisteredControl) => () => void;
  /** Subscribes to validation-error changes; used by FormField and useFormField. */
  subscribeError: (listener: () => void) => () => void;
  /** The validation message for a field name, if any. */
  getError: (name?: string) => string | undefined;
}

const FormContext = createContext<FormContextValue | null>(null);

/** Returns null outside a <Form> — the FormField works on its own. */
export function useFormContext(): FormContextValue | null {
  return useContext(FormContext);
}

export interface FormProps extends PartsProps<FormPart> {
  /**
   * SPA by principle: the submit is always preventDefault (ADR-0004). May return a Promise.
   * Receives the collected values and the form helpers.
   */
  onSubmit?: (values: FormValues, helpers: FormHelpers) => void | Promise<void>;
  /** Runs after the internal reset (defaults restored, errors cleared, dirty flag dropped). */
  onReset?: (event: FormEvent<HTMLFormElement>) => void;
  /** Values written into the fields by `name` on mount and on `reset()`. */
  defaultValues?: FormValues;
  /** Controlled values: kept in sync with the fields; pair with `onValuesChange`. */
  values?: FormValues;
  /** Called with the current values whenever a field changes (and by `setValues`). */
  onValuesChange?: (values: FormValues) => void;
  /** Returns `{ [name]: message }`; blocks the submit and focuses the first invalid field. */
  validate?: FormValidator;
  /** Default true (aligned with security.forms.preventDoubleSubmit). */
  preventDoubleSubmit?: boolean;
  /** Asks the browser to confirm before leaving the page while the form is dirty. */
  confirmOnLeave?: boolean;
  texts?: { errorSummary?: string; errorSummaryOne?: string; submitFailed?: string };
  children?: ReactNode;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('form');

const safeKey = (values: FormValues): string | undefined => {
  try {
    return JSON.stringify(values);
  } catch {
    return undefined;
  }
};

/** Applies the dotted/indexed paths of `patch` on top of a fresh copy of `base`. */
const mergeValues = (base: FormValues, patch: FormValues): FormValues => {
  const merged: FormValues = { ...base };
  for (const [path, value] of flattenValues(patch)) setPath(merged, path, value);
  return merged;
};

export function Form(inputProps: FormProps) {
  const props = useDefaults('Form', inputProps);
  const part = useParts<FormPart>('form', props);
  const {
    onSubmit,
    onReset,
    defaultValues,
    values,
    onValuesChange,
    validate,
    preventDoubleSubmit = true,
    confirmOnLeave = false,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    children,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const formRef = useRef<HTMLFormElement | null>(null);
  const fieldsRef = useRef(new Map<string, RegisteredField>());
  const controlsRef = useRef(new Map<string, RegisteredControl>());
  const [, bump] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false); // synchronous guard: state is stale between two clicks in one tick
  const [dirty, setDirty] = useState(false);
  // A new object per failure so an identical message still moves focus to the summary.
  const [submitFailure, setSubmitFailure] = useState<{ message: string } | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);

  // Validation errors and their subscribers (FormField and useFormField).
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const errorsRef = useRef<Record<string, string>>({});
  const listenersRef = useRef(new Set<() => void>());
  const applyRef = useRef(false); // programmatic values must not mark the form dirty or emit changes
  const lastValuesKey = useRef<string | undefined>(undefined);
  const initialised = useRef(false);

  const defaultValuesRef = useRef(defaultValues);
  defaultValuesRef.current = defaultValues;
  const onValuesChangeRef = useRef(onValuesChange);
  onValuesChangeRef.current = onValuesChange;
  const validateRef = useRef(validate);
  validateRef.current = validate;

  const publishErrors = useCallback((next: Record<string, string>) => {
    errorsRef.current = next;
    setFormErrors(next);
    listenersRef.current.forEach((listener) => listener());
  }, []);

  const subscribeError = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const getError = useCallback((name?: string) => (name ? errorsRef.current[name] : undefined), []);

  // Stable: the context value never changes (otherwise → register/re-render loop).
  const register = useCallback((field: RegisteredField) => {
    fieldsRef.current.set(field.id, field);
    bump((n) => n + 1);
    return () => {
      fieldsRef.current.delete(field.id);
      bump((n) => n + 1);
    };
  }, []);

  const registerControl = useCallback((control: RegisteredControl) => {
    const previous = controlsRef.current.get(control.name);
    controlsRef.current.set(control.name, control);
    return () => {
      // A newer registration for the same name wins; only remove our own.
      if (controlsRef.current.get(control.name) === control) {
        if (previous) controlsRef.current.set(control.name, previous);
        else controlsRef.current.delete(control.name);
      }
    };
  }, []);

  const contextValue = useMemo(
    () => ({ register, registerControl, subscribeError, getError }),
    [register, registerControl, subscribeError, getError]
  );

  /**
   * Names dropped by a controlled `values` object. They are excluded from `collect()` so the
   * submitted payload matches the controlled state instead of resending an empty string.
   */
  const removedNames = useRef<Set<string>>(new Set());
  /** Names present in the previous controlled `values`, used to detect removals. */
  const presentNames = useRef<Set<string> | null>(null);

  const collect = useCallback((): FormValues => {
    if (!formRef.current) return {};
    const raw = collectFormValues(formRef.current, [...controlsRef.current.values()]);
    if (removedNames.current.size === 0) return raw;
    const next: FormValues = {};
    for (const [name, value] of flattenValues(raw)) {
      if (!removedNames.current.has(name)) setPath(next, name, value);
    }
    return next;
  }, []);

  /** Writes values into the native/custom controls without firing change side effects. */
  const apply = useCallback((next: FormValues, clearMissing = false) => {
    const form = formRef.current;
    if (!form) return;
    applyRef.current = true;
    try {
      applyValues(form, [...controlsRef.current.values()], next, { clearMissing });
    } finally {
      applyRef.current = false;
    }

    const present = new Set(flattenValues(next).map(([name]) => name));
    for (const name of present) removedNames.current.delete(name);
    if (clearMissing && presentNames.current) {
      for (const name of presentNames.current) if (!present.has(name)) removedNames.current.add(name);
    }
    presentNames.current = present;
  }, []);

  const reset = useCallback(() => {
    const form = formRef.current;
    applyRef.current = true;
    try {
      if (form) {
        clearFormControls(form, [...controlsRef.current.values()]);
        const defaults = defaultValuesRef.current ?? {};
        applyValues(form, [...controlsRef.current.values()], defaults);
        lastValuesKey.current = safeKey(defaults);
        removedNames.current.clear();
        presentNames.current = new Set(flattenValues(defaults).map(([name]) => name));
      }
    } finally {
      applyRef.current = false;
    }
    publishErrors({});
    setSubmitted(false);
    setSubmitFailure(null);
    setDirty(false);
  }, [publishErrors]);

  const setError = useCallback(
    (name: string, message?: string) => {
      const next = { ...errorsRef.current };
      if (message) next[name] = message;
      else delete next[name];
      publishErrors(next);
      if (message) setSubmitted(true);
    },
    [publishErrors]
  );

  const setValues = useCallback(
    (next: FormValues) => {
      const current = collect();
      apply(next);
      lastValuesKey.current = safeKey(next);
      onValuesChangeRef.current?.(mergeValues(current, next));
    },
    [apply, collect]
  );

  const helpers = useMemo<FormHelpers>(
    () => ({ reset, setError, setValues }),
    [reset, setError, setValues]
  );

  // Mount: defaultValues. Controlled `values` take over and re-sync on identity/content change.
  useEffect(() => {
    if (values !== undefined) {
      const key = safeKey(values);
      initialised.current = true;
      if (key !== undefined && key === lastValuesKey.current) return;
      lastValuesKey.current = key;
      apply(values, true);
      return;
    }
    if (initialised.current) return;
    initialised.current = true;
    const defaults = defaultValuesRef.current ?? {};
    lastValuesKey.current = safeKey(defaults);
    apply(defaults);
  }, [apply, values]);

  const textOf = (key: 'errorSummary' | 'errorSummaryOne' | 'submitFailed'): string =>
    texts?.[key] ?? ctxTexts?.[`form.${key}`] ?? DEFAULT_TEXTS[key];

  /** Registered fields plus names that only have a validation error (`setError`). */
  const invalidFields = (errors: Record<string, string>): RegisteredField[] => {
    const result: RegisteredField[] = [];
    const seen = new Set<string>();
    for (const field of fieldsRef.current.values()) {
      const message = (field.name ? errors[field.name] : undefined) ?? field.error;
      if (message) {
        result.push({ ...field, error: message });
        if (field.name) seen.add(field.name);
      }
    }
    for (const [name, message] of Object.entries(errors)) {
      if (seen.has(name)) continue;
      const control = controlsRef.current.get(name);
      result.push({ id: control?.id ?? name, name, error: message });
    }
    return result;
  };

  const hasErrors = (errors: Record<string, string>): boolean => {
    if (Object.keys(errors).length > 0) return true;
    for (const field of fieldsRef.current.values()) {
      if (field.error) return true;
    }
    return false;
  };

  const focusField = (field: RegisteredField): void => {
    const direct = document.getElementById(field.id);
    if (direct) {
      direct.focus();
      return;
    }
    // No element with that id (plain named control): focus the first control with the name.
    const name = field.name;
    const form = formRef.current;
    if (!name || !form) return;
    const control = Array.from(form.elements).find(
      (element) => (element as { name?: string }).name === name
    ) as HTMLElement | undefined;
    control?.focus();
  };

  const publishValidation = (
    result: Record<string, string | undefined> | void,
    publish = true
  ): boolean => {
    if (publish) {
      const next: Record<string, string> = {};
      for (const [name, message] of Object.entries(result ?? {})) {
        if (message) next[name] = message;
      }
      publishErrors(next);
    }

    const invalid = invalidFields(errorsRef.current);
    if (invalid.length > 0) {
      setSubmitted(true);
      focusField(invalid[0]!);
      return false;
    }
    return true;
  };

  const saved = () => {
    // A successful save is a clean state: no leave warning and no stale server failure.
    setDirty(false);
    setSubmitFailure(null);
    // Validation errors set by the consumer during the submit stay visible.
    setSubmitted(hasErrors(errorsRef.current));
  };

  const failed = (reason: unknown) => {
    const message =
      reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : undefined;
    setSubmitFailure({ message: message || textOf('submitFailed') });
    setSubmitted(true);
  };

  const runSubmit = (values: FormValues) => {
    const result = onSubmit?.(values, helpers);
    if (result && typeof (result as Promise<void>).then === 'function') {
      submittingRef.current = true;
      setSubmitting(true);
      // Unlock on success and on failure; a rejection stays visible (not swallowed) for the consumer.
      void (result as Promise<void>).then(saved, failed).finally(() => {
        submittingRef.current = false;
        setSubmitting(false);
      });
    } else {
      saved();
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); // SPA: no submit reloads the page
    if (preventDoubleSubmit && submittingRef.current) return;

    const values = collect();
    const validator = validateRef.current;
    if (!validator) {
      // No validator: keep errors set by the consumer (setError) and only check them.
      if (publishValidation(undefined, false)) runSubmit(values);
      return;
    }

    let result: ReturnType<NonNullable<typeof validator>>;
    try {
      result = validator(values);
    } catch (reason) {
      failed(reason);
      return;
    }

    if (result && typeof (result as Promise<unknown>).then === 'function') {
      submittingRef.current = true;
      setSubmitting(true);
      void (result as Promise<Record<string, string | undefined> | void>)
        .then((resolved) => {
          if (publishValidation(resolved)) runSubmit(values);
        }, failed)
        .finally(() => {
          submittingRef.current = false;
          setSubmitting(false);
        });
      return;
    }

    if (publishValidation(result as Record<string, string | undefined> | void)) runSubmit(values);
  };

  const handleChange = () => {
    if (applyRef.current) return;
    setDirty(true);
    onValuesChangeRef.current?.(collect());
  };

  useEffect(() => {
    if (!confirmOnLeave) return;
    const handler = (event: Event) => {
      if (dirty) event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [confirmOnLeave, dirty]);

  useEffect(() => {
    if (submitFailure) summaryRef.current?.focus();
  }, [submitFailure]);

  // `formErrors` is state so a publish re-renders the summary even before the fields re-register.
  const errors = invalidFields(formErrors);
  const errorCountText = (errors.length === 1
    ? textOf('errorSummaryOne')
    : textOf('errorSummary')
  ).replace('{count}', String(errors.length));
  const summaryTitle = errors.length > 0 ? errorCountText : (submitFailure?.message ?? errorCountText);
  const showSummary = submitted && (errors.length > 0 || Boolean(submitFailure));
  const root = part('root');
  const summary = part('summary');

  return (
    <FormContext.Provider value={contextValue}>
      <form
        {...rest}
        ref={formRef}
        onReset={(event) => {
          // A native reset would restore the initial DOM values and skip our defaults/errors.
          event.preventDefault();
          reset();
          onReset?.(event);
        }}
        className={root.className}
        style={root.style}
        data-fkc-dirty={dirty ? '' : undefined}
        data-fkc-invalid={showSummary ? '' : undefined}
        data-fkc-busy={submitting ? '' : undefined}
        aria-busy={submitting ? true : undefined}
        onChangeCapture={handleChange}
        onSubmit={handleSubmit}
        noValidate
      >
        {showSummary ? (
          <div className={summary.className} style={summary.style} role="alert" tabIndex={-1} ref={summaryRef}>
            <p className="fkc-form__summary-title">
              <Icon name="alert" size="sm" />
              {summaryTitle}
            </p>
            {submitFailure && errors.length > 0 ? (
              <p className="fkc-form__summary-failure">{submitFailure.message}</p>
            ) : null}
            {errors.length > 0 ? (
              <ul>
                {errors.map((f) => (
                  <li key={f.id}>
                    <a
                      href={`#${f.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        focusField(f);
                      }}
                    >
                      {f.label ?? f.name ?? f.id} — {f.error}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        {children}
      </form>
    </FormContext.Provider>
  );
}

Form.displayName = 'Form';
