'use client';

import type { CSSProperties, ChangeEvent, FocusEvent, KeyboardEvent, Ref } from 'react';

export interface SelectSearchProps {
  value: string;
  label: string;
  placeholder: string;
  disabled?: boolean;
  /** Focused as soon as the popup opens, so typing filters immediately. */
  inputRef?: Ref<HTMLInputElement>;
  /** The listbox owned by the search field while it has the caret. */
  listId?: string;
  /** The active option, announced while focus is in the search field. */
  activeDescendant?: string;
  wrapClassName?: string;
  wrapStyle?: CSSProperties;
  inputClassName?: string;
  inputStyle?: CSSProperties;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
}

/**
 * The search field shown above the options (single, non-editable mode). Kept in its own module
 * so the chip and editable paths do not own the header input.
 */
export function SelectSearch({
  value,
  label,
  placeholder,
  disabled,
  inputRef,
  listId,
  activeDescendant,
  wrapClassName,
  wrapStyle,
  inputClassName,
  inputStyle,
  onChange,
  onKeyDown,
  onBlur
}: SelectSearchProps) {
  return (
    <div className={wrapClassName} style={wrapStyle} role="presentation">
      <input
        ref={inputRef}
        type="search"
        className={inputClassName}
        style={inputStyle}
        aria-label={label}
        aria-controls={listId}
        aria-activedescendant={activeDescendant}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        value={value}
        disabled={disabled}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onMouseDown={(event) => event.stopPropagation()}
      />
    </div>
  );
}
