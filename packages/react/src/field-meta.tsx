'use client';

import { useId, type ReactNode } from 'react';
import { defaultMessages } from '@forgekc/core';
import { useForgeKC } from './context';

/** The props every form control shares for its help text, error and required marking. */
export interface FieldMetaProps {
  /** Help text linked by `aria-describedby`. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the visible error message. */
  error?: boolean | string;
  /** Marks the field as required. */
  required?: boolean;
}

export interface FieldMeta {
  hintId: string;
  errorId: string;
  /** Text of the error line, if any. */
  message: string | undefined;
  /** True when `error` is set or a message exists (or when `alsoInvalid` is true). */
  invalid: boolean;
  /** Ids for `aria-describedby`: the hint and the error line that are rendered, plus `extra`. */
  describedBy: string | undefined;
}

/** A string `error` is also the visible message. */
export function resolveFieldError(error?: boolean | string): string | undefined {
  return typeof error === 'string' && error ? error : undefined;
}

/**
 * Ids, validity and `aria-describedby` for the hint and error lines of a control.
 * `extra` adds ids of other descriptions (a count, a format help); `alsoInvalid` adds an
 * internal invalid state such as a failed parse.
 */
export function useFieldMeta(
  { hint, error }: FieldMetaProps,
  options: { extra?: Array<string | undefined>; alsoInvalid?: boolean } = {}
): FieldMeta {
  const reactId = useId();
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const message = resolveFieldError(error);
  const invalid = error === true || Boolean(message) || Boolean(options.alsoInvalid);
  const describedBy =
    [...(options.extra ?? []), hint ? hintId : undefined, message ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;
  return { hintId, errorId, message, invalid, describedBy };
}

/** The hint and error lines. Place it after the control. */
export function FieldMessages({ meta, hint }: { meta: FieldMeta; hint?: ReactNode }) {
  return (
    <>
      {hint ? (
        <span className="fkc-field-hint" id={meta.hintId}>
          {hint}
        </span>
      ) : null}
      {meta.message ? (
        <span className="fkc-field-error" id={meta.errorId}>
          {meta.message}
        </span>
      ) : null}
    </>
  );
}

/** The required marker of a group: a visible asterisk plus the same text FormField gives screen readers. */
export function RequiredMark({ text }: { text?: string }) {
  const { texts } = useForgeKC();
  return (
    <>
      <span className="fkc-form-field__required" aria-hidden="true">
        *
      </span>
      <span className="fkc-visually-hidden"> {text ?? texts?.['form.required'] ?? defaultMessages['form.required']}</span>
    </>
  );
}
