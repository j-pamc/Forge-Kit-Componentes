'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { Select } from './Select';
import { useForgeKC } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import type { SelectOption } from './Select/types';
import { colorStyle } from './color-props';

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type ComboboxPart =
  | 'root'
  | 'label'
  | 'wrap'
  | 'field'
  | 'clear'
  | 'list'
  | 'option'
  | 'mark'
  | 'loading'
  | 'hint'
  | 'error'
  | 'empty'
  | 'chip'
  | 'chip-label'
  | 'chip-remove';
type ComboboxPartsProps = PartsProps<ComboboxPart>;

/** @deprecated Use `Select` with `editable`; Combobox now renders Select with mapped props. */
export interface ComboboxProps
  extends Omit<
      HTMLAttributes<HTMLDivElement>,
      'onChange' | 'onSelect' | 'value' | 'defaultValue' | 'children'
    >,
    ComboboxPartsProps {
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  /** Local source (ignored when onSearch is given — spec rule 1). */
  options?: ComboboxOption[];
  /** Remote source: debounced and stale-cancelled. */
  onSearch?: (query: string) => ComboboxOption[] | Promise<ComboboxOption[]>;
  value?: string;
  defaultValue?: string;
  /** The input text (file 04 value semantics). */
  onChange?: (text: string) => void;
  /** Enables multi-selection; use values/defaultValues/onValuesChange. */
  multiple?: boolean;
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  /** Fires on a pick; the text becomes option.label (also emitted via onChange). */
  onSelect?: (option: ComboboxOption) => void;
  minChars?: number;
  debounce?: number;
  allowCustomValue?: boolean;
  highlightMatch?: boolean;
  renderOption?: (option: ComboboxOption) => ReactNode;
  loading?: boolean;
  emptyMessage?: string;
  clearable?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: string;
  hint?: string;
  /** Marks the field invalid; a string also supplies the message when errorMessage is absent. */
  error?: boolean | string;
  /** Message shown for the invalid state (overrides a string error). */
  errorMessage?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  /** The value can be read, focused and copied but not changed: the list never opens and no change handler fires (default false). */
  readOnly?: boolean;
  name?: string;
  placeholder?: string;
  required?: boolean;
  texts?: { empty?: string; loading?: string; clear?: string; remove?: string; searchError?: string };
  /** Window the options (only visible rows in the DOM). `true` or a number = minimum option count; default 100; `false` disables. */
  virtual?: boolean | number;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/**
 * @deprecated Use `Select` from `@forgekc/react` with `editable` (and `creatable` for free
 * text). This wrapper forwards every prop to Select and keeps the legacy `fkc-combobox*`
 * classes as aliases for one major version.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  inputProps,
  ref
) {
  const props = useDefaults('Combobox', inputProps);
  const part = useParts<ComboboxPart>('combobox', props);
  const {
    options = [],
    onSearch,
    value,
    defaultValue = '',
    onChange,
    multiple = false,
    values,
    defaultValues = [],
    onValuesChange,
    onSelect,
    minChars = 0,
    debounce = 300,
    allowCustomValue = false,
    highlightMatch = true,
    renderOption,
    loading = false,
    emptyMessage,
    clearable = false,
    open,
    defaultOpen = false,
    onOpenChange,
    label,
    hint,
    error,
    errorMessage,
    size = 'md',
    disabled,
    readOnly = false,
    name,
    placeholder,
    required,
    texts,
    virtual,
    fullWidth = false,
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
  const { texts: ctxTexts } = useForgeKC();
  // Legacy aliases stay as modifiers. `part()` supplies the fkc-combobox__* base plus the
  // consumer's classNames.<part>, and drops fkc-* classes (including these aliases) when unstyled.
  const alias = (name: ComboboxPart, legacy: string) =>
    [unstyled ? undefined : legacy, part(name).className].filter(Boolean).join(' ');
  const selectClassNames = {
    label: alias('label', 'fkc-combobox__label'),
    wrap: alias('wrap', 'fkc-combobox__wrap'),
    field: alias('field', 'fkc-combobox__field'),
    clear: alias('clear', 'fkc-combobox__clear'),
    list: alias('list', 'fkc-combobox__list'),
    option: alias('option', 'fkc-combobox__option'),
    mark: alias('mark', 'fkc-combobox__mark'),
    loading: alias('loading', 'fkc-combobox__loading'),
    empty: alias('empty', 'fkc-combobox__empty'),
    'no-results': alias('empty', 'fkc-combobox__empty'),
    hint: alias('hint', 'fkc-combobox__hint'),
    error: alias('error', 'fkc-combobox__error'),
    chip: alias('chip', 'fkc-combobox__chip'),
    'chip-label': alias('chip-label', 'fkc-combobox__chip-label'),
    'chip-remove': alias('chip-remove', 'fkc-combobox__chip-remove')
  };
  const selectStyles = {
    label: part('label').style,
    wrap: part('wrap').style,
    field: part('field').style,
    clear: part('clear').style,
    list: { ...(colorStyle('combobox', props.color, props.background) ?? {}), ...part('list').style },
    option: part('option').style,
    mark: part('mark').style,
    loading: part('loading').style,
    empty: part('empty').style,
    hint: part('hint').style,
    error: part('error').style,
    chip: part('chip').style,
    'chip-label': part('chip-label').style,
    'chip-remove': part('chip-remove').style
  };
  const mappedTexts = {
    empty: texts?.empty ?? ctxTexts?.['combobox.empty'],
    loading: texts?.loading ?? ctxTexts?.['combobox.loading'],
    clear: texts?.clear ?? ctxTexts?.['combobox.clear'],
    remove: texts?.remove ?? ctxTexts?.['combobox.remove'],
    searchError: texts?.searchError ?? ctxTexts?.['combobox.searchError']
  };
  const mappedRenderOption = renderOption
    ? (option: SelectOption) => renderOption(option)
    : undefined;

  if (multiple) {
    return (
      <Select
        {...rest}
        color={props.color}
        background={props.background}
        multiple
        editable
        controlRef={ref}
        options={options}
        value={values}
        defaultValue={defaultValues}
        onChange={onValuesChange}
        searchValue={value}
        defaultSearchValue={defaultValue}
        onSearchValueChange={onChange}
        onSearch={onSearch}
        onSelect={onSelect}
        creatable={allowCustomValue}
        minChars={minChars}
        debounce={debounce}
        highlightMatch={highlightMatch}
        renderOption={mappedRenderOption}
        loading={loading}
        emptyMessage={emptyMessage}
        clearable={clearable}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        label={label}
        hint={hint}
        error={error}
        errorMessage={errorMessage}
        size={size}
        disabled={disabled}
        readOnly={readOnly}
        name={name}
        placeholder={placeholder}
        required={required}
        virtual={virtual}
        fullWidth={fullWidth}
        className={part('root').className}
        style={part('root', { style: colorStyle('combobox', props.color, props.background) }).style}
        classNames={selectClassNames}
        styles={selectStyles}
        unstyled={unstyled}
        tooltip={tooltip}
        texts={{
          remove: mappedTexts.remove,
          clear: mappedTexts.clear,
          clearAll: mappedTexts.clear,
          loading: mappedTexts.loading,
          searchError: mappedTexts.searchError,
          noMatches: mappedTexts.empty
        }}
      />
    );
  }

  return (
    <Select
      {...rest}
      color={props.color}
      background={props.background}
      editable
      controlRef={ref}
      options={options}
      value={value}
      defaultValue={defaultValue}
      onChange={(next) => onChange?.(next ?? '')}
      onSearch={onSearch}
      onSelect={onSelect}
      creatable={allowCustomValue}
      minChars={minChars}
      debounce={debounce}
      highlightMatch={highlightMatch}
      renderOption={mappedRenderOption}
      loading={loading}
      emptyMessage={emptyMessage}
      clearable={clearable}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      label={label}
      hint={hint}
      error={error}
      errorMessage={errorMessage}
      size={size}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
      placeholder={placeholder}
      required={required}
      virtual={virtual}
      fullWidth={fullWidth}
      className={part('root').className}
      style={part('root', { style: colorStyle('combobox', props.color, props.background) }).style}
      classNames={selectClassNames}
      styles={selectStyles}
      unstyled={unstyled}
      tooltip={tooltip}
      texts={{
        remove: mappedTexts.remove,
        clear: mappedTexts.clear,
        loading: mappedTexts.loading,
        searchError: mappedTexts.searchError,
        noMatches: mappedTexts.empty
      }}
    />
  );
});

Combobox.displayName = 'Combobox';
