'use client';

import type { FilterField, FilterValue } from '@forgekc/behaviors';
import type { FilterBarTexts } from '../FilterBar';
import { DatePicker } from '../DatePicker';
import { InputBase as Input } from '../Input/base';
import { MultiSelect } from '../MultiSelect';
import { NumberInput } from '../NumberInput';
import { Select } from '../Select';
import { Switch } from '../Switch';

export interface ValueControlProps {
  field: FilterField;
  filter: FilterValue;
  onChange: (next: FilterValue) => void;
  texts: FilterBarTexts;
  locale?: string;
  /** Visible label; the panel names each control after its field. */
  label?: string;
}

/** The control matching the field type and operator (ranges, multi-select, switch…). */
export function ValueControl({ field, filter, onChange, texts, locale, label }: ValueControlProps) {
  const value = filter.value;
  const valueLabel = label ?? texts.value;

  if (filter.operator === 'empty' || filter.operator === 'not-empty') return null;

  if (field.type === 'select') {
    const options = (field.options ?? []).map((option) => ({
      value: option.value,
      label: option.label
    }));

    if (filter.operator === 'in') {
      return (
        <div className="fkc-filter-bar__value">
          <MultiSelect
            label={valueLabel}
            size="sm"
            fullWidth
            options={options}
            value={Array.isArray(value) ? value.map(String) : []}
            onChange={(next) => onChange({ ...filter, value: next })}
          />
        </div>
      );
    }

    return (
      <div className="fkc-filter-bar__value">
        <Select
          label={valueLabel}
          size="sm"
          fullWidth
          options={options}
          value={value === undefined || value === null ? undefined : String(value)}
          onChange={(next) => onChange({ ...filter, value: next })}
        />
      </div>
    );
  }

  if (field.type === 'number') {
    if (filter.operator === 'between') {
      const range = Array.isArray(value) ? value : [undefined, undefined];
      return (
        <div className="fkc-filter-bar__value fkc-filter-bar__value--range">
          <NumberInput
            label={texts.from}
            size="sm"
            value={typeof range[0] === 'number' ? range[0] : null}
            onChange={(next) => onChange({ ...filter, value: [next, range[1]] })}
          />
          <NumberInput
            label={texts.to}
            size="sm"
            value={typeof range[1] === 'number' ? range[1] : null}
            onChange={(next) => onChange({ ...filter, value: [range[0], next] })}
          />
        </div>
      );
    }

    return (
      <div className="fkc-filter-bar__value">
        <NumberInput
          label={valueLabel}
          size="sm"
          value={typeof value === 'number' ? value : null}
          onChange={(next) => onChange({ ...filter, value: next })}
        />
      </div>
    );
  }

  if (field.type === 'date') {
    if (filter.operator === 'between') {
      const range = Array.isArray(value) ? value : [undefined, undefined];
      return (
        <div className="fkc-filter-bar__value fkc-filter-bar__value--range">
          <DatePicker
            label={texts.from}
            size="sm"
            locale={locale}
            value={typeof range[0] === 'string' ? range[0] : null}
            onChange={(next) => onChange({ ...filter, value: [next, range[1]] })}
          />
          <DatePicker
            label={texts.to}
            size="sm"
            locale={locale}
            value={typeof range[1] === 'string' ? range[1] : null}
            onChange={(next) => onChange({ ...filter, value: [range[0], next] })}
          />
        </div>
      );
    }

    return (
      <div className="fkc-filter-bar__value">
        <DatePicker
          label={valueLabel}
          size="sm"
          locale={locale}
          value={typeof value === 'string' ? value : null}
          onChange={(next) => onChange({ ...filter, value: next })}
        />
      </div>
    );
  }

  if (field.type === 'boolean') {
    return (
      <div className="fkc-filter-bar__value">
        <Switch
          label={valueLabel}
          size="sm"
          checked={Boolean(value)}
          onChange={(checked) => onChange({ ...filter, value: checked })}
        />
      </div>
    );
  }

  return (
    <div className="fkc-filter-bar__value">
      <Input
        label={valueLabel}
        size="sm"
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(next) => onChange({ ...filter, value: next })}
      />
    </div>
  );
}
