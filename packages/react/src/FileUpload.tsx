'use client';

import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { messagesFor } from '@forgekc/core';

export type FileUploadSize = 'sm' | 'md' | 'lg';
export type FileUploadPart =
  | 'label'
  | 'zone'
  | 'input'
  | 'browse'
  | 'prompt'
  | 'list'
  | 'item'
  | 'name'
  | 'size'
  | 'progress'
  | 'fill'
  | 'remove'
  | 'rejections'
  | 'rejection'
  | 'hint'
  | 'error'
  | 'live';
type FileUploadPartsProps = PartsProps<FileUploadPart>;

type FileUploadRejection = { file: File; reason: 'type' | 'size' | 'count' };

/**
 * A drop zone in a root `<div>`. `className`, `style` and every other DOM prop land on the root;
 * `id`, `autoComplete`, `inputMode` and the `aria-*` attributes passed by FormField keep going to
 * the root as today, while `name` (and the ids generated for the help text) target the native
 * `<input type="file">` and the drop zone.
 */
export interface FileUploadProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    FileUploadPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled list of chosen files. */
  value?: File[];
  /** Initial files when the component is uncontrolled. */
  defaultValue?: File[];
  /** Receives the next file list, not the event. */
  onChange?: (files: File[]) => void;
  /** Comma-separated MIME types or extensions, as in the native input. */
  accept?: string;
  /** Maximum size in bytes for each file. */
  maxSize?: number;
  /** Maximum number of files kept by the component. */
  maxFiles?: number;
  /** Allows more than one file (default false). */
  multiple?: boolean;
  /** Visible label and accessible name of the drop zone. */
  label?: string;
  /** Help text linked to the drop zone and the input. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Disables browsing, dropping and removing files. */
  disabled?: boolean;
  /** Form field name for the file input. */
  name?: string;
  /** Marks the field as required (native `required` on the file input) and shows the shared marker. */
  required?: boolean;
  /** Receives every rejected file with the failed rule. */
  onReject?: (rejections: Array<{ file: File; reason: 'type' | 'size' | 'count' }>) => void;
  /** Upload progress from 0 to 100 keyed by file name, shown per file. */
  progress?: Record<string, number>;
  /** Drop zone, list and text size token. */
  size?: FileUploadSize;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('fileUpload');

const matchesAccept = (file: File, accept: string): boolean => {
  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    if (token.includes('/')) return type === token;
    return name.endsWith(`.${token}`);
  });
};

export const FileUpload = forwardRef<HTMLInputElement, FileUploadProps>(function FileUpload(
  inputProps,
  ref
) {
  const props = useDefaults('FileUpload', inputProps);
  const part = useParts<FileUploadPart>('file-upload', props);
  const {
    value,
    defaultValue,
    onChange,
    accept,
    maxSize,
    maxFiles,
    multiple = false,
    label,
    hint,
    error,
    errorMessage,
    disabled = false,
    name,
    required = false,
    onReject,
    progress,
    size = 'md',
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
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('FileUpload', rootRef, color, background);
  const reactId = useId();
  const inputId = `${reactId}-input`;
  const labelId = `${reactId}-label`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<File[]>(defaultValue ?? []);
  const files = isControlled ? value : inner;
  const [rejections, setRejections] = useState<FileUploadRejection[]>([]);
  // In single-file mode the extra files of a drop are one notice, not one 'count' rejection each.
  const [ignoredCount, setIgnoredCount] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const textOf = (key: keyof typeof DEFAULT_TEXTS): string =>
    ctxTexts?.[`fileUpload.${key}`] ?? DEFAULT_TEXTS[key];

  const messageText = errorMessage || (typeof error === 'string' ? error : undefined);
  const invalid = error === true || Boolean(messageText);
  const describedBy =
    [hint ? hintId : null, messageText ? errorId : null].filter(Boolean).join(' ') || undefined;

  const reasonText = (reason: FileUploadRejection['reason']) =>
    reason === 'type'
      ? textOf('reasonType')
      : reason === 'size'
        ? textOf('reasonSize')
        : textOf('reasonCount');

  const rejectionText = (rejection: FileUploadRejection) =>
    textOf('rejected')
      .replace('{name}', rejection.file.name)
      .replace('{reason}', reasonText(rejection.reason));

  const ignoredText = (count: number) =>
    textOf('onlyOne').replace('{ignored}', String(count));

  const formatSize = (bytes: number) => {
    let value = bytes;
    let unit: keyof typeof DEFAULT_TEXTS = 'unitB';

    if (bytes >= 1024 ** 3) {
      value = bytes / 1024 ** 3;
      unit = 'unitGB';
    } else if (bytes >= 1024 ** 2) {
      value = bytes / 1024 ** 2;
      unit = 'unitMB';
    } else if (bytes >= 1024) {
      value = bytes / 1024;
      unit = 'unitKB';
    }

    const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
    return textOf('size').replace('{size}', String(rounded)).replace('{unit}', textOf(unit));
  };

  const commit = (next: File[]) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const processFiles = (incoming: File[]) => {
    if (disabled) return;

    const accepted: File[] = [];
    const rejected: FileUploadRejection[] = [];
    const ignored = !multiple ? Math.max(0, incoming.length - 1) : 0;
    const candidates = !multiple ? incoming.slice(0, 1) : incoming;
    const capacity = maxFiles ?? Number.POSITIVE_INFINITY;
    const kept = multiple ? files.length : 0;

    for (const file of candidates) {
      if (accept && !matchesAccept(file, accept)) {
        rejected.push({ file, reason: 'type' });
        continue;
      }
      if (maxSize != null && file.size > maxSize) {
        rejected.push({ file, reason: 'size' });
        continue;
      }
      if (kept + accepted.length >= capacity) {
        rejected.push({ file, reason: 'count' });
        continue;
      }
      accepted.push(file);
    }

    if (accepted.length > 0) {
      commit(multiple ? [...files, ...accepted] : accepted);
    }

    setRejections(rejected);
    setIgnoredCount(ignored);
    if (rejected.length > 0) onReject?.(rejected);

    const messages = [
      ...accepted.map((file) => textOf('added').replace('{name}', file.name)),
      ...rejected.map(rejectionText),
      ...(ignored > 0 ? [ignoredText(ignored)] : [])
    ];
    if (messages.length > 0) setAnnouncement(messages.join(' '));
  };

  const removeFile = (index: number) => {
    const file = files[index];
    if (!file || disabled) return;
    const remaining = files.filter((_entry, position) => position !== index);
    commit(remaining);
    if (remaining.length === 0) {
      // the notices belonged to the batch that is now gone
      setRejections([]);
      setIgnoredCount(0);
    }
    setAnnouncement(textOf('removed').replace('{name}', file.name));
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    // Crossing from the zone onto its own prompt or button is not leaving the zone.
    const next = event.relatedTarget as Node | null;
    if (next && event.currentTarget.contains(next)) return;
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer?.files;
    if (dropped && dropped.length > 0) processFiles(Array.from(dropped));
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.currentTarget.files;
    if (chosen && chosen.length > 0) processFiles(Array.from(chosen));
    event.currentTarget.value = '';
  };

  const openPicker = () => inputRef.current?.click();

  const handleBrowseKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      openPicker();
    }
  };

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const root = part('root', { style: colorStyle('file-upload', color, background) });

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={rootRef}
      data-fkc-size={size}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
    >
      {label ? (
        <label {...part('label')} id={labelId} htmlFor={inputId}>
          {label}
          {required ? (
            <span className="fkc-form-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div
        {...part('zone')}
        role="group"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : textOf('label')}
        aria-describedby={describedBy}
        data-fkc-dragging={dragging ? '' : undefined}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <span {...part('prompt')}>{textOf('drop')}</span>
        <button
          type="button"
          {...part('browse')}
          disabled={disabled}
          onClick={openPicker}
          onKeyDown={handleBrowseKeyDown}
        >
          {textOf('browse')}
        </button>
        <input
          ref={setInputRef}
          id={inputId}
          {...part('input', { className: 'fkc-visually-hidden' })}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          required={required}
          disabled={disabled}
          tabIndex={-1}
          aria-describedby={describedBy}
          onChange={handleInputChange}
        />
      </div>
      {files.length > 0 ? (
        <ul {...part('list')}>
          {files.map((file, index) => {
            const value = progress?.[file.name];
            const percent =
              value === undefined ? undefined : Math.min(100, Math.max(0, Math.round(value)));
            return (
              <li key={`${file.name}-${file.lastModified}-${index}`} {...part('item')}>
                <span {...part('name')}>{file.name}</span>
                <span {...part('size')}>{formatSize(file.size)}</span>
                {percent !== undefined ? (
                  <span
                    {...part('progress')}
                    role="progressbar"
                    aria-label={file.name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <span
                      {...part('fill', { style: { inlineSize: `${percent}%` } })}
                    />
                  </span>
                ) : null}
                <button
                  type="button"
                  {...part('remove')}
                  aria-label={textOf('remove').replace('{name}', file.name)}
                  disabled={disabled}
                  onClick={() => removeFile(index)}
                >
                  <span aria-hidden="true">
                    <Icon name="x" size="sm" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {rejections.length > 0 || ignoredCount > 0 ? (
        <ul {...part('rejections')}>
          {rejections.map((rejection, index) => (
            <li key={`${rejection.file.name}-${index}`} {...part('rejection')}>
              {rejectionText(rejection)}
            </li>
          ))}
          {ignoredCount > 0 ? (
            <li {...part('rejection')} data-fkc-reason="ignored">
              {ignoredText(ignoredCount)}
            </li>
          ) : null}
        </ul>
      ) : null}
      {hint ? (
        <span {...part('hint')} id={hintId}>
          {hint}
        </span>
      ) : null}
      {messageText ? (
        <span {...part('error')} id={errorId}>
          {messageText}
        </span>
      ) : null}
      <span
        {...part('live', { className: 'fkc-visually-hidden' })}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </span>
    </div>,
    tooltip
  );
});

FileUpload.displayName = 'FileUpload';
