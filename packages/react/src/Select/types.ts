import type { CSSProperties, ReactNode, Ref } from 'react';
import type { ListOption } from '../OptionListbox';

/** Select keeps the shared option model; values stay strings in this task. */
export type SelectOption = ListOption<string>;

/** Texts shared by every Select mode (single, multiple and editable). */
export interface SelectTexts {
  placeholder?: string;
  clear?: string;
  /** Accessible name of the multiple-mode "clear all" control. */
  clearAll?: string;
  noOptions?: string;
  noResults?: string;
  search?: string;
  /** Accessible name prefix of each chip remove control. */
  remove?: string;
  /** Label of the select-all row. */
  selectAll?: string;
  /** Announcement when one option is selected; `{label}` is replaced. */
  selected?: string;
  /** Announcement when one option is removed; `{label}` is replaced. */
  removed?: string;
  /** Announcement after select all; `{count}` is replaced. */
  selectedCount?: string;
  /** Label of the overflow chip; `{count}` is replaced. */
  more?: string;
  loading?: string;
  searchError?: string;
  /** Empty text of the editable (free-text) mode. */
  noMatches?: string;
}

/** Props common to both value shapes. */
export interface SelectBaseProps {
  /** Fill the container instead of the intrinsic width (default false). */
  fullWidth?: boolean;
  options: SelectOption[];
  /**
   * The search text of `editable` + `multiple` (where `value` holds the selected values).
   * Controlled equivalent of the text the user types in the trigger.
   */
  searchValue?: string;
  /** Initial search text of `editable` + `multiple` when it is uncontrolled. */
  defaultSearchValue?: string;
  /** Receives the next search text of `editable` + `multiple`. */
  onSearchValueChange?: (text: string) => void;
  placeholder?: string;
  clearable?: boolean;
  loading?: boolean;
  /** Overrides the empty and no-results text in every mode (`emptyMessage` remains the editable alias). */
  emptyText?: string;
  /** Groups in first-appearance order; undefined → ungrouped tail. `option.group` is the fallback. */
  groupBy?: (option: SelectOption) => string | undefined;
  /** Full control over the option row content. The row keeps its role, state and click handling. */
  renderOption?: (
    option: SelectOption,
    state: { selected: boolean; active: boolean; disabled: boolean; query?: string }
  ) => ReactNode;
  /** Full control over the trigger value; in multiple mode it renders each chip's content. */
  renderValue?: (option: SelectOption | undefined) => ReactNode;
  /**
   * Shows a search field above the options. Defaults to true when there are more than 10 options.
   * Filtering is accent-insensitive over label, description and keywords.
   */
  searchable?: boolean;
  /**
   * Turns the trigger into a text input (Combobox mode): local filtering, or a remote source
   * through `onSearch`. With `multiple`, the input doubles as the chip entry field.
   */
  editable?: boolean;
  /** Free text is kept on Enter when no option matches (Combobox `allowCustomValue`). */
  creatable?: boolean;
  /** Receives a free value accepted by Enter when `creatable` is on. */
  onCreate?: (value: string) => void;
  /**
   * Closes the popup after a selection. Defaults to true in single mode and false in
   * multiple mode, where toggling rows keeps the list open.
   */
  closeOnSelect?: boolean;
  /** Remote source for `editable`; debounced and stale-cancelled. Local `options` are ignored. */
  onSearch?: (query: string) => SelectOption[] | Promise<SelectOption[]>;
  /** Minimum text length before the editable list opens or the remote search runs. */
  minChars?: number;
  /** Debounce of the remote search, in milliseconds (default 300). */
  debounce?: number;
  /** Wrap the first match in the option label (editable, default true). */
  highlightMatch?: boolean;
  /** Fires when an option is picked (editable and multiple modes). */
  onSelect?: (option: SelectOption) => void;
  /** Overrides the editable no-matches text. */
  emptyMessage?: string;
  /** Native <select> path (mobile-friendly), no popup. Single mode only. */
  native?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: string;
  hint?: string;
  /** Marks the field invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message (overrides a string `error`). */
  errorMessage?: string;
  /** Control height token. */
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  /** The value can be read, focused and copied but not changed: the list never opens and `onChange` never fires. */
  readOnly?: boolean;
  /** Form field name. Multiple form values render one hidden input per selected value. */
  name?: string;
  /** Marks the field as required. */
  required?: boolean;
  texts?: SelectTexts;
  /** Window the options (only visible rows in the DOM). `true` or a number = minimum option count; default 100; `false` disables. Ignored with groups. */
  virtual?: boolean | number;
  /** Applied to the root; `data-*`, `id` and other attributes also land on the root. */
  className?: string;
  style?: CSSProperties;
  /** Id of the root element (the trigger keeps its generated id and ARIA wiring). */
  id?: string;
  /** Ref to the interactive control (the button, or the input in editable/multiple modes). */
  controlRef?: Ref<HTMLButtonElement | HTMLInputElement>;
  /** Maximum number of selected values in multiple mode; further options become disabled. */
  maxSelections?: number;
  /** Alias of `maxSelections`, for a compact multiple Select (`max={3}`). */
  max?: number;
  /** Adds a first row that selects or clears every enabled option in multiple mode (default false). */
  selectAll?: boolean;
  /** Chips shown before the `+N` overflow chip in multiple mode (default 3). */
  maxVisibleChips?: number;
}

/** Single value (`string`) or the free text of an editable Select. */
export interface SelectSingleProps extends SelectBaseProps {
  multiple?: false;
  value?: string;
  defaultValue?: string;
  /** Receives the value (or the edited text in editable mode), not the event. */
  onChange?: (value: string | undefined) => void;
}

/** Multiple values (`string[]`), rendered as chips. */
export interface SelectMultipleProps extends SelectBaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  /** Receives the next selected values, not the event. */
  onChange?: (value: string[]) => void;
}

/**
 * The single choice-list component: one value, or several with `multiple`; a closed list, or a
 * free-text trigger with `editable` (and `creatable`). The value shape is overloaded so a
 * `multiple` Select is typed as `string[]` and every other mode as `string`.
 */
export type SelectProps = SelectSingleProps | SelectMultipleProps;
