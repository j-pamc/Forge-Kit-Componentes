'use client';

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  applyFilters,
  describeFilter,
  filterOperatorLabel,
  type FilterField,
  type FilterOperator,
  type FilterState,
  type FilterValue
} from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Button } from './Button';
import { Chip } from './Chip';
import { Icon } from './Icon';
import { InputBase as Input } from './Input/base';
import { Popover } from './Popover';
import { Select } from './Select';
import { ValueControl } from './FilterBar/value-control';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { defaultFilterFor } from './shared/filter';
import { fillTemplate } from './shared/format';

// The traditional panel is a separate chunk: data components keep the light chips bundle.
const PANEL_MODULE = './FilterBar/panel.js';
const FilterPanel = lazy(
  () => import(/* @vite-ignore */ PANEL_MODULE) as Promise<{
    default: typeof import('./FilterBar/panel').default;
  }>
);

export type { FilterField, FilterOperator, FilterState, FilterValue } from '@forgekc/behaviors';

/** A named, one-click filter shown as a toggle chip ("My tasks"). */
export interface QuickFilter {
  label: string;
  state: FilterState;
}

/** A saved filter state, chosen from the saved-filters menu. */
export interface FilterPreset {
  name: string;
  state: FilterState;
}

export type FilterBarVariant = 'chips' | 'panel';
export type FilterBarPart = 'search' | 'chips' | 'actions' | 'count' | 'quick-filters';

export interface FilterBarTexts {
  search?: string;
  add?: string;
  clearAll?: string;
  results?: string;
  remove?: string;
  edit?: string;
  operator?: string;
  value?: string;
  fields?: string;
  from?: string;
  to?: string;
  noFields?: string;
  apply?: string;
  reset?: string;
  presets?: string;
  searchFields?: string;
  active?: string;
  filters?: string;
}

/** A sort shown as a removable chip in the active row (DataTable). */
export interface FilterSortChip {
  id: string;
  label: string;
  direction: 'asc' | 'desc';
}

export interface FilterBarProps extends PartsProps<FilterBarPart> {
  /** Filterable fields; each one can be used once. */
  fields: FilterField[];
  /** Controlled state. */
  value?: FilterState;
  /** Initial state when uncontrolled. */
  defaultValue?: FilterState;
  /** Called with the complete next state on every change. */
  onChange?: (state: FilterState) => void;
  /** `chips` (default) or the traditional `panel` form; both use the same state. */
  variant?: FilterBarVariant;
  /** Panel only: commit changes immediately instead of waiting for Apply. */
  applyOnChange?: boolean;
  /** Saved states selectable from the saved-filters menu. */
  presets?: FilterPreset[];
  /** Panel only: start collapsed. */
  defaultCollapsed?: boolean;
  /** One-click states rendered before the filters. */
  quickFilters?: QuickFilter[];
  /** Result count rendered in the reserved slot; omit to hide it. */
  count?: number;
  /** Replaces the search and quick filters, e.g. a selection bar. */
  leading?: ReactNode;
  /** Right end of the bar row, after the Filter button. */
  end?: ReactNode;
  /** Sort chips shown in the active row next to the filter chips. */
  sorts?: FilterSortChip[];
  onSortRemove?: (id: string) => void;
  /** Replaces the default Clear all, which only clears the search and filters. */
  onClearAll?: () => void;
  texts?: FilterBarTexts;
  /** Text colour, token name or CSS colour; feeds `--fkc-filter-bar-fg`. */
  color?: string;
  /** Surface colour, token name or CSS colour; feeds `--fkc-filter-bar-bg`. */
  background?: string;
  'aria-label'?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('filterBar');
const SEARCH_DEBOUNCE_MS = 200;
const EMPTY_STATE: FilterState = { search: '', filters: [] };

const cloneState = (state?: FilterState): FilterState => ({
  search: state?.search ?? '',
  filters: state?.filters ? [...state.filters] : []
});

const sameState = (left: FilterState, right: FilterState): boolean =>
  (left.search ?? '') === (right.search ?? '') &&
  JSON.stringify(left.filters) === JSON.stringify(right.filters);

const OPERATORS_BY_TYPE: Record<FilterField['type'], FilterOperator[]> = {
  text: ['contains', 'is', 'is-not', 'starts-with', 'empty', 'not-empty'],
  number: ['is', 'is-not', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'not-empty'],
  date: ['is', 'is-not', 'gt', 'gte', 'lt', 'lte', 'between', 'empty', 'not-empty'],
  select: ['is', 'is-not', 'in', 'empty', 'not-empty'],
  boolean: ['is', 'is-not']
};

/** "Field: value"; the operator is shown as a separate badge whenever it is not `is`. */
const chipLabel = (field: FilterField, filter: FilterValue, locale?: string): string => {
  const label = field.label || field.id;
  const operator = filterOperatorLabel(filter.operator, locale);
  const prefix = `${label} ${operator}`;
  const description = describeFilter(field, filter, locale);
  const rest = description.startsWith(prefix) ? description.slice(prefix.length).trim() : '';
  return rest ? `${label}: ${rest}` : `${label}: ${operator}`;
};

const countText = (template: string, count: number): string =>
  fillTemplate(template, { count });

const withOperator = (field: FilterField, filter: FilterValue, operator: FilterOperator): FilterValue => {
  const none = operator === 'empty' || operator === 'not-empty';
  const multi = operator === 'between' || operator === 'in';
  const value = none
    ? undefined
    : multi
      ? Array.isArray(filter.value)
        ? filter.value
        : operator === 'in' && field.type === 'select' && filter.value != null && filter.value !== ''
          ? [filter.value]
          : []
      : Array.isArray(filter.value)
        ? filter.value[0]
        : filter.value;
  return { ...filter, operator, value };
};

interface FilterChipProps {
  field: FilterField;
  filter: FilterValue;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (next: FilterValue) => void;
  onRemove: () => void;
  texts: FilterBarTexts;
  locale?: string;
}

function FilterChip({
  field,
  filter,
  open,
  onOpenChange,
  onChange,
  onRemove,
  texts,
  locale
}: FilterChipProps) {
  const label = chipLabel(field, filter, locale);
  const operator =
    filter.operator === 'is' ? null : filterOperatorLabel(filter.operator, locale);
  const operators = OPERATORS_BY_TYPE[field.type].map((option) => ({
    value: option,
    label: filterOperatorLabel(option, locale)
  }));

  return (
    <span className="fkc-filter-bar__chip" data-fkc-active="true">
      <Popover
        open={open}
        onOpenChange={onOpenChange}
        title={field.label}
        placement="bottom-start"
        trigger={
          <button
            type="button"
            className="fkc-filter-bar__chip-edit"
            aria-label={`${texts.edit ?? ''} ${label}${operator ? ` ${operator}` : ''}`}
          >
            <span className="fkc-filter-bar__chip-label">{label}</span>{' '}
            {operator ? <span>{operator}</span> : null}
            <Icon name="chevron-down" size="sm" />
          </button>
        }
      >
        <div className="fkc-filter-bar__editor">
          <Select
            label={texts.operator}
            size="sm"
            fullWidth
            options={operators}
            value={filter.operator}
            onChange={(next) => {
              if (next) onChange(withOperator(field, filter, next as FilterOperator));
            }}
          />
          <ValueControl
            field={field}
            filter={filter}
            onChange={onChange}
            texts={texts}
            locale={locale}
          />
        </div>
      </Popover>
      <button
        type="button"
        className="fkc-filter-bar__chip-remove"
        aria-label={`${texts.remove ?? ''} ${label}`}
        onClick={onRemove}
      >
        <Icon name="x" size="sm" />
      </button>
    </span>
  );
}

/**
 * Shared filter bar: an always-visible search, the active filters as editable chips or a
 * traditional panel, field and saved-filter menus, quick filters and a result count slot.
 * Only a `FilterState` is owned here â€” each data component decides what to do with it.
 */
export function FilterBar(inputProps: FilterBarProps) {
  const props = useDefaults('FilterBar', inputProps);
  const part = useParts<FilterBarPart>('filter-bar', props);
  const {
    fields,
  value,
  defaultValue,
  onChange,
  variant = 'chips',
  applyOnChange = false,
  presets,
  defaultCollapsed = false,
  quickFilters,
  count,
  leading,
  end,
  sorts,
  onSortRemove,
  onClearAll,
  texts,
  color,
  background,
  // Consumed by useParts; kept out of the DOM rest props.
  className: _className,
  style: _style,
  classNames: _classNames,
  styles: _styles,
  unstyled: _unstyled,
  tooltip: _tooltip,
  'aria-label': ariaLabel,
  ...rest
} = props;
  const { texts: ctxTexts, locale } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('FilterBar', rootRef, color, background);
  const isControlled = value !== undefined;
  const [inner, setInner] = useState<FilterState>(() => cloneState(defaultValue));
  const state = cloneState(isControlled ? value : inner);
  const stateRef = useRef(state);
  stateRef.current = state;

  const t = (key: keyof FilterBarTexts): string =>
    texts?.[key] ?? ctxTexts?.[`filterBar.${key}`] ?? DEFAULT_TEXTS[key] ?? '';

  const commit = (next: FilterState) => {
    if (!isControlled) setInner(next);
    onChange?.(next);
  };

  const [search, setSearch] = useState(state.search ?? '');
  const committedSearch = useRef(state.search ?? '');
  const [addOpen, setAddOpen] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);

  // A controlled search that changes from outside replaces the local draft.
  useEffect(() => {
    if ((state.search ?? '') !== committedSearch.current) {
      committedSearch.current = state.search ?? '';
      setSearch(state.search ?? '');
    }
  }, [state.search]);

  // The search field is debounced; the filters themselves commit immediately.
  useEffect(() => {
    if (search === committedSearch.current) return;
    const timer = setTimeout(() => {
      committedSearch.current = search;
      commit({ ...stateRef.current, search });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the timer restarts only when the text changes
  }, [search]);

  const active = (state.search ?? '').trim().length > 0 || state.filters.length > 0;
  const used = new Set(state.filters.map((filter) => filter.field));
  const available = fields.filter((field) => !used.has(field.id));
  const shownFields = available.filter((field) =>
    `${field.label} ${field.id}`.toLowerCase().includes(fieldSearch.trim().toLowerCase())
  );

  /** Committer used by quick filters, presets, Clear all and the panel form. */
  const applyState = (next: FilterState) => {
    const cloned = cloneState(next);
    committedSearch.current = cloned.search ?? '';
    setSearch(cloned.search ?? '');
    setEditing(null);
    commit(cloned);
  };

  const updateFilter = (next: FilterValue) => {
    commit({
      ...state,
      filters: state.filters.map((filter) => (filter.field === next.field ? next : filter))
    });
  };

  const removeFilter = (fieldId: string) => {
    if (editing === fieldId) setEditing(null);
    commit({ ...state, filters: state.filters.filter((filter) => filter.field !== fieldId) });
  };

  const addFilter = (field: FilterField) => {
    commit({ ...state, filters: [...state.filters, defaultFilterFor(field)] });
    setAddOpen(false);
    setFieldSearch('');
    setEditing(field.id);
  };

  const resultText = count === undefined ? null : countText(t('results'), count);
  const countNode = resultText !== null ? (
    <span className={part('count').className} style={part('count').style} aria-live="polite">
      {resultText}
    </span>
  ) : null;
  const showActive = active || Boolean(sorts?.length);
  const activeText = state.filters.length ? countText(t('active'), state.filters.length) : null;
  const activeCount = activeText ? (
    <span className={part('count').className} style={part('count').style}>{activeText}</span>
  ) : null;
  const controlTexts = {
    ...texts,
    value: t('value'),
    from: t('from'),
    to: t('to'),
    operator: t('operator'),
    edit: t('edit'),
    remove: t('remove')
  };

  const quickFilterNodes = quickFilters?.length ? (
    <div className={part('quick-filters').className} style={part('quick-filters').style}>
      {quickFilters.map((quick) => (
        <Chip
          key={quick.label}
          label={quick.label}
          size="sm"
          selected={sameState(state, quick.state)}
          onSelect={(next) =>
            applyState(next ? cloneState(quick.state) : EMPTY_STATE)
          }
        />
      ))}
    </div>
  ) : null;

  const presetsMenu = presets?.length ? (
    <Popover
      open={presetsOpen}
      onOpenChange={setPresetsOpen}
      placement="bottom-start"
      trigger={
        <Button variant="ghost" size="sm" aria-label={t('presets')}>
          {t('presets')}
        </Button>
      }
    >
      <div className="fkc-filter-bar__field-menu" role="menu" aria-label={t('presets')}>
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            role="menuitem"
            className="fkc-filter-bar__field-menu-item"
            onClick={() => {
              setPresetsOpen(false);
              applyState(preset.state);
            }}
          >
            {preset.name}
          </button>
        ))}
      </div>
    </Popover>
  ) : null;

  const root = part('root', {
    className: variant === 'panel' ? 'fkc-filter-bar--panel' : undefined,
    style: colorStyle('filter-bar', color, background)
  });

  return (
    <div
      {...rest}
      ref={rootRef}
      className={root.className}
      style={root.style}
      data-fkc-variant={variant}
      data-fkc-active={active ? 'true' : undefined}
      role="group"
      aria-label={ariaLabel ?? t('fields')}
    >
      {variant === 'panel' ? (
        <>
          {quickFilterNodes}
          <Suspense fallback={null}>
            <FilterPanel
              fields={fields}
              state={state}
              onCommit={commit}
              applyOnChange={applyOnChange}
              defaultCollapsed={defaultCollapsed}
              t={t}
              activeCount={activeCount}
              presets={presetsMenu}
              resultText={countNode}
            />
          </Suspense>
        </>
      ) : (
        <>
          <div className="fkc-filter-bar__bar">
          {leading ?? (
            <>
              <div className={part('search').className} style={part('search').style}>
                <Input
                  type="search"
                  size="sm"
                  fullWidth
                  value={search}
                  onChange={setSearch}
                  placeholder={t('search')}
                  aria-label={t('search')}
                  prefix={<Icon name="search" size="sm" />}
                />
              </div>

              {quickFilterNodes}
            </>
          )}

          <div className={part('actions').className} style={part('actions').style}>
            {presetsMenu}

            <Popover
              open={addOpen}
              onOpenChange={(next) => {
                setAddOpen(next);
                if (!next) setFieldSearch('');
              }}
              title={t('fields')}
              placement="bottom-start"
              trigger={
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Icon name="filter" size="sm" />}
                  aria-label={
                    state.filters.length > 0 ? `${t('add')} ${state.filters.length}` : t('add')
                  }
                  title={t('add')}
                  disabled={available.length === 0}
                >
                  <span className="fkc-data-table__btn-label">{t('add')}</span>{' '}
                  {state.filters.length > 0 ? (
                    <span className="fkc-filter-bar__badge">{state.filters.length}</span>
                  ) : null}
                </Button>
              }
            >
              <div className="fkc-filter-bar__field-menu">
                <div className="fkc-filter-bar__field-search">
                  <Input
                    type="search"
                    size="sm"
                    fullWidth
                    value={fieldSearch}
                    onChange={setFieldSearch}
                    placeholder={t('searchFields')}
                    aria-label={t('searchFields')}
                  />
                </div>
                <div className="fkc-filter-bar__field-menu-list" role="menu" aria-label={t('fields')}>
                  {shownFields.length === 0 ? (
                    <p className="fkc-filter-bar__field-menu-empty">{t('noFields')}</p>
                  ) : (
                    shownFields.map((field) => (
                      <button
                        key={field.id}
                        type="button"
                        role="menuitem"
                        className="fkc-filter-bar__field-menu-item"
                        onClick={() => addFilter(field)}
                      >
                        <Icon name="list" size="sm" />
                        <span>{field.label}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </Popover>

            {!showActive ? countNode : null}
            {end}
          </div>
          </div>

          <div className={part('chips').className} style={part('chips').style}>
                {state.filters.map((filter) => {
                  const field = fields.find((candidate) => candidate.id === filter.field);
                  if (!field) return null;
                  return (
                    <FilterChip
                      key={filter.field}
                      field={field}
                      filter={filter}
                      open={editing === filter.field}
                      onOpenChange={(next) => setEditing(next ? filter.field : null)}
                      onChange={updateFilter}
                      onRemove={() => removeFilter(filter.field)}
                      texts={controlTexts}
                      locale={locale}
                    />
                  );
                })}
                {sorts?.map((sort) => (
                  <span key={sort.id} className="fkc-filter-bar__chip" data-fkc-active="true">
                    <span className="fkc-filter-bar__chip-edit">
                      <span className="fkc-filter-bar__chip-label">{sort.label}</span>
                      <Icon name={sort.direction === 'asc' ? 'chevron-up' : 'chevron-down'} size="sm" />
                    </span>
                    <button
                      type="button"
                      className="fkc-filter-bar__chip-remove"
                      aria-label={t('remove')}
                      onClick={() => onSortRemove?.(sort.id)}
                    >
                      <Icon name="x" size="sm" />
                    </button>
                  </span>
                ))}
            {showActive ? (
              <div className="fkc-filter-bar__summary">
                <Button
                  variant="link"
                  size="sm"
                  className="fkc-filter-bar__clear"
                  onClick={() => (onClearAll ? onClearAll() : applyState(EMPTY_STATE))}
                >
                  {t('clearAll')}
                </Button>
                {countNode}
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

FilterBar.displayName = 'FilterBar';

/** Memoised `applyFilters` for components that keep rows and state locally. */
export function useFilteredData<T>(
  rows: T[],
  fields: FilterField[],
  state: FilterState
): T[] {
  return useMemo(() => applyFilters(rows, fields, state), [rows, fields, state]);
}
