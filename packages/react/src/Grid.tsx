'use client';

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react';
import { GAP_TOKEN, isResponsive, responsiveVars, type Responsive, type StackGap } from './Stack';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type GridPartsProps = PartsProps<'root'>;

export interface GridProps extends HTMLAttributes<HTMLElement>, GridPartsProps {
  /** Element to render. */
  as?: ElementType;
  /** Number of columns (minimum 1); accepts `{ base, sm, md, lg }` overrides. */
  columns?: Responsive<number>;
  /** Gap token; accepts `{ base, sm, md, lg }` overrides. */
  gap?: Responsive<StackGap>;
}

/** The 12-column container that owns the container-query context. */
export const Grid = forwardRef<HTMLElement, GridProps>(function Grid(inputProps, ref) {
  const props = useDefaults('Grid', inputProps);
  const part = useParts<'root'>('grid', props);
  const {
    as: Tag = 'div',
    columns = 12,
    gap = 'md',
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const responsive = isResponsive(columns) || isResponsive(gap);
  const gridStyle: CSSProperties = isResponsive(columns)
    ? responsiveVars('grid-columns', columns, (value) =>
        String(Math.min(12, Math.max(1, Math.round(value) || 1)))
      )
    : ({ '--fkc-grid-columns': String(Math.min(12, Math.max(1, Math.round(columns) || 1))) } as CSSProperties);
  const root = part('root', {
    style: { ...gridStyle, ...responsiveVars('grid-gap', gap, (value) => GAP_TOKEN[value]) }
  });

  return withTooltip(
    <Tag
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-gap={!isResponsive(gap) ? gap : undefined}
      data-fkc-responsive={responsive ? '' : undefined}
    />,
    tooltip
  );
});

Grid.displayName = 'Grid';
