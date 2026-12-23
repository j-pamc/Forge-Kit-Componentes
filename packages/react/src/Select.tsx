'use client';

import {
  Fragment,
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent as ReactChangeEvent,
  type FocusEvent as ReactFocusEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode
} from 'react';
import { createTypeahead } from '@forgekc/behaviors';
import { Icon } from './Icon';
import { OptionListbox } from './OptionListbox';
import { Portal } from './Portal';
import { useVirtualWindow } from './useVirtualWindow';
import { useForgeKC } from './context';
import { usePresence } from './shared/presence';
import { messagesFor } from '@forgekc/core';
import { NativeSelect } from './Select/native';
import { SelectChips } from './Select/chips';
import { SelectSearch } from './Select/search';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useOverlay } from './shared/overlay';
import { nextEnabledIndex } from './shared/navigation';
import { isComposing } from './ime';
import type {
  SelectBaseProps,
  SelectOption,
  SelectProps as SelectBasePropsByName,
  SelectTexts
} from './Select/types';

export type { SelectOption } from './Select/types';

export type SelectPart =
  | 'label'
  | 'wrap'
  | 'trigger'
  | 'field'
  | 'value'
  | 'value-icon'
  | 'caret'
  | 'clear'
  | 'list'
  | 'search-wrap'
  | 'search'
  | 'option'
  | 'option-icon'
  | 'option-content'
  | 'option-label'
  | 'option-description'
  | 'option-check'
  | 'group'
  | 'group-label'
  | 'empty'
  | 'no-results'
  | 'loading'
  | 'mark'
  | 'hint'
  | 'error'
  | 'selectall'
  | 'live'
  | 'more'
  | 'chip'
  | 'chip-label'
  | 'chip-remove';

type SelectPartsProps = PartsProps<SelectPart>;

/**
 * A select-only combobox with an optional native path. `className` and `style` apply to the
 * root; `classNames`/`styles` target the label, trigger, option and message parts; `unstyled`
 * drops the `fkc-*` classes. Every other DOM prop lands on the root (including `id` and
 * `data-*`), while the `aria-*` wiring passed by FormField stays on the trigger; `name`
 * becomes the hidden input on the combobox path and the `<select>` on the native path.
 * `onChange` receives the value, not the event.
 *
 * The component also covers the former MultiSelect (`multiple`) and Combobox (`editable`,
 * `onSearch`, `creatable`) modes. `value` is a `string` for a single value and `string[]`
 * for multiple.
 */
export type SelectProps = SelectBasePropsByName &
  Omit<
    HTMLAttributes<HTMLDivElement>,
    | 'onChange'
    | 'onSelect'
    | 'value'
    | 'defaultValue'
    | 'children'
    | 'color'
    | 'className'
    | 'style'
  > &
  SelectPartsProps & {
    /** Text color for the trigger value: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
    color?: string;
    /** Surface color for the trigger: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
    background?: string;
  };

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('select');
const NO_VALUES: string[] = [];

interface FlatItem {
  option: SelectOption;
  index: number; // index in the visible options — stable identity for the active row
}

/** Groups in first-appearance order (spec rule 9); `option.group` is the fallback. */
function buildGroups(
  options: SelectOption[],
  groupBy?: (o: SelectOption) => string | undefined
): Array<{ label?: string; items: FlatItem[] }> {
  const labelOf = (option: SelectOption) => groupBy?.(option) ?? option.group;
  const hasGroups = groupBy !== undefined || options.some((option) => option.group !== undefined);
  if (!hasGroups) return [{ items: options.map((option, index) => ({ option, index })) }];
  const order: Array<{ label?: string; items: FlatItem[] }> = [];
  const byLabel = new Map<string | undefined, { label?: string; items: FlatItem[] }>();
  options.forEach((option, index) => {
    const label = labelOf(option);
    let group = byLabel.get(label);
    if (!group) {
      group = { label, items: [] };
      byLabel.set(label, group);
      order.push(group);
    }
    group.items.push({ option, index });
  });
  return order;
}

/** Text content of a ReactNode — used to search descriptions without HTML. */
function nodeText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join(' ');
  if (isValidElement(node)) {
    return nodeText((node.props as { children?: ReactNode }).children);
  }
  return '';
}

/** Accent-insensitive, case-insensitive comparison for search and typeahead. */
const normalizeText = (value: string): string =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const matchesQuery = (option: SelectOption, needle: string): boolean => {
  const haystack = [option.label, nodeText(option.description), ...(option.keywords ?? [])]
    .map(normalizeText)
    .join(' ');
  return haystack.includes(needle);
};

/** Consumer handlers on the root would otherwise fire twice when the field bubbles up. */
function withoutKeyHandlers(value: Record<string, unknown>): Record<string, unknown> {
  const { onKeyDown: _onKeyDown, onBlur: _onBlur, ...rest } = value;
  return rest;
}

type AnySelectProps = SelectBaseProps &
  PartsProps<SelectPart> & {
    value?: string | string[];
    defaultValue?: string | string[];
    onChange?: ((value: string | undefined) => void) | ((value: string[]) => void);
    multiple?: boolean;
    color?: string;
    background?: string;
  };

export const Select = forwardRef<HTMLDivElement, SelectProps>(function Select(inputProps, ref) {
  const merged = useDefaults('Select', inputProps as SelectProps) as SelectProps;
  const props = merged as AnySelectProps;
  const part = useParts<SelectPart>('select', merged as unknown as PartsProps<SelectPart>);
  const {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    multiple = false,
    placeholder,
    clearable = false,
    loading = false,
    emptyText: emptyTextProp,
    groupBy,
    renderOption,
    renderValue,
    searchable,
    editable = false,
    creatable = false,
    onCreate,
    closeOnSelect: closeOnSelectProp,
    onSearch,
    minChars = 0,
    debounce = 300,
    highlightMatch = true,
    onSelect,
    virtual,
    native = false,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    label,
    hint,
    error,
    size = 'md',
    disabled,
    readOnly = false,
    name,
    required,
    texts,
    className,
    style: _style,
    classNames,
    styles: _styles,
    unstyled: _unstyled,
    color,
    background,
    fullWidth = false,
    searchValue,
    defaultSearchValue,
    onSearchValueChange,
    maxSelections,
    selectAll = false,
    maxVisibleChips = 3,
    controlRef,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  // rest carries FormField-cloned control props (id, aria-*): the root owns id/data-*,
  // while the trigger keeps the ARIA wiring that names and describes the control.
  const r = rest as Record<string, unknown>;
  const isMultiple = Boolean(multiple);
  const isEditable = Boolean(editable);
  const isInputMode = isMultiple || isEditable;
  const closeOnSelect = closeOnSelectProp ?? !isMultiple;
  const maxValue = maxSelections;
  const restKeyDown = r.onKeyDown as
    | ((event: ReactKeyboardEvent<HTMLInputElement>) => void)
    | undefined;
  const restBlur = r.onBlur as ((event: ReactFocusEvent<HTMLInputElement>) => void) | undefined;
  const reactId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const controlElRef = useRef<HTMLButtonElement | HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(-1);
  const flatRef: { current: FlatItem[] } = { current: [] };
  const onSearchRef = useRef(onSearch);
  onSearchRef.current = onSearch;
  useContrastWarning('Select', rootRef, color, background);

  const listId = `${reactId}-list`;
  const labelId = `${reactId}-label`;
  const triggerId = `${reactId}-trigger`;
  const hintId = `${reactId}-hint`;
  const errorId = `${reactId}-error`;
  const selectAllId = `${listId}-all`;
  const optionId = (index: number) => `${listId}-opt-${index}`;

  const textOf = (key: keyof SelectTexts): string =>
    (texts?.[key] ?? ctxTexts?.[`select.${key}`] ?? DEFAULT_TEXTS[key]) as string;

  // --- value (controlled / uncontrolled) ---
  const isControlled = valueProp !== undefined;
  const [innerValue, setInnerValue] = useState(
    typeof defaultValue === 'string' ? defaultValue : undefined
  );
  const [innerValues, setInnerValues] = useState<string[]>(
    Array.isArray(defaultValue) ? defaultValue : []
  );
  const [innerText, setInnerText] = useState(
    isMultiple && isEditable
      ? (defaultSearchValue ?? '')
      : typeof defaultValue === 'string'
        ? defaultValue
        : ''
  );

  const selectedValues = isMultiple
    ? isControlled
      ? (valueProp as string[])
      : innerValues
    : NO_VALUES;
  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  // The editable single mode uses the same string as its text and its value.
  const text = isMultiple
    ? isEditable
      ? (searchValue ?? innerText)
      : innerText
    : isEditable
      ? (isControlled ? ((valueProp as string | undefined) ?? '') : innerText)
      : '';

  const singleValue = isEditable
    ? isControlled
      ? (valueProp as string | undefined)
      : innerText
    : isControlled
      ? (valueProp as string | undefined)
      : innerValue;

  const normalizedText = normalizeText(text.trim());
  const matchedEditableOption =
    isEditable && !isMultiple && text.trim().length > 0
      ? options.find((option) => normalizeText(option.label) === normalizedText)
      : undefined;

  // --- open state ---
  const isControlledOpen = openProp !== undefined;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = !readOnly && !native && !disabled && (isControlledOpen ? openProp : innerOpen);
  const { mounted, closing, ref: presenceRef } = usePresence(isOpen && !native);

  // --- local search (single Searchable mode) ---
  const [query, setQuery] = useState('');
  const searchTerm = query.trim();
  const hasQuery = searchTerm.length > 0;
  const searchableList = !isEditable && !isMultiple && (searchable ?? options.length > 10) && !loading;

  // --- remote source (editable Combobox mode) ---
  const [remote, setRemote] = useState<SelectOption[]>([]);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRemote = isEditable && Boolean(onSearch);
  const busy = loading || (isRemote && pending);

  // Labels seen in local options and remote results, so a chip keeps its label.
  const [labels, setLabels] = useState<Record<string, string>>({});
  useEffect(() => {
    setLabels((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const option of [...options, ...remote]) {
        if (next[option.value] !== option.label) {
          next[option.value] = option.label;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [options, remote]);

  // --- display model ---
  const matchedOption = isMultiple
    ? undefined
    : isEditable
      ? matchedEditableOption
      : options.find((option) => option.value === singleValue);
  // A created free value has no option row of its own; the remembered label keeps it visible.
  const selectedOption =
    matchedOption ??
    (!isMultiple && singleValue !== undefined && labels[singleValue] !== undefined
      ? ({ value: singleValue, label: labels[singleValue] } satisfies SelectOption)
      : undefined);
  const selectedLabel = selectedOption?.label;
  const visibleOptions = useMemo(() => {
    if (isRemote) return remote;
    if (isEditable || isMultiple) {
      if (text.length < minChars) return [];
      const needle = normalizeText(text.trim());
      if (!needle) return options;
      return options.filter((option) => matchesQuery(option, needle));
    }
    if (!hasQuery) return options;
    const needle = normalizeText(searchTerm);
    return options.filter((option) => matchesQuery(option, needle));
  }, [
    options,
    hasQuery,
    searchTerm,
    isRemote,
    remote,
    isEditable,
    isMultiple,
    text,
    minChars
  ]);
  const groups = useMemo(() => buildGroups(visibleOptions, groupBy), [visibleOptions, groupBy]);
  const flat: FlatItem[] = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  flatRef.current = flat;
  const hasGroups = groups.length > 1 || groups[0]?.label !== undefined;
  const hasRichRows = visibleOptions.some(
    (option) => option.description !== undefined || option.icon !== undefined
  );

  // --- multiple: select-all and limits ---
  const enabledValues = useMemo(
    () => options.filter((option) => !option.disabled).map((option) => option.value),
    [options]
  );
  const allEnabledSelected =
    enabledValues.length > 0 && enabledValues.every((candidate) => selectedSet.has(candidate));
  const someEnabledSelected = enabledValues.some((candidate) => selectedSet.has(candidate));
  const mixed = someEnabledSelected && !allEnabledSelected;
  const limitReached = maxValue !== undefined && selectedValues.length >= maxValue;
  const showSelectAll = isMultiple && selectAll && options.length > 0;
  const selectAllDisabled =
    readOnly ||
    enabledValues.length === 0 ||
    (limitReached !== undefined && limitReached && !allEnabledSelected);

  const isOptionDisabled = (option: SelectOption) =>
    readOnly || Boolean(option.disabled) || (limitReached && !selectedSet.has(option.value));

  const optionOffset = showSelectAll ? 1 : 0;
  const rowCount = flat.length + optionOffset;
  const rowOption = (row: number): SelectOption | undefined => {
    if (row < optionOffset) return undefined;
    return flat[row - optionOffset]?.option;
  };
  const rowDisabled = (row: number): boolean => {
    if (showSelectAll && row === 0) return selectAllDisabled;
    const option = rowOption(row);
    return !option || isOptionDisabled(option);
  };
  const rowId = (row: number) =>
    showSelectAll && row === 0 ? selectAllId : optionId(row - optionOffset);

  const threshold =
    typeof virtual === 'number' ? virtual : virtual === false ? Infinity : virtual === true ? 0 : 100;
  const isVirtual = !hasGroups && !hasRichRows && flat.length > threshold;
  const windowing = useVirtualWindow({ count: flat.length, enabled: isVirtual, listRef });

  const [active, setActiveState] = useState(-1);
  const setActive = (index: number) => {
    activeRef.current = index;
    setActiveState(index);
  };

  const nextEnabled = (from: number, dir: number): number =>
    nextEnabledIndex(from, dir, rowCount, rowDisabled);

  // Typeahead (P6): buffer survives across keydowns; index/latest values via refs.
  const typeahead = useMemo(
    () =>
      createTypeahead({
        items: () => flatRef.current.map((f) => ({ text: f.option.label, disabled: f.option.disabled })),
        currentIndex: () => activeRef.current,
        onMatch: (i) => setActive(i)
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one typeahead buffer for the whole life of the field; it reads refs
    []
  );

  // --- open/close plumbing (file 04 contract) ---
  const changeOpen = (next: boolean) => {
    if (next === isOpen) return;
    // Re-opening always starts from the full list (the search field opens with it).
    if (next) setQuery('');
    if (!isControlledOpen) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const focusControl = () => controlElRef.current?.focus();

  /** Focus moving inside the trigger or the portalled list must not close the popup. */
  const insideSurface = (node: Node | null): boolean =>
    Boolean(
      node &&
        (rootRef.current?.contains(node) ||
          listRef.current?.contains(node) ||
          (typeof (node as Element).closest === 'function' &&
            (node as Element).closest('[role="listbox"]')))
    );

  // Searchable: the popup field mounts only once the portal is ready, so focusing it from
  // its ref callback covers click, Enter and ArrowDown without waiting for another effect.
  const setSearchEl = useCallback((node: HTMLInputElement | null) => {
    if (node) node.focus();
  }, []);

  // --- remote search: debounce + stale cancellation (Combobox spec rule 1) ---
  useEffect(() => {
    const search = onSearchRef.current;
    if (!isEditable || !search) return;
    const clearTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    const term = text;
    if (term.length < minChars) {
      seqRef.current++; // invalidate in-flight results
      clearTimer();
      setRemote([]);
      setPending(false);
      setFailed(false);
      return clearTimer;
    }
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const seq = ++seqRef.current;
      setPending(true);
      setFailed(false);
      void Promise.resolve(search(term)).then(
        (result) => {
          if (seq !== seqRef.current) return; // stale
          setRemote(result);
          setPending(false);
        },
        () => {
          if (seq !== seqRef.current) return;
          setRemote([]);
          setFailed(true);
          setPending(false);
        }
      );
    }, debounce);
    return clearTimer;
  }, [text, minChars, debounce, isEditable]);

  const commitValues = (next: string[]) => {
    if (!isControlled) setInnerValues(next);
    (onChange as ((value: string[]) => void) | undefined)?.(next);
  };

  const commitSingle = (next: string | undefined) => {
    if (next !== singleValue) {
      if (!isControlled) setInnerValue(next);
      (onChange as ((value: string | undefined) => void) | undefined)?.(next);
    }
    if (closeOnSelect) {
      changeOpen(false);
    } else if (!isEditable) {
      // Stays open: keep the picked row active for the next keyboard move.
      const row = options.findIndex((option) => option.value === next);
      if (row >= 0) setActive(row + optionOffset);
    }
    focusControl();
  };

  const setEditableText = (next: string) => {
    if (isMultiple) {
      if (isEditable) {
        if (searchValue === undefined) setInnerText(next);
        onSearchValueChange?.(next);
      } else {
        setInnerText(next);
      }
      return;
    }
    if (!isControlled) setInnerText(next);
    (onChange as ((value: string | undefined) => void) | undefined)?.(next);
  };

  const selectEditableOption = (option: SelectOption) => {
    if (isMultiple) return;
    setEditableText(option.label);
    onSelect?.(option);
    if (closeOnSelect) changeOpen(false);
    focusControl();
  };

  const announceLabel = (key: 'selected' | 'removed', optionLabel: string) => {
    setAnnouncement(textOf(key).replace('{label}', optionLabel));
  };
  const announceCount = (count: number) => {
    setAnnouncement(textOf('selectedCount').replace('{count}', String(count)));
  };

  const [announcement, setAnnouncement] = useState('');

  const clearText = () => {
    if (isMultiple) {
      if (isEditable) {
        if (searchValue === undefined) setInnerText('');
        onSearchValueChange?.('');
      } else {
        setInnerText('');
      }
      return;
    }
    if (!isControlled) setInnerText('');
    (onChange as ((value: string | undefined) => void) | undefined)?.('');
  };

  const resetSearchText = () => {
    if (isEditable) {
      if (searchValue === undefined) setInnerText('');
      onSearchValueChange?.('');
    } else {
      setInnerText('');
    }
    if (searchableList) setQuery('');
  };

  /**
   * Accepts the typed free value (Enter with no active option) in multiple mode, in the
   * editable trigger and in a searchable single Select. Returns whether a value was created.
   */
  const createFreeValue = (value: string): boolean => {
    const free = value.trim();
    if (!free || readOnly) return false;
    if (isMultiple) {
      if (selectedSet.has(free)) {
        resetSearchText();
        return false;
      }
      if (maxValue !== undefined && selectedValues.length >= maxValue) return false;
      setLabels((prev) => (prev[free] === free ? prev : { ...prev, [free]: free }));
      commitValues([...selectedValues, free]);
      resetSearchText();
      announceLabel('selected', free);
      onCreate?.(free);
      if (closeOnSelect) changeOpen(false);
      else changeOpen(true);
      focusControl();
      return true;
    }
    if (isEditable) {
      onCreate?.(free);
      if (closeOnSelect) {
        changeOpen(false);
        focusControl();
      }
      return true;
    }
    if (!searchableList) return false;
    setLabels((prev) => (prev[free] === free ? prev : { ...prev, [free]: free }));
    commitSingle(free);
    resetSearchText();
    onCreate?.(free);
    return true;
  };

  const toggleOption = (option: SelectOption) => {
    if (readOnly) return;
    if (isOptionDisabled(option)) return;
    const adding = !selectedSet.has(option.value);
    if (adding && limitReached) return;
    const next = adding
      ? [...selectedValues, option.value]
      : selectedValues.filter((candidate) => candidate !== option.value);
    commitValues(next);
    resetSearchText();
    const row = options.findIndex((item) => item.value === option.value);
    // Legacy Combobox rule: clearing the query below minChars leaves nothing to show in
    // editable multiple mode, so the list closes even though multiple keeps it open by default.
    const staysOpen = !closeOnSelect && !(isEditable && minChars > 0);
    if (!staysOpen) {
      changeOpen(false);
    } else {
      // Multiple mode: the list stays open, with the toggled row still the active one.
      changeOpen(true);
      if (row >= 0) setActive(row + optionOffset);
    }
    announceLabel(adding ? 'selected' : 'removed', option.label);
    if (adding) onSelect?.(option);
    focusControl();
  };

  const toggleAll = () => {
    if (!showSelectAll || selectAllDisabled) return;
    let next: string[];
    if (allEnabledSelected) {
      next = selectedValues.filter((candidate) => !enabledValues.includes(candidate));
    } else {
      next = [...selectedValues];
      for (const candidate of enabledValues) {
        if (next.includes(candidate)) continue;
        if (maxValue !== undefined && next.length >= maxValue) break;
        next.push(candidate);
      }
    }
    commitValues(next);
    resetSearchText();
    if (closeOnSelect) changeOpen(false);
    else changeOpen(true);
    announceCount(next.length);
    focusControl();
  };

  const removeValue = (candidate: string) => {
    if (readOnly) return;
    const option = options.find((item) => item.value === candidate);
    const optionLabel = option?.label ?? labels[candidate] ?? candidate;
    commitValues(selectedValues.filter((item) => item !== candidate));
    if (isEditable) {
      if (searchValue === undefined) setInnerText('');
      onSearchValueChange?.('');
    } else {
      setInnerText('');
    }
    changeOpen(true);
    announceLabel('removed', optionLabel);
    focusControl();
  };

  const clearAllValues = () => {
    if (readOnly) return;
    commitValues([]);
    if (isEditable) {
      if (searchValue === undefined) setInnerText('');
      onSearchValueChange?.('');
    } else {
      setInnerText('');
    }
    changeOpen(false);
    focusControl();
  };

  const commitRow = (row: number) => {
    if (showSelectAll && row === 0) {
      toggleAll();
      return;
    }
    const option = rowOption(row);
    if (!option || isOptionDisabled(option)) return;
    if (isMultiple) {
      toggleOption(option);
      return;
    }
    if (isEditable) selectEditableOption(option);
    else selectValue(option.value);
  };

  const selectValue = (next: string | undefined) => {
    commitSingle(next);
  };

  // TASK-051: shared overlay primitive (Escape/outside + focus).
  useOverlay({
    open: isOpen && !native && !disabled,
    panelRef: listRef,
    triggerRef: controlElRef,
    returnFocus: false,
    contains: (target) =>
      Boolean(rootRef.current?.contains(target) || listRef.current?.contains(target)),
    onClose: () => {
      changeOpen(false);
      focusControl();
    }
  });

  // Initial active option when opening (spec rule 7), and when the search narrows the list.
  useEffect(() => {
    if (!isOpen) {
      setActive(-1);
      typeahead.reset();
      return;
    }
    if (!isInputMode && typeahead.buffer().length > 0) return;
    if (showSelectAll && flat.length === 0) {
      setActive(selectAllDisabled ? -1 : 0);
      return;
    }
    let selectedIndex = -1;
    if (isEditable && !isMultiple) {
      selectedIndex = flat.findIndex(
        (f) => !f.option.disabled && normalizeText(f.option.label) === normalizedText
      );
    } else if (!isMultiple) {
      selectedIndex = flat.findIndex(
        (f) => f.option.value === singleValue && !f.option.disabled
      );
    }
    if (selectedIndex >= 0) {
      setActive(selectedIndex + optionOffset);
      return;
    }
    const first = flat.findIndex((f) => !isOptionDisabled(f.option));
    const next =
      first >= 0 ? first + optionOffset : showSelectAll && !selectAllDisabled ? 0 : -1;
    setActive(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the active row is chosen when the list opens or the text changes, not when the options are new arrays
  }, [isOpen, text, searchTerm, showSelectAll, isInputMode]);

  // Clear the query only once the exit animation has finished, so the closing list keeps its shape.
  useEffect(() => {
    if (!isOpen && !closing && query !== '') setQuery('');
  }, [isOpen, closing, query]);

  // Keep the active option visible (spec rule 2)
  useEffect(() => {
    if (!isOpen || active < 0) return;
    const optionIndex = active - optionOffset;
    if (isVirtual) {
      windowing.scrollToIndex(Math.max(0, optionIndex));
      return;
    }
    const el = document.getElementById(rowId(active));
    el?.scrollIntoView?.({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scrolls when the active row changes, not when the reader scrolls away
  }, [isOpen, active]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (native || readOnly) return;
    if (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      if (!isOpen) changeOpen(true);
      return;
    }
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault(); // deterministic: no native double-toggle (spec rule 1)
        changeOpen(true);
        return;
      }
      // Typeahead also works while closed: the matched option opens as the active row.
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (typeahead.handleKey(event)) {
          event.preventDefault();
          changeOpen(true);
        }
      }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, -1));
        return;
      case 'Home':
        event.preventDefault();
        setActive(nextEnabled(-1, 1));
        return;
      case 'End':
        event.preventDefault();
        setActive(nextEnabled(rowCount, -1));
        return;
      case 'Enter':
        event.preventDefault();
        commitRow(activeRef.current);
        return;
      case ' ': {
        // Space selects, unless a typeahead buffer is being typed (spec rule 5 of P6)
        if (typeahead.buffer().length > 0 && typeahead.handleKey({ key: ' ', ctrlKey: false, metaKey: false, altKey: false })) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        commitRow(activeRef.current);
        return;
      }
      default:
        typeahead.handleKey(event); // printable characters → P6
        return;
    }
  };

  const onBlur = (event: ReactFocusEvent<HTMLButtonElement>) => {
    const related = event.relatedTarget as Node | null;
    if (insideSurface(related)) return;
    if (isOpen) changeOpen(false); // Tab/leaving closes without selecting
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (isEditable) restKeyDown?.(event); // a consumer handler is composed, not replaced
    if (readOnly) return; // read only: no navigation, opening, selection or clearing
    if (isComposing(event)) return; // IME candidate selection must not pick options

    if (isMultiple && event.key === 'Backspace' && text === '' && selectedValues.length > 0) {
      event.preventDefault();
      const last = selectedValues[selectedValues.length - 1];
      if (last !== undefined) removeValue(last);
      return;
    }

    if (!isOpen) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (isEditable && text.length < minChars) return;
        event.preventDefault();
        changeOpen(true);
        return;
      }
      if (event.key === 'Escape' && text.length > 0) {
        event.preventDefault();
        clearText();
        return;
      }
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, -1));
        return;
      case 'Home':
        if (isEditable) return; // left to the text cursor
        event.preventDefault();
        setActive(nextEnabled(-1, 1));
        return;
      case 'End':
        if (isEditable) return;
        event.preventDefault();
        setActive(nextEnabled(rowCount, -1));
        return;
      case 'Enter': {
        event.preventDefault(); // never submits from here (SPA form is the consumer's)
        if (activeRef.current < 0) {
          if (creatable && isInputMode && text.trim().length > 0) {
            createFreeValue(text);
          } else if (isEditable && !isMultiple && creatable) {
            changeOpen(false);
          }
          return;
        }
        commitRow(activeRef.current);
        return;
      }
      case 'Escape':
        if (isEditable) return; // LayerStack closes
        event.preventDefault();
        changeOpen(false);
        return;
      default:
        return;
    }
  };

  const onInputFocus = () => {
    if (!isEditable && isMultiple && !disabled && !readOnly) changeOpen(true);
  };

  const onInputClick = () => {
    if (disabled || readOnly || isOpen) return;
    if (isEditable && text.length < minChars) return;
    changeOpen(true);
  };

  const onInputBlur = (event: ReactFocusEvent<HTMLInputElement>) => {
    if (isEditable) restBlur?.(event);
    const related = event.relatedTarget as Node | null;
    if (insideSurface(related)) return;
    if (isOpen) changeOpen(false);
  };

  const onInputChange = (event: ReactChangeEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const next = event.target.value;
    setEditableText(next);
    if (isEditable && next.length < minChars) {
      if (isOpen) changeOpen(false);
      return;
    }
    if (!isOpen) changeOpen(true);
  };

  const onSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActive(nextEnabled(activeRef.current, -1));
        return;
      case 'Home':
        event.preventDefault();
        setActive(nextEnabled(-1, 1));
        return;
      case 'End':
        event.preventDefault();
        setActive(nextEnabled(rowCount, -1));
        return;
      case 'Enter':
        event.preventDefault();
        if (activeRef.current < 0) {
          if (creatable && searchTerm.length > 0) createFreeValue(query);
          return;
        }
        commitRow(activeRef.current);
        return;
      default:
        return;
    }
  };

  const onSearchBlur = (event: ReactFocusEvent<HTMLInputElement>) => {
    const related = event.relatedTarget as Node | null;
    if (insideSurface(related)) return;
    if (isOpen) changeOpen(false);
  };

  const message = typeof error === 'string' && error.length > 0 ? error : undefined;
  const externalInvalid =
    r['aria-invalid'] === true || r['aria-invalid'] === 'true';
  const invalid = externalInvalid || error === true || Boolean(message);

  const describedBy =
    [
      hint ? hintId : null,
      message ? errorId : null,
      r['aria-describedby'] as string | undefined
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  // FormField clones an `id` onto the control without a label prop. The root owns that id,
  // so the trigger borrows the external label text as its accessible name (the label's
  // `for` points at the non-labelable root).
  const externalId = r.id as string | undefined;
  const [externalLabel, setExternalLabel] = useState<{ text?: string; id?: string } | undefined>(
    undefined
  );
  useEffect(() => {
    if (native || label || !externalId) {
      setExternalLabel(undefined);
      return;
    }
    const labelElement = Array.from(document.querySelectorAll('label')).find(
      (candidate) => candidate.htmlFor === externalId
    );
    let text = '';
    labelElement?.childNodes.forEach((node) => {
      if (node.nodeType === 3) text += node.textContent ?? '';
    });
    const trimmed = text.trim();
    setExternalLabel(
      trimmed || labelElement?.id ? { text: trimmed || undefined, id: labelElement?.id } : undefined
    );
  }, [native, label, externalId]);

  const rootPart = part('root', { style: colorStyle('select', color, background) });
  const labelPart = part('label');
  const wrapPart = part('wrap');
  const triggerPart = part('trigger');
  const fieldPart = part('field');
  const valuePart = part('value');
  const valueIconPart = part('value-icon');
  const caretPart = part('caret');
  const clearPart = part('clear');
  const listPart = part('list');
  const searchWrapPart = part('search-wrap');
  const searchPart = part('search');
  const optionPart = part('option');
  const optionIconPart = part('option-icon');
  const optionContentPart = part('option-content');
  const optionLabelPart = part('option-label');
  const optionDescriptionPart = part('option-description');
  const optionCheckPart = part('option-check');
  const groupPart = part('group');
  const groupLabelPart = part('group-label');
  const emptyPart = part('empty');
  const noResultsPart = part('no-results');
  const loadingPart = part('loading');
  const markPart = part('mark');
  const selectAllPart = part('selectall');
  const livePart = part('live');
  const morePart = part('more');
  const hintPart = part('hint');
  const errorPart = part('error');

  // The list belongs to the shared OptionListbox: apply its declared part once the node is in
  // the DOM, so classNames.list/styles.list/unstyled reach it without forking the primitive.
  // Only the properties applied here are cleared, so the positioner's left/top survive re-renders.
  const listStyleKeys = useRef<string[]>([]);
  useEffect(() => {
    const node = listRef.current;
    if (!node) return;
    node.className = listPart.className ?? '';
    for (const property of listStyleKeys.current) node.style.removeProperty(property);
    listStyleKeys.current = [];
    for (const [key, value] of Object.entries(listPart.style ?? {})) {
      if (value === null || value === undefined) continue;
      const property = key.startsWith('--')
        ? key
        : key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
      node.style.setProperty(property, String(value));
      listStyleKeys.current.push(property);
    }
  });

  const setControlEl = (node: HTMLButtonElement | HTMLInputElement | null) => {
    controlElRef.current = node;
    if (typeof controlRef === 'function') controlRef(node);
    else if (controlRef) controlRef.current = node;
  };

  const rootProps = {
    ...(isEditable ? withoutKeyHandlers(rest as Record<string, unknown>) : rest),
    ref: (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    className: rootPart.className,
    style: rootPart.style,
    'data-fkc-size': size,
    'data-fkc-full': fullWidth ? '' : undefined,
    'data-fkc-invalid': invalid ? '' : undefined,
    'data-fkc-disabled': disabled ? '' : undefined,
    'data-fkc-readonly': readOnly ? '' : undefined,
    'data-fkc-open': isOpen ? '' : undefined,
    'data-fkc-multiple': isMultiple ? '' : undefined,
    'data-fkc-editable': isEditable ? '' : undefined
  };

  const hintNode = hint ? (
    <span className={hintPart.className} style={hintPart.style} id={hintId}>
      {hint}
    </span>
  ) : null;
  const errorNode = message ? (
    <span className={errorPart.className} style={errorPart.style} id={errorId}>
      {message}
    </span>
  ) : null;
  const labelNode = label ? (
    <label
      className={labelPart.className}
      style={labelPart.style}
      id={labelId}
      htmlFor={triggerId}
    >
      {label}
    </label>
  ) : null;

  // ---------------- native path (spec rule 12) ----------------
  if (native) {
    const selectedValueForNative = () =>
      isControlled ? (valueProp as string | undefined) : innerValue;
    // Keep the value in Select's own state so switching `native` off keeps the chosen value.
    const commitNative = (next: string | undefined) => {
      if (next === selectedValueForNative()) return;
      if (!isControlled) setInnerValue(next);
      (onChange as ((value: string | undefined) => void) | undefined)?.(next);
    };
    // The parts contract belongs to Select, not to the native control: keep those props off
    // the `<select>` while the root class/style still reach NativeSelect.
    const {
      classNames: _nativeClassNames,
      styles: _nativeStyles,
      unstyled: _nativeUnstyled,
      color: _nativeColor,
      background: _nativeBackground,
      ...nativeProps
    } = props;
    return (
      <NativeSelect
        {...nativeProps}
        className={[classNames?.root, className].filter(Boolean).join(' ') || undefined}
        style={rootPart.style}
        value={selectedValueForNative()}
        defaultValue={undefined}
        onChange={commitNative}
        ref={ref}
      />
    );
  }

  // ---------------- combobox path ----------------
  const controlId = triggerId;
  const externalLabelledBy =
    !label && externalLabel?.id
      ? [r['aria-labelledby'] as string | undefined, externalLabel.id].filter(Boolean).join(' ')
      : (r['aria-labelledby'] as string | undefined);
  const externalLabelText = !label ? (r['aria-label'] as string | undefined) ?? externalLabel?.text : undefined;
  const showPlaceholder = selectedLabel === undefined;
  const hasText = text.trim().length > 0;
  const noResults =
    (isEditable || isMultiple ? hasText : hasQuery) && flat.length === 0 && options.length > 0;
  const emptyText =
    emptyTextProp ??
    (isEditable
      ? textOf('noMatches')
      : isMultiple
        ? hasText
          ? textOf('noResults')
          : textOf('noOptions')
        : hasQuery
          ? textOf('noResults')
          : textOf('noOptions'));

  const highlightLabel = (optionLabel: string): ReactNode => {
    if (!isEditable || !highlightMatch || !hasText) return optionLabel;
    const index = optionLabel.toLowerCase().indexOf(text.toLowerCase());
    if (index < 0) return optionLabel;
    return (
      <Fragment>
        {optionLabel.slice(0, index)}
        <mark className={markPart.className} style={markPart.style}>
          {optionLabel.slice(index, index + text.length)}
        </mark>
        {optionLabel.slice(index + text.length)}
      </Fragment>
    );
  };

  const renderItem = (row: number) => {
    const option = rowOption(row);
    if (!option) return null;
    const optionIndex = row - optionOffset;
    const isActive = row === active;
    const isSelected = isMultiple
      ? selectedSet.has(option.value)
      : isEditable
        ? hasText && normalizeText(option.label) === normalizedText
        : singleValue === option.value;
    const isDisabled = isOptionDisabled(option);
    const state = {
      selected: isSelected,
      active: isActive,
      disabled: isDisabled,
      query: isEditable ? text : undefined
    };
    return (
      <div
        key={option.value}
        id={optionId(optionIndex)}
        role="option"
        className={optionPart.className}
        style={optionPart.style}
        aria-setsize={isVirtual ? flat.length : undefined}
        aria-posinset={isVirtual ? optionIndex + 1 : undefined}
        aria-selected={isSelected}
        aria-disabled={option.disabled || isDisabled ? true : undefined}
        data-fkc-state={isActive ? 'active' : isDisabled ? 'disabled' : undefined}
        onClick={() => {
          if (isDisabled) return;
          if (isMultiple) toggleOption(option);
          else if (isEditable) selectEditableOption(option);
          else selectValue(option.value);
        }}
      >
        {renderOption ? (
          renderOption(option, state)
        ) : (
          <>
            {option.icon !== undefined && option.icon !== null ? (
              <span
                className={optionIconPart.className}
                style={optionIconPart.style}
                aria-hidden="true"
              >
                {option.icon}
              </span>
            ) : null}
            <span className={optionContentPart.className} style={optionContentPart.style}>
              <span className={optionLabelPart.className} style={optionLabelPart.style}>
                {highlightLabel(option.label)}
              </span>
              {option.description !== undefined &&
              option.description !== null &&
              option.description !== '' ? (
                <span
                  className={optionDescriptionPart.className}
                  style={optionDescriptionPart.style}
                >
                  {option.description}
                </span>
              ) : null}
            </span>
            {isSelected ? (
              <span
                className={optionCheckPart.className}
                style={optionCheckPart.style}
                aria-hidden="true"
              >
                <Icon name="check" size="sm" />
              </span>
            ) : null}
          </>
        )}
      </div>
    );
  };

  const selectAllRow = showSelectAll ? (
    <div
      id={selectAllId}
      role="option"
      className={selectAllPart.className}
      style={selectAllPart.style}
      aria-label={textOf('selectAll')}
      aria-selected={allEnabledSelected}
      aria-checked={mixed ? 'mixed' : allEnabledSelected}
      aria-disabled={selectAllDisabled || undefined}
      data-fkc-state={selectAllDisabled ? 'disabled' : active === 0 ? 'active' : undefined}
      data-fkc-mixed={mixed ? '' : undefined}
      onClick={toggleAll}
    >
      {textOf('selectAll')}
    </div>
  ) : null;

  const listContent =
    busy || flat.length === 0
      ? null
      : isVirtual
        ? flat
            .slice(windowing.start, windowing.end)
            .map((item) => renderItem(item.index + optionOffset))
        : groups.map((group, gi) =>
            group.label === undefined ? (
              <Fragment key={gi}>{group.items.map((item) => renderItem(item.index + optionOffset))}</Fragment>
            ) : (
              <div
                key={gi}
                role="group"
                aria-label={group.label}
                className={groupPart.className}
                style={groupPart.style}
              >
                <div
                  className={groupLabelPart.className}
                  style={groupLabelPart.style}
                  aria-hidden="true"
                >
                  {group.label}
                </div>
                {group.items.map((item) => renderItem(item.index + optionOffset))}
              </div>
            )
          );

  // OptionListbox owns the virtual padding when there is no select-all row in front of it.
  const virtualBody =
    busy || flat.length === 0 ? null : isVirtual ? (
      showSelectAll ? (
        <>
          {selectAllRow}
          <div
            style={{
              paddingBlockStart: windowing.padStart,
              paddingBlockEnd: windowing.padEnd
            }}
          >
            {listContent}
          </div>
        </>
      ) : (
        listContent
      )
    ) : (
      <>
        {selectAllRow}
        {listContent}
      </>
    );

  const searchHeader = searchableList ? (
    <SelectSearch
      value={query}
      label={textOf('search')}
      placeholder={textOf('search')}
      disabled={disabled}
      inputRef={setSearchEl}
      listId={listId}
      activeDescendant={isOpen && active >= 0 ? rowId(active) : undefined}
      wrapClassName={searchWrapPart.className}
      wrapStyle={searchWrapPart.style}
      inputClassName={searchPart.className}
      inputStyle={searchPart.style}
      onChange={(event: ReactChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
      onKeyDown={onSearchKeyDown}
      onBlur={onSearchBlur}
    />
  ) : null;

  const chipItems = selectedValues.map((candidate) => ({
    value: candidate,
    label:
      options.find((option) => option.value === candidate)?.label ??
      labels[candidate] ??
      candidate
  }));

  const showChips = isMultiple && selectedValues.length > 0;

  const valueNode = renderValue ? (
    <span
      className={valuePart.className}
      style={valuePart.style}
      data-fkc-placeholder={showPlaceholder ? '' : undefined}
    >
      {renderValue(selectedOption)}
    </span>
  ) : (
    <>
      {selectedOption?.icon !== undefined && selectedOption.icon !== null ? (
        <span
          className={valueIconPart.className}
          style={valueIconPart.style}
          aria-hidden="true"
        >
          {selectedOption.icon}
        </span>
      ) : null}
      <span
        className={valuePart.className}
        style={valuePart.style}
        data-fkc-placeholder={showPlaceholder ? '' : undefined}
      >
        {selectedLabel ?? textOf('placeholder')}
      </span>
    </>
  );

  const multipleClearable = isMultiple && selectedValues.length > 0 && !readOnly;
  const singleClearable =
    !isMultiple && clearable && (isEditable ? text.length > 0 : singleValue !== undefined) && !readOnly;

  return (
    <div {...rootProps}>
      {labelNode}
      <span
        className={wrapPart.className}
        style={wrapPart.style}
        onClick={isInputMode ? () => focusControl() : undefined}
      >
        {showChips ? (
          <SelectChips
            items={chipItems}
            options={options}
            maxVisible={maxVisibleChips}
            size={size === 'sm' ? 'sm' : 'md'}
            disabled={Boolean(disabled || readOnly)}
            renderValue={renderValue}
            classes={{
              chip: classNames?.chip,
              'chip-label': classNames?.['chip-label'],
              'chip-remove': classNames?.['chip-remove']
            }}
            moreClassName={morePart.className}
            moreStyle={morePart.style}
            moreLabel={textOf('more')}
            removeLabel={textOf('remove')}
            onRemove={removeValue}
          />
        ) : null}
        {isInputMode ? (
          <input
            ref={(node) => setControlEl(node)}
            id={controlId}
            className={fieldPart.className}
            style={fieldPart.style}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-activedescendant={isOpen && active >= 0 ? rowId(active) : undefined}
            aria-haspopup="listbox"
            aria-busy={busy}
            aria-readonly={readOnly ? true : undefined}
            aria-labelledby={label ? labelId : externalLabelledBy}
            aria-label={label ? undefined : externalLabelText}
            aria-describedby={describedBy}
            aria-invalid={invalid ? true : (r['aria-invalid'] as boolean | undefined)}
            aria-required={
              required || (r['aria-required'] as boolean | undefined) ? true : undefined
            }
            autoComplete="off"
            name={isEditable && !isMultiple ? name : undefined}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            value={text}
            onChange={onInputChange}
            onKeyDown={onInputKeyDown}
            onFocus={onInputFocus}
            onBlur={onInputBlur}
            onClick={onInputClick}
          />
        ) : (
          <button
            ref={(node) => setControlEl(node)}
            id={controlId}
            type="button"
            role="combobox"
            className={triggerPart.className}
            style={triggerPart.style}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-activedescendant={isOpen && active >= 0 ? rowId(active) : undefined}
            aria-label={label ? undefined : externalLabelText}
            aria-labelledby={label ? labelId : externalLabelledBy}
            aria-describedby={describedBy}
            aria-invalid={invalid ? true : (r['aria-invalid'] as boolean | undefined)}
            aria-required={
              required || (r['aria-required'] as boolean | undefined) ? true : undefined
            }
            aria-readonly={readOnly ? true : undefined}
            aria-busy={loading || undefined}
            disabled={disabled}
            onClick={() => {
              if (readOnly) return;
              changeOpen(!isOpen);
            }}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
          >
            {valueNode}
            <span className={caretPart.className} style={caretPart.style} aria-hidden="true" />
          </button>
        )}
        {multipleClearable ? (
          <button
            type="button"
            className={clearPart.className}
            style={clearPart.style}
            aria-label={textOf('clearAll')}
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              clearAllValues();
            }}
          >
            <span aria-hidden="true">
              <Icon name="x" size="sm" />
            </span>
          </button>
        ) : null}
        {singleClearable ? (
          <button
            type="button"
            className={clearPart.className}
            style={clearPart.style}
            aria-label={textOf('clear')}
            disabled={disabled}
            onClick={() => {
              if (isEditable) {
                clearText();
                changeOpen(false);
                focusControl();
              } else {
                typeahead.reset();
                selectValue(undefined);
              }
            }}
          >
            <span aria-hidden="true">
              <Icon name="x" size="sm" />
            </span>
          </button>
        ) : null}
      </span>
      {name && !(isEditable && !isMultiple) ? (
        isMultiple ? (
          selectedValues.map((candidate) => (
            <input key={candidate} type="hidden" name={name} value={candidate} disabled={disabled} />
          ))
        ) : (
          <input type="hidden" name={name} value={singleValue ?? ''} disabled={disabled} />
        )
      ) : null}
      {isMultiple ? (
        <span
          className={[livePart.className, 'fkc-visually-hidden'].filter(Boolean).join(' ')}
          style={livePart.style}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </span>
      ) : null}
      {hintNode}
      {errorNode}
      {mounted ? (
        <Portal container={controlElRef.current?.closest('dialog') ?? null}>
          <OptionListbox
            prefix="select"
            anchor={
              controlElRef.current?.closest<HTMLElement>('.fkc-select__wrap') ??
              controlElRef.current
            }
            listRef={listRef}
            listId={listId}
            ariaLabel={label ?? (r['aria-label'] as string | undefined)}
            multiple={isMultiple || undefined}
            readOnly={readOnly}
            state={busy ? 'loading' : flat.length === 0 ? 'empty' : undefined}
            closing={closing}
            virtual={isVirtual}
            padWrap={!showSelectAll}
            padStart={windowing.padStart}
            padEnd={windowing.padEnd}
            onScroll={windowing.onScroll}
            header={searchHeader}
            onNode={presenceRef}
          >
            {showSelectAll && isVirtual ? selectAllRow : null}
            {virtualBody}
            {busy ? (
              <div className={loadingPart.className} style={loadingPart.style} role="status">
                {textOf('loading')}
              </div>
            ) : null}
            {!busy && isRemote && failed && flat.length === 0 ? (
              <div
                className={emptyPart.className}
                style={emptyPart.style}
                role="alert"
                data-fkc-state="error"
              >
                {textOf('searchError')}
              </div>
            ) : null}
            {!busy && !(isRemote && failed) && flat.length === 0 ? (
              <div
                className={(noResults ? noResultsPart : emptyPart).className}
                style={(noResults ? noResultsPart : emptyPart).style}
              >
                {emptyText}
              </div>
            ) : null}
          </OptionListbox>
        </Portal>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';
