'use client';

import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Icon } from './Icon';
import { Popover } from './Popover';
import { labelOf } from './DataTable/shared';
import type { DataTableColumn, DataTablePartResolver } from './DataTableEngine';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export interface DataTableColumnMenuTexts {
  columns: string;
  moveLeft: string;
  moveRight: string;
  filter: string;
}

export type DataTableColumnMenuPart =
  | 'column-menu'
  | 'column-menu-row'
  | 'column-name'
  | 'column-filter'
  | 'column-move';

type DataTableColumnMenuPartsProps = PartsProps<DataTableColumnMenuPart>;

export interface DataTableColumnMenuProps<T> extends DataTableColumnMenuPartsProps {
  /** Every column in its current order, including the hidden ones. */
  columns: readonly DataTableColumn<T>[];
  /** Ids of the hidden columns. */
  hidden: readonly string[];
  /** Shows the Move left and Move right buttons. */
  reorder: boolean;
  /** Shows the visibility checkbox of each column. */
  hide: boolean;
  /** Column ids that can be added to the filter bar. */
  filterColumns?: readonly string[];
  /** Adds the column filter and opens its FilterBar chip editor. */
  onFilter?: (columnId: string) => void;
  texts: DataTableColumnMenuTexts;
  onVisibilityChange: (columnId: string, visible: boolean) => void;
  onMove: (columnId: string, direction: 'left' | 'right') => void;
  /** Injected by the public DataTable: the single resolver for all `fkc-data-table` parts. */
  part?: DataTablePartResolver;
}

export function DataTableColumnMenu<T>(inputProps: DataTableColumnMenuProps<T>) {
  const props = useDefaults('DataTableColumnMenu', inputProps);
  const ownPart = useParts<DataTableColumnMenuPart>('data-table', props);
  const {
    columns,
    hidden,
    reorder,
    hide,
    filterColumns,
    onFilter,
    texts,
    onVisibilityChange,
    onMove,
    part: injectedPart,
    // Consumed by useParts; the public DataTable owns the part mapping.
    className,
    style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip
  } = props;
  const part = injectedPart ?? ownPart;
  const root = part('column-menu', { className, style });
  const visibleCount = columns.filter((column) => !hidden.includes(column.id)).length;

  return (
    <Popover
      trigger={
        <Button
          variant="ghost"
          size="sm"
          icon={<Icon name="columns" size="sm" />}
          aria-label={texts.columns}
          title={texts.columns}
        >
          <span className="fkc-data-table__btn-label">{texts.columns}</span>
        </Button>
      }
      title={texts.columns}
      placement="bottom-end"
    >
      <ul className={root.className} style={root.style}>
        {columns.map((column, index) => {
          const name = labelOf(column);
          const visible = !hidden.includes(column.id);
          const lastVisible = visible && visibleCount === 1;
          return (
            <li key={column.id} className={part('column-menu-row').className}>
              {hide ? (
                <Checkbox
                  label={name}
                  checked={visible}
                  disabled={lastVisible}
                  onChange={(checked) => onVisibilityChange(column.id, checked)}
                />
              ) : (
                <span className={part('column-name').className}>{name}</span>
              )}
              {onFilter && filterColumns?.includes(column.id) ? (
                <Button
                  className={part('column-filter').className}
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-label={
                    texts.filter.includes('{name}')
                      ? texts.filter.replace('{name}', name)
                      : `${texts.filter} ${name}`
                  }
                  onClick={() => onFilter(column.id)}
                >
                  <Icon name="filter" size="sm" />
                </Button>
              ) : null}
              {reorder ? (
                <>
                  <Button
                    className={part('column-move').className}
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={texts.moveLeft.replace('{name}', name)}
                    disabled={index === 0}
                    onClick={() => onMove(column.id, 'left')}
                  >
                    <Icon name="chevron-left" size="sm" />
                  </Button>
                  <Button
                    className={part('column-move').className}
                    variant="ghost"
                    size="sm"
                    iconOnly
                    aria-label={texts.moveRight.replace('{name}', name)}
                    disabled={index === columns.length - 1}
                    onClick={() => onMove(column.id, 'right')}
                  >
                    <Icon name="chevron-right" size="sm" />
                  </Button>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Popover>
  );
}

DataTableColumnMenu.displayName = 'DataTableColumnMenu';
