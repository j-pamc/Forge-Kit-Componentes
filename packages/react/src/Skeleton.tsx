'use client';

import { useCallback, useRef, type CSSProperties, type Key } from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type SkeletonPreset = 'text' | 'circle' | 'rect' | 'card' | 'list' | 'table-row';
export type SkeletonVariant = 'text' | 'circle' | 'rect';
export type SkeletonPart =
  | 'card'
  | 'list'
  | 'row'
  | 'lines'
  | 'line'
  | 'title'
  | 'media'
  | 'avatar'
  | 'cell';
type SkeletonPartsProps = PartsProps<SkeletonPart>;

export interface SkeletonProps extends SkeletonPartsProps {
  /** Shape/layout to render (default: `text`). One component covers every form. */
  preset?: SkeletonPreset;
  /**
   * @deprecated Use `preset`. Kept so existing callers keep painting the same primitive.
   */
  variant?: SkeletonVariant;
  /** Text lines: per box for `text`, text lines after media/title for `card`, per row for `list`. */
  lines?: number;
  /** Number of rows for `list` and `table-row`. */
  rows?: number;
  /** Number of cells per row for `table-row`. */
  columns?: number;
  /** Show an avatar circle (`list` / `card`). */
  avatar?: boolean;
  /** CSS inline size (use a size token or percentage). */
  width?: string;
  /** CSS block size. */
  height?: string;
  /** CSS border radius. */
  radius?: string;
  /** Shimmer animation (default on; false renders `data-fkc-static`). */
  animated?: boolean;
  /**
   * @deprecated Use `animated`.
   */
  animation?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** A whole, finite, non-negative count; caps the number of painted boxes. */
const boundedCount = (value: number, max: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(0, Math.floor(value))) : 0;

/** `undefined` selects the preset default; anything else is clamped. */
const countOr = (value: number | undefined, fallback: number, max: number): number =>
  value === undefined ? fallback : boundedCount(value, max);

/** Decorative loading placeholder — always aria-hidden (spec section 4.1). */
export function Skeleton(inputProps: SkeletonProps) {
  const props = useDefaults('Skeleton', inputProps);
  const part = useParts<SkeletonPart>('skeleton', props);
  const {
    preset: presetProp,
    variant,
    lines,
    rows,
    columns,
    avatar = false,
    width,
    height,
    radius,
    animated: animatedProp,
    animation,
    color,
    background,
    className: consumerClassName,
    // Consumed by useParts; kept out of the DOM rest props.
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const rootRef = useRef<HTMLElement | null>(null);
  const setRootRef = useCallback((node: HTMLElement | null) => {
    rootRef.current = node;
  }, []);
  useContrastWarning('Skeleton', rootRef, color, background);
  const preset = presetProp ?? variant ?? 'text';
  const animated = animatedProp ?? animation ?? true;
  const staticAttr = animated ? undefined : '';
  const isPrimitive = preset === 'text' || preset === 'circle' || preset === 'rect';
  const colorVars = colorStyle('skeleton', color, background);

  const containerStyle: CSSProperties = { ...colorVars };
  if (width) containerStyle.inlineSize = width;
  if (height) containerStyle.blockSize = height;
  if (radius) containerStyle.borderRadius = radius;
  const rootStyle = { ...containerStyle, ...part('root').style };

  const primitive = (
    key: Key,
    v: SkeletonVariant,
    named: SkeletonPart | undefined,
    extraStyle?: CSSProperties
  ) => {
    const style: CSSProperties = { ...extraStyle, ...colorVars };
    // Sizing props belong to the primitive presets; composites keep their own geometry.
    if (isPrimitive && width) style.inlineSize = width;
    if (isPrimitive && v === 'circle' && width) style.blockSize = width;
    else if (isPrimitive && height) style.blockSize = height;
    if (isPrimitive && radius) style.borderRadius = radius;

    const namedPart = named ? part(named) : undefined;
    const root = part('root', {
      className: namedPart?.className,
      style: { ...namedPart?.style, ...style }
    });

    return (
      <span
        key={key}
        ref={setRootRef}
        className={root.className}
        aria-hidden="true"
        data-fkc-variant={v}
        data-fkc-preset={preset}
        data-fkc-static={staticAttr}
        style={root.style}
      />
    );
  };

  if (preset === 'card') {
    const textLines = countOr(lines, 2, 48);
    const card = part('card', { className: consumerClassName, style: rootStyle });
    return withTooltip(
      <div
        {...rest}
        ref={setRootRef}
        className={card.className}
        style={card.style}
        aria-hidden="true"
        data-fkc-preset="card"
        data-fkc-static={staticAttr}
      >
        {avatar &&
          primitive('avatar', 'circle', 'avatar', {
            inlineSize: 'var(--fkc-size-32)',
            blockSize: 'var(--fkc-size-32)'
          })}
        {primitive('media', 'rect', 'media', { inlineSize: '100%', aspectRatio: '16 / 9' })}
        {primitive('title', 'text', 'title', { inlineSize: '60%' })}
        {Array.from({ length: textLines }, (_, i) =>
          primitive(`line-${i}`, 'text', 'line', { inlineSize: i % 2 === 0 ? '90%' : '72%' })
        )}
      </div>,
      tooltip
    );
  }

  if (preset === 'list') {
    const rowCount = countOr(rows, 4, 100);
    const lineCount = countOr(lines, 2, 50);
    const list = part('list', { className: consumerClassName, style: rootStyle });
    return withTooltip(
      <div
        {...rest}
        ref={setRootRef}
        className={list.className}
        style={list.style}
        aria-hidden="true"
        data-fkc-preset="list"
        data-fkc-static={staticAttr}
      >
        {Array.from({ length: rowCount }, (_, row) => {
          const rowPart = part('row');
          return (
            <div className={rowPart.className} style={rowPart.style} key={row}>
              {avatar &&
                primitive(`avatar-${row}`, 'circle', 'avatar', {
                  inlineSize: 'var(--fkc-size-32)',
                  blockSize: 'var(--fkc-size-32)'
                })}
              <div className={part('lines').className} style={part('lines').style}>
                {Array.from({ length: lineCount }, (_, line) =>
                  primitive(`line-${row}-${line}`, 'text', 'line', {
                    inlineSize: line === 0 ? '80%' : '60%'
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>,
      tooltip
    );
  }

  if (preset === 'table-row') {
    const rowCount = countOr(rows, 3, 100);
    const colCount = countOr(columns, 4, 20);
    // Cells of a row are deliberately uneven, like the data they stand in for.
    const cellWidths = ['85%', '62%', '74%', '48%', '90%', '56%'];
    return (
      <>
        {Array.from({ length: rowCount }, (_, row) => (
          <tr
            key={row}
            ref={setRootRef}
            aria-hidden="true"
            data-fkc-preset="table-row"
            data-fkc-static={staticAttr}
            style={rootStyle}
          >
            {Array.from({ length: colCount }, (_, column) => (
              <td key={column}>
                {primitive(`cell-${row}-${column}`, 'rect', 'cell', {
                  inlineSize: cellWidths[column % cellWidths.length] ?? '70%'
                })}
              </td>
            ))}
          </tr>
        ))}
      </>
    );
  }

  const lineCount = countOr(lines, 1, 50);
  if (lineCount === 0) return null;
  // A primitive preset paints several siblings; there is no single root to annotate with a tip.
  return <>{Array.from({ length: lineCount }, (_, i) => primitive(i, preset, undefined))}</>;
}
Skeleton.displayName = 'Skeleton';

export interface SkeletonCardProps {
  /** Number of skeleton boxes: media + title + (`lines` − 2) text lines. */
  lines?: number;
  className?: string;
}

/**
 * @deprecated Use `<Skeleton preset="card" />`.
 */
export function SkeletonCard({ lines = 3, className }: SkeletonCardProps) {
  const count = boundedCount(lines, 50);
  // A count below one used to paint nothing; keep that contract for old callers.
  if (count === 0) return null;
  return <Skeleton preset="card" lines={Math.max(0, count - 2)} className={className} />;
}
SkeletonCard.displayName = 'SkeletonCard';

export interface SkeletonTableRowProps {
  /** Number of rows. */
  rows?: number;
  /** Number of columns. */
  columns?: number;
}

/**
 * @deprecated Use `<Skeleton preset="table-row" />`.
 */
export function SkeletonTableRow({ rows = 3, columns = 4 }: SkeletonTableRowProps) {
  return <Skeleton preset="table-row" rows={rows} columns={columns} />;
}
SkeletonTableRow.displayName = 'SkeletonTableRow';

export interface SkeletonListProps {
  /** Number of text lines (one per row). */
  lines?: number;
  className?: string;
}

/**
 * @deprecated Use `<Skeleton preset="list" />`.
 */
export function SkeletonList({ lines = 4, className }: SkeletonListProps) {
  return <Skeleton preset="list" rows={boundedCount(lines, 50)} lines={1} className={className} />;
}
SkeletonList.displayName = 'SkeletonList';
