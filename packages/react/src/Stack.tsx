'use client';

import { forwardRef, type CSSProperties, type ElementType, type HTMLAttributes } from 'react';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

/** A scalar value or its per-breakpoint overrides (base < sm < md < lg). */
export type Responsive<T> = T | { base?: T; sm?: T; md?: T; lg?: T };

export type StackGap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type StackDirection = 'row' | 'column';
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';
export type StackJustify = 'start' | 'center' | 'end' | 'between' | 'around';
type ResponsiveObject<T> = Exclude<Responsive<T>, T>;
type StackPartsProps = PartsProps<'root'>;

export const isResponsive = <T,>(value: Responsive<T> | undefined): value is ResponsiveObject<T> =>
  typeof value === 'object' && value !== null;

export const GAP_TOKEN: Record<StackGap, string> = {
  none: 'var(--fkc-space-0)',
  xs: 'var(--fkc-space-1)',
  sm: 'var(--fkc-space-2)',
  md: 'var(--fkc-space-3)',
  lg: 'var(--fkc-space-4)',
  xl: 'var(--fkc-space-6)'
};

/** Writes the four responsive slots as CSS custom properties for container queries (T1267). */
export function responsiveVars<T>(
  prefix: string,
  value: Responsive<T> | undefined,
  toCss: (item: T) => string
): CSSProperties {
  if (!isResponsive(value)) return {};
  const vars: Record<string, string> = {};
  for (const breakpoint of ['base', 'sm', 'md', 'lg'] as const) {
    const item = value[breakpoint];
    if (item !== undefined) vars[`--fkc-${prefix}-${breakpoint}`] = toCss(item);
  }
  return vars as CSSProperties;
}

export interface StackProps extends HTMLAttributes<HTMLElement>, StackPartsProps {
  /** Element to render. */
  as?: ElementType;
  /** `column` or `row`; accepts `{ base, sm, md, lg }` overrides. */
  direction?: Responsive<StackDirection>;
  /** Gap token; accepts `{ base, sm, md, lg }` overrides. */
  gap?: Responsive<StackGap>;
  /** Cross-axis alignment; accepts `{ base, sm, md, lg }` overrides. */
  align?: Responsive<StackAlign>;
  /** Main-axis distribution. */
  justify?: StackJustify;
  /** Lets items wrap onto new lines. */
  wrap?: boolean;
}

/** One-dimensional flow with token spacing. */
export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(inputProps, ref) {
  const props = useDefaults('Stack', inputProps);
  const part = useParts<'root'>('stack', props);
  const {
    as: Tag = 'div',
    direction = 'column',
    gap = 'md',
    align,
    justify,
    wrap = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const responsive =
    isResponsive(direction) || isResponsive(gap) || (align !== undefined && isResponsive(align));
  const vars = {
    ...responsiveVars('stack-direction', direction, (value) => value),
    ...responsiveVars('stack-gap', gap, (value) => GAP_TOKEN[value]),
    ...responsiveVars('stack-align', align as Responsive<StackAlign> | undefined, (value) => value)
  };
  const root = part('root', { style: vars });

  return withTooltip(
    <Tag
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-direction={!isResponsive(direction) ? direction : undefined}
      data-fkc-gap={!isResponsive(gap) ? gap : undefined}
      data-fkc-align={align !== undefined && !isResponsive(align) ? align : undefined}
      data-fkc-justify={justify}
      data-fkc-wrap={wrap ? '' : undefined}
      data-fkc-responsive={responsive ? '' : undefined}
    />,
    tooltip
  );
});

Stack.displayName = 'Stack';
