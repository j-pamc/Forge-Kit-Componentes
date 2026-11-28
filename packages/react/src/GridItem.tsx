'use client';

import type { CSSProperties, ElementType, HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type GridItemPartsProps = PartsProps<'root'>;

export interface GridItemProps extends HTMLAttributes<HTMLElement>, GridItemPartsProps {
  /** Element to render. */
  as?: ElementType;
  /** Columns spanned by default (minimum 1). */
  span?: number;
  /** Span in a narrow Grid container. */
  spanSm?: number;
  /** Span in a medium Grid container. */
  spanMd?: number;
  /** Span in a wide Grid container. */
  spanLg?: number;
}

/** A grid child whose span responds to the Grid container width. */
/** Whole number of tracks between 1 and 12: fractions would be rejected by the CSS and a larger span creates implicit tracks. */
const tracks = (value: number) => Math.min(12, Math.max(1, Math.round(value) || 1));

export function GridItem(inputProps: GridItemProps) {
  const props = useDefaults('GridItem', inputProps);
  const part = useParts<'root'>('grid-item', props);
  const {
    as: Tag = 'div',
    span = 1,
    spanSm,
    spanMd,
    spanLg,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const itemVars: CSSProperties & Record<string, number | string> = {
    '--fkc-grid-span': tracks(span)
  };
  if (spanSm !== undefined) itemVars['--fkc-grid-span-sm'] = tracks(spanSm);
  if (spanMd !== undefined) itemVars['--fkc-grid-span-md'] = tracks(spanMd);
  if (spanLg !== undefined) itemVars['--fkc-grid-span-lg'] = tracks(spanLg);
  const root = part('root', { style: itemVars });

  return withTooltip(
    <Tag {...rest} className={root.className} style={root.style} />,
    tooltip
  );
}

GridItem.displayName = 'GridItem';
