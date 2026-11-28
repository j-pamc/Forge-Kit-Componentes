'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { Select } from './Select';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import type { SelectOption } from './Select/types';
import { colorStyle } from './color-props';

export interface MultiSelectOption {
  /** Stable value submitted with the form. */
  value: string;
  /** Visible option text. */
  label: string;
  /** Disables this option only. */
  disabled?: boolean;
}

export type MultiSelectPart =
  | 'root'
  | 'label'
  | 'wrap'
  | 'field'
  | 'list'
  | 'option'
  | 'selectall'
  | 'empty'
  | 'hint'
  | 'error'
  | 'live';
type MultiSelectPartsProps = PartsProps<MultiSelectPart>;

/** @deprecated Use `Select` with `multiple`; MultiSelect now renders Select with mapped props. */
export interface MultiSelectProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    MultiSelectPartsProps {
  /** Options offered by the list. */
  options: MultiSelectOption[];
  /** Controlled selected values. */
  value?: string[];
  /** Initial selected values when the field is uncontrolled. */
  defaultValue?: string[];
  /** Receives the next selected values, not the event. */
  onChange?: (value: string[]) => void;
  /** Visible field label. */
  label?: string;
  /** Help text shown below the control. */
  hint?: string;
  /** Placeholder for the text input. */
  placeholder?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the `error` string. */
  errorMessage?: string;
  /** Disables the input, the chips and the option list. */
  disabled?: boolean;
  /** Fills the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** The selected values can be read, focused and copied but not changed. */
  readOnly?: boolean;
  /** Marks the field as required for assistive technology. */
  required?: boolean;
  /** Form field name; one hidden input is rendered per selected value. */
  name?: string;
  /** Maximum number of selected values; further options become disabled. */
  maxSelections?: number;
  /** Adds a first row that selects or clears every enabled option (default false). */
  selectAll?: boolean;
  /** Control height token. */
  size?: 'sm' | 'md' | 'lg';
  /** Controls whether the list is open, or only its first state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Full control over an option row; the row keeps its role, state and click handling. */
  renderOption?: (
    option: SelectOption,
    state: { selected: boolean; active: boolean; disabled: boolean; query?: string }
  ) => ReactNode;
  /** Full control over each chip content; receives the selected option. */
  renderValue?: (option: SelectOption | undefined) => ReactNode;
  /** Overrides for the visible and announced texts. */
  texts?: {
    /** Accessible name prefix of each chip remove button. */
    remove?: string;
    /** Message shown when no option matches the query. */
    empty?: string;
    /** Label of the select-all row. */
    selectAll?: string;
    /** Announcement when one option is selected; `{label}` is replaced. */
    selected?: string;
    /** Announcement when one option is removed; `{label}` is replaced. */
    removed?: string;
    /** Announcement after select all; `{count}` is replaced. */
    selectedCount?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/**
 * @deprecated Use `Select` from `@forgekc/react` with `multiple`. This wrapper forwards every
 * prop to Select and keeps the legacy `fkc-multi-select*` classes as aliases for one major
 * version.
 */
export const MultiSelect = forwardRef<HTMLInputElement, MultiSelectProps>(function MultiSelect(
  inputProps,
  ref
) {
  const props = useDefaults('MultiSelect', inputProps);
  const part = useParts<MultiSelectPart>('multi-select', props);
  const {
    options,
    value,
    defaultValue,
    onChange,
    label,
    hint,
    placeholder,
    error,
    errorMessage,
    disabled,
    fullWidth,
    readOnly,
    required,
    name,
    maxSelections,
    selectAll,
    size,
    open,
    defaultOpen,
    onOpenChange,
    renderOption,
    renderValue,
    texts,
    onSelect: _onSelect,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  // Legacy aliases stay as modifiers. `part()` supplies the fkc-multi-select__* base plus the
  // consumer's classNames.<part>, and drops fkc-* classes (including these aliases) when unstyled.
  const alias = (name: MultiSelectPart, legacy: string) =>
    [unstyled ? undefined : legacy, part(name).className].filter(Boolean).join(' ');
  const selectClassNames = {
    label: alias('label', 'fkc-multi-select__label'),
    wrap: alias('wrap', 'fkc-multi-select__wrap'),
    field: alias('field', 'fkc-multi-select__field'),
    list: alias('list', 'fkc-multi-select__list'),
    option: alias('option', 'fkc-multi-select__option'),
    selectall: alias('selectall', 'fkc-multi-select__selectall'),
    empty: alias('empty', 'fkc-multi-select__empty'),
    'no-results': alias('empty', 'fkc-multi-select__empty'),
    hint: alias('hint', 'fkc-multi-select__hint'),
    error: alias('error', 'fkc-multi-select__error'),
    live: alias('live', 'fkc-multi-select__live')
  };
  const selectStyles = {
    label: part('label').style,
    wrap: part('wrap').style,
    field: part('field').style,
    list: part('list').style,
    option: part('option').style,
    selectall: part('selectall').style,
    empty: part('empty').style,
    hint: part('hint').style,
    error: part('error').style,
    live: part('live').style
  };
  return (
    <Select
      {...rest}
      controlRef={ref}
      multiple
      options={options}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      label={label}
      hint={hint}
      placeholder={placeholder}
      error={error}
      errorMessage={errorMessage}
      disabled={disabled}
      fullWidth={fullWidth}
      readOnly={readOnly}
      required={required}
      name={name}
      maxSelections={maxSelections}
      selectAll={selectAll}
      size={size}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      renderOption={renderOption}
      renderValue={renderValue}
      className={part('root').className}
      style={part('root', { style: colorStyle('multi-select', props.color, props.background) }).style}
      classNames={selectClassNames}
      styles={selectStyles}
      unstyled={unstyled}
      tooltip={tooltip}
      texts={{
        remove: texts?.remove,
        selectAll: texts?.selectAll,
        selected: texts?.selected,
        removed: texts?.removed,
        selectedCount: texts?.selectedCount,
        noOptions: texts?.empty,
        noResults: texts?.empty
      }}
    />
  );
});

MultiSelect.displayName = 'MultiSelect';
