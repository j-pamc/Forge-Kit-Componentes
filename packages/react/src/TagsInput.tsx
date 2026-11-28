'use client';

import {
  forwardRef,
  useId,
  useMemo,
  useRef,
  useEffect,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { useImeGuard } from './ime';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { messagesFor } from '@forgekc/core';

export type TagsInputSize = 'sm' | 'md' | 'lg';
export type TagsInputPart =
  | 'label'
  | 'control'
  | 'list'
  | 'chip'
  | 'remove'
  | 'input'
  | 'suggestions'
  | 'option'
  | 'hint'
  | 'error';
type TagsInputPartsProps = PartsProps<TagsInputPart>;

export interface TagsInputTexts {
  /** Accessible name prefix of each chip remove button. */
  remove?: string;
  /** Announcement when a tag is added; `{tag}` is replaced. */
  added?: string;
  /** Announcement when a tag is removed; `{tag}` is replaced. */
  removed?: string;
  /** Message shown when a duplicate tag is rejected. */
  duplicate?: string;
  /** Message shown when the tag limit is reached. */
  limit?: string;
  /** Message shown when `validate` rejects a tag with `false`. */
  invalid?: string;
}

/**
 * Use TagsInput for free text: anything the user types can become a tag (emails, keywords, labels).
 * Suggestions are optional. For a known list of values use Select with `multiple`.
 *
 * A tag field in a root `<div>`. `className`, `style` and every other DOM prop land on the root;
 * `id`, `name`, `autoComplete`, `inputMode` and the `aria-*` attributes passed by FormField keep
 * their current target (`id`/ARIA on the root, `name` on the hidden input).
 */
export interface TagsInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    TagsInputPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled list of tags. */
  value?: string[];
  /** Initial tags when the component is uncontrolled. */
  defaultValue?: string[];
  /** Receives the next tag list, not the event. */
  onChange?: (value: string[]) => void;
  /** Visible field label. */
  label?: string;
  /** Placeholder for the text input. */
  placeholder?: string;
  /** Help text shown below the control. */
  hint?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Disables the input and the chip remove buttons. */
  disabled?: boolean;
  /** Marks the field as required (`aria-required`) and shows the shared required marker. */
  required?: boolean;
  /** Fills the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** The tags can be read, focused and copied but not changed. */
  readOnly?: boolean;
  /** Form field name for the hidden value input. */
  name?: string;
  /** Characters or keys that confirm the typed text (default `[',', 'Enter']`). */
  separators?: string[];
  /** Allows the same tag more than once (default false). */
  allowDuplicates?: boolean;
  /** Upper bound of tags; further additions are rejected. */
  maxTags?: number;
  /** Returns false or a reason string to reject a tag. */
  validate?: (tag: string) => boolean | string;
  /** Local suggestion list shown while typing; no network requests. */
  suggestions?: string[];
  /** Control height token. */
  size?: TagsInputSize;
  /** Overrides for the visible and announced texts. */
  texts?: TagsInputTexts;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('tagsInput');

const RE_SPECIAL = /[.*+?^${}()|[\]\\]/g;

const escapeRe = (value: string) => value.replace(RE_SPECIAL, '\\$&');

export const TagsInput = forwardRef<HTMLInputElement, TagsInputProps>(function TagsInput(
  inputProps,
  ref
) {
  const props = useDefaults('TagsInput', inputProps);
  const part = useParts<TagsInputPart>('tags-input', props);
  const {
    value,
    defaultValue,
    onChange,
    label,
    placeholder,
    hint,
    error,
    errorMessage,
    disabled = false,
    required = false,
    fullWidth = false,
    readOnly = false,
    name,
    separators = [',', 'Enter'],
    allowDuplicates = false,
    maxTags,
    validate,
    suggestions,
    size = 'md',
    texts,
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
  const ime = useImeGuard();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useContrastWarning('TagsInput', rootRef, color, background);
  const reactId = useId();
  const fieldId = `${reactId}-field`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const listId = `${reactId}-suggestions`;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isControlled = value !== undefined;
  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const tags = isControlled ? value : inner;
  const [text, setText] = useState('');
  const [validationError, setValidationError] = useState<string | undefined>(undefined);
  const [announcement, setAnnouncement] = useState('');
  const [open, setOpen] = useState(false);
  // A field that stops accepting input closes its suggestions; re-enabling must not reopen them.
  useEffect(() => {
    if (disabled || readOnly) setOpen(false);
  }, [disabled, readOnly]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const textOf = (key: keyof typeof DEFAULT_TEXTS): string =>
    texts?.[key as keyof TagsInputTexts] ?? ctxTexts?.[`tagsInput.${key}`] ?? DEFAULT_TEXTS[key];

  const messageText = errorMessage || (typeof error === 'string' ? error : undefined);
  // An external `error` marks the field invalid without hiding a local rejection reason.
  const shownError = messageText ?? validationError;
  const invalid = error === true || Boolean(shownError);

  const hasSuggestions = Boolean(suggestions && suggestions.length > 0);
  const query = text.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!suggestions || suggestions.length === 0) return [];
    const chosen = new Set(tags);
    return suggestions.filter(
      (option) =>
        (!query || option.toLowerCase().includes(query)) &&
        (allowDuplicates || !chosen.has(option))
    );
  }, [suggestions, tags, query, allowDuplicates]);

  const listVisible = open && filtered.length > 0 && !disabled && !readOnly;

  const commit = (next: string[]) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const announce = (key: 'added' | 'removed', tag: string) =>
    setAnnouncement(textOf(key).replace('{tag}', tag));

  const addTags = (raws: string[]) => {
    let next = [...tags];
    const added: string[] = [];
    let rejection: string | undefined;

    for (const raw of raws) {
      const tag = raw.trim();
      if (!tag) continue;
      if (!allowDuplicates && next.includes(tag)) {
        rejection = textOf('duplicate');
        continue;
      }
      if (maxTags != null && next.length >= maxTags) {
        rejection = textOf('limit');
        continue;
      }
      const verdict = validate?.(tag);
      if (verdict === false) {
        rejection = textOf('invalid');
        continue;
      }
      if (typeof verdict === 'string') {
        rejection = verdict;
        continue;
      }
      next = [...next, tag];
      added.push(tag);
    }

    if (added.length > 0) {
      commit(next);
      setValidationError(undefined);
      announce('added', added[added.length - 1] ?? '');
    } else if (rejection) {
      setValidationError(rejection);
    }

    return { added, rejected: rejection !== undefined };
  };

  const removeTag = (index: number) => {
    if (disabled || readOnly) return;
    const tag = tags[index];
    if (tag === undefined) return;
    commit(tags.filter((_, i) => i !== index));
    setValidationError(undefined);
    announce('removed', tag);
    inputRef.current?.focus();
  };

  const pickSuggestion = (tag: string) => {
    if (disabled || readOnly) return;
    const result = addTags([tag]);
    if (result.added.length > 0) setText('');
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const next = event.target.value;
    setValidationError(undefined);

    const chars = separators.filter((separator) => separator.length === 1);
    const pattern = chars.length > 0 ? new RegExp(`[${chars.map(escapeRe).join('')}]`) : null;

    // While an IME is composing, a separator belongs to the candidate text, not to the tag list.
    if (ime.composing(event) || !pattern || !pattern.test(next)) {
      setText(next);
      setActiveIndex(-1);
      setOpen(hasSuggestions && next.trim().length > 0);
      return;
    }

    const parts = next.split(pattern);
    const trailing = parts.pop() ?? '';
    const result = addTags(parts);
    setText(result.added.length > 0 ? trailing : parts[parts.length - 1] ?? '');
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    if (ime.composing(event)) return; // Enter and separators confirm the IME, not a tag

    if (listVisible && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      setActiveIndex((current) => {
        if (filtered.length === 0) return -1;
        if (current < 0) return event.key === 'ArrowDown' ? 0 : filtered.length - 1;
        return event.key === 'ArrowDown'
          ? (current + 1) % filtered.length
          : (current - 1 + filtered.length) % filtered.length;
      });
      return;
    }

    if (listVisible && event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (event.key === 'Enter') {
      const picked = listVisible && activeIndex >= 0 ? filtered[activeIndex] : undefined;
      if (picked !== undefined) {
        event.preventDefault();
        const result = addTags([picked]);
        if (result.added.length > 0) {
          setText('');
          setOpen(false);
          setActiveIndex(-1);
        }
        return;
      }
      if (separators.includes('Enter')) {
        event.preventDefault();
        const result = addTags([text]);
        if (result.added.length > 0 || text.trim() === '') setText('');
        return;
      }
    }

    if (event.key === 'Backspace' && text === '' && tags.length > 0) {
      event.preventDefault();
      removeTag(tags.length - 1);
      return;
    }

    if (event.key.length === 1 && separators.includes(event.key)) {
      event.preventDefault();
      const result = addTags([text]);
      if (result.added.length > 0 || text.trim() === '') setText('');
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const pasted = event.clipboardData.getData('text');
    if (!pasted) return;

    const chars = separators.filter((separator) => separator.length === 1);
    const hasLineBreak = separators.includes('Enter') && /[\r\n]/.test(pasted);
    if (chars.length === 0 && !hasLineBreak) return;

    const body = `${chars.map(escapeRe).join('')}${hasLineBreak ? '\\r\\n' : ''}`;
    const pattern = new RegExp(`[${body}]`);
    if (!pattern.test(pasted)) return;

    event.preventDefault();
    addTags(pasted.split(pattern));
  };

  const setInputRef = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const describedBy =
    [hint ? hintId : null, shownError ? errorId : null].filter(Boolean).join(' ') || undefined;
  const root = part('root', { style: colorStyle('tags-input', color, background) });

  return withTooltip(
    <div
      {...rest}
      {...root}
      ref={rootRef}
      data-fkc-size={size}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
    >
      {label ? (
        <label {...part('label')} htmlFor={fieldId}>
          {label}
          {required ? (
            <span className="fkc-form-field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div {...part('control')}>
        <ul {...part('list')}>
          {tags.map((tag, index) => (
            <li key={`${tag}-${index}`} {...part('chip')}>
              <span>{tag}</span>
              <button
                type="button"
                {...part('remove')}
                aria-label={`${textOf('remove')} ${tag}`}
                disabled={disabled || readOnly}
                onClick={() => removeTag(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
                    event.preventDefault();
                    event.stopPropagation();
                    removeTag(index);
                  }
                }}
              >
                <span aria-hidden="true">
                  <Icon name="x" size="sm" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <input
          ref={setInputRef}
          id={fieldId}
          {...part('input')}
          type="text"
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          aria-required={required ? true : undefined}
          autoComplete="off"
          role={hasSuggestions ? 'combobox' : undefined}
          aria-expanded={hasSuggestions ? listVisible : undefined}
          aria-controls={listVisible ? listId : undefined}
          aria-autocomplete={hasSuggestions ? 'list' : undefined}
          aria-activedescendant={
            listVisible && activeIndex >= 0 ? `${reactId}-option-${activeIndex}` : undefined
          }
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onCompositionStart={ime.onCompositionStart}
          onCompositionEnd={ime.onCompositionEnd}
          onPaste={handlePaste}
          onFocus={() => {
            if (hasSuggestions && !readOnly) setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
            setActiveIndex(-1);
          }}
        />
        {name ? <input type="hidden" name={name} value={tags.join(',')} /> : null}
      </div>
      {listVisible ? (
        <div
          {...part('suggestions')}
          role="listbox"
          id={listId}
          aria-label={label}
        >
          {filtered.map((option, index) => (
            <div
              key={option}
              id={`${reactId}-option-${index}`}
              {...part('option')}
              role="option"
              aria-selected={index === activeIndex}
              data-fkc-active={index === activeIndex ? '' : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pickSuggestion(option)}
            >
              {option}
            </div>
          ))}
        </div>
      ) : null}
      {hint ? (
        <span {...part('hint')} id={hintId}>
          {hint}
        </span>
      ) : null}
      {shownError ? (
        <span {...part('error')} id={errorId}>
          {shownError}
        </span>
      ) : null}
      <span
        className="fkc-tags-input__live fkc-visually-hidden"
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

TagsInput.displayName = 'TagsInput';
