'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '../Icon';
import type { SelectOption } from './types';

export interface SelectChipItem {
  value: string;
  label: string;
}

export interface SelectChipClasses {
  chip?: string;
  'chip-label'?: string;
  'chip-remove'?: string;
}

interface SelectChipsProps {
  items: SelectChipItem[];
  options: SelectOption[];
  maxVisible: number;
  size: 'sm' | 'md';
  disabled: boolean;
  renderValue?: (option: SelectOption | undefined) => ReactNode;
  classes: SelectChipClasses;
  moreClassName?: string;
  moreStyle?: CSSProperties;
  moreLabel: string;
  removeLabel: string;
  onRemove: (value: string) => void;
}

const classes = (...values: Array<string | undefined>): string | undefined =>
  values.filter(Boolean).join(' ') || undefined;

/**
 * The chip strip of a multiple Select. Kept in its own module so the single choice list does
 * not carry the chip markup and overflow logic unless a consumer renders multiple values.
 */
export function SelectChips({
  items,
  options,
  maxVisible,
  size,
  disabled,
  renderValue,
  classes: aliases,
  moreClassName,
  moreStyle,
  moreLabel,
  removeLabel,
  onRemove
}: SelectChipsProps) {
  const visible = Math.max(1, maxVisible);
  const hidden = Math.max(0, items.length - visible);
  const shown = hidden > 0 ? items.slice(0, visible) : items;

  return (
    <>
      {shown.map((item) => {
        const option =
          options.find((candidate) => candidate.value === item.value) ??
          ({ value: item.value, label: item.label } satisfies SelectOption);
        return (
          <span
            key={item.value}
            className={classes('fkc-chip', 'fkc-select__chip', aliases.chip)}
            data-fkc-variant="filled"
            data-fkc-size={size}
            data-fkc-disabled={disabled ? 'true' : undefined}
          >
            <span
              className={classes(
                'fkc-chip__label',
                'fkc-select__chip-label',
                aliases['chip-label']
              )}
              title={item.label}
            >
              {renderValue ? renderValue(option) : item.label}
            </span>
            <button
              type="button"
              className={classes(
                'fkc-chip__remove',
                'fkc-select__chip-remove',
                aliases['chip-remove']
              )}
              aria-label={`${removeLabel} ${item.label}`}
              disabled={disabled}
              onClick={() => onRemove(item.value)}
            >
              <span aria-hidden="true">
                <Icon name="x" size="sm" />
              </span>
            </button>
          </span>
        );
      })}
      {hidden > 0 ? (
        <span
          className={moreClassName}
          style={moreStyle}
          aria-label={moreLabel.replace('{count}', String(hidden))}
        >
          +{hidden}
        </span>
      ) : null}
    </>
  );
}
