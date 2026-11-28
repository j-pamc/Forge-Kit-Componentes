'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { FilterField, FilterState, FilterValue } from '@forgekc/behaviors';
import type { FilterBarTexts } from '../FilterBar';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { InputBase as Input } from '../Input/base';

export interface FilterPanelProps {
  fields: FilterField[];
  state: FilterState;
  onCommit: (next: FilterState) => void;
  applyOnChange: boolean;
  defaultCollapsed: boolean;
  t: (key: keyof FilterBarTexts) => string;
  activeCount?: ReactNode;
  presets?: ReactNode;
  resultText?: ReactNode;
}

const EMPTY_STATE: FilterState = { search: '', filters: [] };

/** The traditional form: one labelled control per field, committed on Apply or on every change. */
export default function FilterPanel({
  fields,
  state,
  onCommit,
  applyOnChange,
  defaultCollapsed,
  t,
  activeCount,
  presets,
  resultText
}: FilterPanelProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [formKey, setFormKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const panelId = useId();
  const stateKey = JSON.stringify(state);
  const lastCommit = useRef(stateKey);

  // A change from outside the panel resets the form defaults; its own commits keep focus.
  useEffect(() => {
    if (stateKey === lastCommit.current) return;
    lastCommit.current = stateKey;
    setFormKey((key) => key + 1);
  }, [stateKey]);

  const apply = (next: FilterState) => {
    lastCommit.current = JSON.stringify(next);
    onCommit(next);
  };

  /** The form produces the same FilterState the chips edit. */
  const panelState = (): FilterState => {
    const data = new FormData(formRef.current!);
    const filters: FilterValue[] = [];
    fields.forEach((field) => {
      const values = data.getAll(field.id).map(String);
      if (field.type === 'boolean') {
        if (values[0] === 'on') filters.push({ field: field.id, operator: 'is', value: true });
      } else if (values.length && values[0] !== '') {
        filters.push({
          field: field.id,
          operator: values.length > 1 ? 'in' : field.type === 'text' ? 'contains' : 'is',
          value:
            values.length > 1
              ? values
              : field.type === 'number'
                ? Number(values[0])
                : values[0]
        });
      }
    });
    return { search: String(data.get('search') ?? ''), filters };
  };

  return (
    <>
      <form
        key={formKey}
        ref={formRef}
        className="fkc-filter-bar__panel-form"
        onChange={applyOnChange ? () => apply(panelState()) : undefined}
        onSubmit={(event) => {
          event.preventDefault();
          apply(panelState());
        }}
      >
        <div className="fkc-filter-bar__search">
          <Input
            type="search"
            name="search"
            size="sm"
            fullWidth
            defaultValue={state.search}
            placeholder={t('search')}
            aria-label={t('search')}
            prefix={<Icon name="search" size="sm" />}
          />
        </div>

        <div className="fkc-filter-bar__panel-head">
          <button
            type="button"
            className="fkc-filter-bar__toggle"
            aria-expanded={!collapsed}
            aria-controls={panelId}
            onClick={() => setCollapsed(!collapsed)}
          >
            <Icon name={collapsed ? 'chevron-down' : 'chevron-up'} size="sm" />
            {t('filters').replace('{count}', String(state.filters.length))}
          </button>
          {activeCount}
        </div>

        {collapsed ? null : (
          <div className="fkc-filter-bar__panel" id={panelId}>
            <div className="fkc-filter-bar__grid">
              {fields.map((field) => {
                const filter = state.filters.find((item) => item.field === field.id);
                const value = Array.isArray(filter?.value) ? filter.value[0] : filter?.value;
                return (
                  <label className="fkc-filter-bar__field" key={field.id}>
                    <span>{field.label}</span>
                    {field.type === 'select' ? (
                      <select
                        name={field.id}
                        multiple={filter?.operator === 'in'}
                        defaultValue={
                          filter?.operator === 'in' && Array.isArray(filter.value)
                            ? filter.value.map(String)
                            : value == null
                              ? undefined
                              : String(value)
                        }
                      >
                        <option value="" />
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    ) : field.type === 'boolean' ? (
                      <input type="checkbox" name={field.id} defaultChecked={Boolean(value)} />
                    ) : (
                      <input
                        type={field.type === 'text' ? 'text' : field.type}
                        name={field.id}
                        defaultValue={value == null ? '' : String(value)}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <div className="fkc-filter-bar__panel-actions">
              <Button type="submit" size="sm">{t('apply')}</Button>
              <Button
                type="reset"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFormKey((key) => key + 1);
                  apply(EMPTY_STATE);
                }}
              >
                {t('reset')}
              </Button>
            </div>
          </div>
        )}
      </form>

      <div className="fkc-filter-bar__actions">
        {presets}
        {resultText}
      </div>
    </>
  );
}
