'use client';

import { forwardRef, useMemo, type HTMLAttributes, type ReactElement, type ReactNode } from 'react';
import type { FilterField, FilterState } from '@forgekc/behaviors';
import { Tree, type TreeColumn, type TreeColumnAlign, type TreeNode } from './Tree';
import type { FilterBarProps } from './FilterBar';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type TreeTableAlign = TreeColumnAlign;

/** @deprecated Use `TreeColumn` from `Tree` instead. */
export interface TreeTableColumn extends TreeColumn {}

/** @deprecated Use `TreeNode` from `Tree` instead. */
export interface TreeTableRow {
  /** Stable id used by expanded, selected and onSelect. */
  id: string;
  /** Cell content keyed by column id. */
  cells: Record<string, ReactNode>;
  /** Child rows; a row with children is an expandable branch. */
  children?: TreeTableRow[];
}

/** One text filter field per column, for the default `filterBar` composition. */
export const fieldsFromColumns = (columns: TreeTableColumn[]): FilterField[] =>
  columns.map((column) => ({
    id: column.id,
    label: column.header,
    type: 'text' as const,
    get: (row: TreeTableRow) => row.cells[column.id]
  }));

type TreeTablePartsProps = PartsProps<'root'>;

/** @deprecated Use `TreeProps` from `Tree` instead. */
export interface TreeTableProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'onSelect' | 'checked' | 'defaultChecked' | 'selected' | 'onChange'
  >,
    TreeTablePartsProps {
  /** Columns in display order; the first column holds the expand control. */
  columns: TreeTableColumn[];
  /** Root rows of the hierarchy, in display order. */
  rows: TreeTableRow[];
  /** A `<FilterBar fields={…} />` element rendered above the table; cloned with `value`, `onChange` and `count`. */
  filterBar?: ReactElement<FilterBarProps>;
  /** Controlled filter state. */
  filters?: FilterState;
  /** Initial filter state when uncontrolled. */
  defaultFilters?: FilterState;
  /** Called with the complete next filter state on every change. */
  onFiltersChange?: (state: FilterState) => void;
  /** Controlled ids of the expanded branches. */
  expanded?: string[];
  /** Initial expanded branch ids when uncontrolled. */
  defaultExpanded?: string[];
  /** Called with the next expanded ids when a branch opens or closes. */
  onExpandedChange?: (ids: string[]) => void;
  /** Controlled id of the selected row. */
  selected?: string;
  /** Initial selected id when uncontrolled. */
  defaultSelected?: string;
  /** Called with the row id when a row is selected. */
  onSelect?: (id: string) => void;
  /** Accessible name of the tree grid. */
  label?: string;
  /** Visible caption rendered above the column headers. */
  caption?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

const labelOfCell = (value: ReactNode): string =>
  typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';

/**
 * @deprecated Use `<Tree columns={…} nodes={…} />` instead. TreeTable is a thin wrapper that maps
 * `rows` onto Tree nodes and renders the Tree treegrid mode; it will be removed in the next major
 * version.
 */
export const TreeTable = forwardRef<HTMLDivElement, TreeTableProps>(function TreeTable(
  inputProps,
  ref
) {
  const props = useDefaults('TreeTable', inputProps);
  const part = useParts<'root'>('tree-table', props);
  const {
    columns,
    rows,
    filterBar,
    filters,
    defaultFilters,
    onFiltersChange,
    expanded,
    defaultExpanded,
    onExpandedChange,
    selected,
    defaultSelected,
    onSelect,
    label,
    caption,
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
  const nodes = useMemo(() => {
    const firstColumnId = columns[0]?.id;
    const toNode = (row: TreeTableRow): TreeNode => ({
      id: row.id,
      label: firstColumnId ? labelOfCell(row.cells[firstColumnId]) : '',
      cells: row.cells,
      children: row.children?.map(toNode)
    });
    return rows.map(toNode);
  }, [columns, rows]);

  const root = part('root', { style: colorStyle('tree-table', props.color, props.background) });

  return (
    <Tree
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      unstyled={unstyled}
      tooltip={tooltip}
      nodes={nodes}
      columns={columns}
      filterBar={filterBar}
      filters={filters}
      defaultFilters={defaultFilters}
      onFiltersChange={onFiltersChange}
      expanded={expanded}
      defaultExpanded={defaultExpanded}
      onExpandedChange={onExpandedChange}
      selected={selected}
      defaultSelected={defaultSelected}
      onSelect={onSelect}
      label={label}
      caption={caption}
    />
  );
});

TreeTable.displayName = 'TreeTable';
