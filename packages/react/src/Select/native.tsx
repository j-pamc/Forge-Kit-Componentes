'use client';

import { forwardRef, useId, useState, type SelectHTMLAttributes } from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from '../context';
import { Icon } from '../Icon';
import type { SelectBaseProps } from './types';

type NativeSelectProps = SelectBaseProps & {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string | undefined) => void;
};

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('select');

/**
 * The native `<select>` path of Select (spec rule 12), in its own module so editors
 * that only need the platform control do not pull in the combobox, its portal and
 * the option listbox. The DOM and behaviour match `<Select native />`.
 */
export const NativeSelect = forwardRef<HTMLDivElement, NativeSelectProps>(function NativeSelect(
  {
    options,
    value,
    defaultValue,
    onChange,
    clearable = false,
    loading: _loading,
    emptyText: _emptyText,
    groupBy: _groupBy,
    renderOption: _renderOption,
    renderValue: _renderValue,
    searchable: _searchable,
    editable: _editable,
    creatable: _creatable,
    onCreate: _onCreate,
    closeOnSelect: _closeOnSelect,
    onSearch: _onSearch,
    minChars: _minChars,
    debounce: _debounce,
    highlightMatch: _highlightMatch,
    onSelect: _onSelect,
    emptyMessage: _emptyMessage,
    virtual: _virtual,
    native: _native,
    open: _open,
    defaultOpen: _defaultOpen,
    onOpenChange: _onOpenChange,
    searchValue: _searchValue,
    defaultSearchValue: _defaultSearchValue,
    onSearchValueChange: _onSearchValueChange,
    maxSelections: _maxSelections,
    max: _max,
    selectAll: _selectAll,
    maxVisibleChips: _maxVisibleChips,
    controlRef: _controlRef,
    label,
    hint,
    error,
    errorMessage,
    size = 'md',
    disabled,
    readOnly = false,
    name: _name,
    required,
    texts,
    className,
    style,
    fullWidth = false,
    ...rest
  },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId();
  const labelId = `${reactId}-label`;
  const triggerId = `${reactId}-trigger`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const r = rest as Record<string, unknown>;
  const controlId = (r.id as string | undefined) ?? triggerId;

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`select.${key}`] ?? DEFAULT_TEXTS[key];

  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = useState(defaultValue);
  const selected = isControlled ? value : innerValue;
  const selectedOption = options.find((option) => option.value === selected);

  const selectValue = (next: string | undefined) => {
    if (next === selected) return;
    if (!isControlled) setInnerValue(next);
    onChange?.(next);
  };

  const errorText = typeof error === 'string' && error.length > 0 ? error : undefined;
  const message =
    typeof errorMessage === 'string' && errorMessage.length > 0 ? errorMessage : errorText;
  const invalid = error === true || Boolean(errorText) || Boolean(message);

  const describedBy =
    [hint ? hintId : null, message ? errorId : null, r['aria-describedby'] as string | undefined]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div
      ref={ref}
      className={['fkc-select', className].filter(Boolean).join(' ')}
      style={style}
      data-fkc-size={size}
      data-fkc-full={fullWidth ? '' : undefined}
      data-fkc-invalid={invalid ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      data-fkc-readonly={readOnly ? '' : undefined}
    >
      {label ? (
        <label className="fkc-select__label" id={labelId} htmlFor={controlId}>
          {label}
        </label>
      ) : null}
      <span className="fkc-select__wrap">
        <select
          {...(rest as SelectHTMLAttributes<HTMLSelectElement>)}
          id={controlId}
          className="fkc-select__trigger"
          value={selected ?? ''}
          disabled={disabled}
          required={required}
          aria-readonly={readOnly ? true : undefined}
          aria-invalid={invalid ? true : (r['aria-invalid'] as boolean | undefined)}
          aria-describedby={describedBy}
          onChange={(event) => {
            if (readOnly) {
              event.currentTarget.value = selected ?? '';
              return;
            }
            selectValue(event.target.value || undefined);
          }}
        >
          {selectedOption ? null : (
            <option value="" hidden>
              {textOf('placeholder')}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="fkc-select__caret" aria-hidden="true" />
        {clearable && selected !== undefined && !readOnly ? (
          <button
            type="button"
            className="fkc-select__clear"
            aria-label={textOf('clear')}
            disabled={disabled}
            onClick={() => selectValue(undefined)}
          >
            <span aria-hidden="true">
              <Icon name="x" size="sm" />
            </span>
          </button>
        ) : null}
      </span>
      {hint ? (
        <span className="fkc-select__hint" id={hintId}>
          {hint}
        </span>
      ) : null}
      {message ? (
        <span className="fkc-select__error" id={errorId}>
          {message}
        </span>
      ) : null}
    </div>
  );
});

NativeSelect.displayName = 'NativeSelect';
