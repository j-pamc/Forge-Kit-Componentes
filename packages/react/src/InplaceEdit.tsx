'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type FocusEvent,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { Input } from './Input';
import { messagesFor } from '@forgekc/core';
import { isComposing } from './ime';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

/** Validator result: `true` accepts, a string and `false` reject the value. */
export type InplaceEditValidate = (value: string) => boolean | string;
export type InplaceEditPart = 'display' | 'value' | 'editor' | 'field' | 'error' | 'status';
type InplaceEditPartsProps = PartsProps<InplaceEditPart>;

export interface InplaceEditProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'>,
    InplaceEditPartsProps {
  /** Controlled value shown in display mode. */
  value?: string;
  /** Initial value when the component is uncontrolled. */
  defaultValue?: string;
  /** Called with the confirmed value, not the event. */
  onChange?: (value: string) => void;
  /** Called when Escape cancels the edit. */
  onCancel?: () => void;
  /** Accessible name of the field. */
  label: string;
  /** Text shown in display mode when there is no value. */
  placeholder?: string;
  /** Prevents activating the display button or editing the value. */
  disabled?: boolean;
  /** Uses a textarea and confirms with Ctrl+Enter instead of Enter. */
  multiline?: boolean;
  /** Blur confirms the draft; with `false` it cancels and restores the value (default true). */
  saveOnBlur?: boolean;
  /** Validates on confirm; a string is the reason for rejection. */
  validate?: InplaceEditValidate;
  /** Marks the value invalid; a string is also used as the reason. */
  error?: boolean | string;
  /** Overrides for the visible texts. */
  texts?: {
    edit?: string;
    editing?: string;
    saved?: string;
    canceled?: string;
    invalid?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('inplaceEdit');

export const InplaceEdit = forwardRef<HTMLDivElement, InplaceEditProps>(function InplaceEdit(
  inputProps,
  ref
) {
  const props = useDefaults('InplaceEdit', inputProps);
  const part = useParts<InplaceEditPart>('inplace-edit', props);
  const {
    value,
    defaultValue,
    onChange,
    onCancel,
    label,
    placeholder,
    disabled = false,
    multiline = false,
    saveOnBlur = true,
    validate,
    error,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const errorId = `${reactId}-error`;

  const controlled = value !== undefined;
  const [inner, setInner] = useState(defaultValue ?? '');
  const current = controlled ? value : inner;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const displayRef = useRef<HTMLButtonElement>(null);
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const composingRef = useRef(false);
  const skipBlurRef = useRef(false);
  const editingRef = useRef(false);
  const returnFocusRef = useRef(false);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`inplaceEdit.${key}`] ?? DEFAULT_TEXTS[key];

  const externalMessage = typeof error === 'string' && error ? error : undefined;
  const shownError = externalMessage ?? validationError ?? undefined;
  const invalid = error === true || Boolean(externalMessage) || Boolean(shownError);

  useEffect(() => {
    if (!editing) return;
    fieldRef.current?.focus();
    fieldRef.current?.select();
  }, [editing]);

  // A controlled parent can replace the value while the editor is open: keep the draft in step.
  // Running only on `value` changes keeps an uncontrolled draft untouched when editing starts.
  useEffect(() => {
    if (controlled && editing) setDraft(value ?? '');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new value replaces the draft, not the start of the edit
  }, [value]);

  useEffect(() => {
    if (editing || !returnFocusRef.current) return;
    returnFocusRef.current = false;
    displayRef.current?.focus();
  }, [editing]);

  // The library field owns its attributes; the error line with role="alert" belongs here.
  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    if (shownError) field.setAttribute('aria-describedby', errorId);
    else field.removeAttribute('aria-describedby');
    if (invalid) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }, [shownError, invalid, errorId, editing]);

  const startEditing = () => {
    if (disabled || editing) return;
    skipBlurRef.current = false;
    composingRef.current = false;
    setDraft(current);
    setValidationError(null);
    editingRef.current = true;
    setEditing(true);
    setStatus(textOf('editing').replace('{label}', label));
  };

  const finish = (nextStatus: string, restoreFocus = true) => {
    skipBlurRef.current = true;
    composingRef.current = false;
    editingRef.current = false;
    returnFocusRef.current = restoreFocus;
    setEditing(false);
    setStatus(nextStatus);
  };

  const confirm = (restoreFocus = true) => {
    const result = validate?.(draft);
    if (result === false || (typeof result === 'string' && result.length > 0)) {
      setValidationError(typeof result === 'string' ? result : textOf('invalid'));
      // A rejected value keeps the editor open: if focus left it, bring it back so the
      // draft can be corrected. A blur toward another control keeps that control focused.
      if (restoreFocus) fieldRef.current?.focus();
      return;
    }
    setValidationError(null);
    // An unchanged draft closes the editor but is not reported as a change.
    if (draft === current) {
      finish(textOf('saved').replace('{label}', label), restoreFocus);
      return;
    }
    if (!controlled) setInner(draft);
    onChange?.(draft);
    finish(textOf('saved').replace('{label}', label), restoreFocus);
  };

  const cancel = (restoreFocus = true) => {
    setDraft(current);
    setValidationError(null);
    onCancel?.();
    finish(textOf('canceled'), restoreFocus);
  };

  const handleFieldKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (composingRef.current || isComposing(event)) return; // IME owns Enter and Escape while composing
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    if (event.key === 'Enter') {
      const confirms = !multiline || event.ctrlKey || event.metaKey;
      if (!confirms) return;
      event.preventDefault();
      event.stopPropagation();
      confirm();
    }
  };

  const handleDisplayKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      event.stopPropagation();
      startEditing();
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false;
      return;
    }
    if (!editingRef.current) return;
    // Focus went to another control on purpose: do not pull it back to the display button.
    const restoreFocus = !event.relatedTarget;
    if (saveOnBlur) confirm(restoreFocus);
    else cancel(restoreFocus);
  };

  const displayText = current.length > 0 ? current : (placeholder ?? '');
  const empty = current.length === 0;
  const root = part('root', { style: colorStyle('inplace-edit', props.color, props.background) });
  const fieldClass = part('field', { className: 'fkc-inplace-edit__field--frameless' }).className;

  return (
    <div
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-editing={editing ? '' : undefined}
      data-fkc-multiline={multiline ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
    >
      {editing ? (
        <span className={part('editor').className} style={part('editor').style}>
          <Input
            ref={(node) => {
              fieldRef.current = node;
            }}
            className="fkc-inplace-edit__editor-root"
            classNames={{ field: fieldClass }}
            multiline={multiline}
            resize={false}
            rows={1}
            value={draft}
            placeholder={placeholder}
            aria-label={label}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            onChange={(value) => {
              setDraft(value);
              setValidationError(null);
            }}
            onKeyDown={handleFieldKeyDown}
            onBlur={handleBlur}
          />
        </span>
      ) : (
        <button
          ref={displayRef}
          type="button"
          className={part('display').className}
          style={part('display').style}
          disabled={disabled}
          // The visible value comes first, so voice control can use what is on screen (WCAG 2.5.3).
          aria-label={[displayText, textOf('edit').replace('{label}', label)].filter(Boolean).join(', ')}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={shownError ? errorId : undefined}
          onClick={startEditing}
          onKeyDown={handleDisplayKeyDown}
        >
          <span
            className={part('value').className}
            style={part('value').style}
            data-fkc-empty={empty ? '' : undefined}
          >
            {displayText}
          </span>
        </button>
      )}
      {shownError ? (
        <span
          className={part('error').className}
          style={part('error').style}
          id={errorId}
          role="alert"
        >
          {shownError}
        </span>
      ) : null}
      <span
        className={part('status', { className: 'fkc-visually-hidden' }).className}
        style={part('status').style}
        role="status"
        aria-live="polite"
      >
        {status}
      </span>
    </div>
  );
});

InplaceEdit.displayName = 'InplaceEdit';
