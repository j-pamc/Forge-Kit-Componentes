'use client';

import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type Ref,
  type SVGProps
} from 'react';
import { messagesFor } from '@forgekc/core';
import { Charts, type ChartsProps } from './Charts';
import { finite } from './Charts/data';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

const DEFAULT_TEXTS = messagesFor('charts');
const DEFAULT_MAX_POINTS = 120;

export type SparklineType = 'line' | 'area' | 'bar';

export type SparklinePart = 'line' | 'area' | 'bar' | 'zero' | 'end' | 'empty';
type SparklinePartsProps = PartsProps<SparklinePart>;

const SPARKLINE_PARTS: readonly SparklinePart[] = ['line', 'area', 'bar', 'zero', 'end', 'empty'];

export interface SparklineProps
  extends Omit<SVGProps<SVGSVGElement>, 'values'>,
    SparklinePartsProps {
  /** The series to draw; values that are not finite numbers are ignored. */
  values: number[];
  /** What the series represents; the accessible name starts with it. */
  label: string;
  /** Chart family. */
  type?: SparklineType;
  /** View width in pixels. */
  width?: number;
  /** View height in pixels. */
  height?: number;
  /** Formats every number in the accessible name. */
  formatValue?: (value: number) => string;
  /** Maximum number of points drawn; the name still describes the full series. */
  maxPoints?: number;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/**
 * @deprecated Use `Charts` with `compact` instead. This wrapper maps every prop
 * onto the compact Charts mode and will be removed in the next major version.
 */
export const Sparkline = forwardRef<SVGSVGElement, SparklineProps>(function Sparkline(
  inputProps,
  ref
) {
  const props = useDefaults('Sparkline', inputProps);
  const part = useParts<SparklinePart>('sparkline', props);
  const {
    values,
    label,
    type = 'line',
    width = 120,
    height = 32,
    formatValue,
    maxPoints = 120,
    color,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const warnedMaxPoints = useRef(false);
  const rootRef = useRef<HTMLElement | null>(null);
  useContrastWarning('Sparkline', rootRef, color, undefined);
  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node as unknown as SVGSVGElement);
      else if (ref) (ref as { current: SVGSVGElement | null }).current = node as unknown as SVGSVGElement;
    },
    [ref]
  );

  const resolvedMaxPoints =
    Number.isInteger(maxPoints) && maxPoints > 0 ? maxPoints : DEFAULT_MAX_POINTS;

  if (
    process.env.NODE_ENV !== 'production' &&
    resolvedMaxPoints !== maxPoints &&
    !warnedMaxPoints.current
  ) {
    warnedMaxPoints.current = true;
    console.error(
      `[ForgeKC] <Sparkline> maxPoints must be a positive integer; got ${String(maxPoints)}. Ignoring it.`
    );
  }

  const root = part('root', { style: colorStyle('sparkline', color, undefined) });

  const partClassNames: Partial<Record<SparklinePart, string>> = {};
  const partStyles: Partial<Record<SparklinePart, CSSProperties>> = {};
  for (const name of SPARKLINE_PARTS) {
    const resolved = part(name);
    if (resolved.className) partClassNames[name] = resolved.className;
    if (resolved.style) partStyles[name] = resolved.style;
  }

  // The compact view is rendered by Charts. Its marks keep their own base classes, so mirror the
  // resolved part props onto them as well — this keeps the customization contract intact until
  // Charts consumes `classNames`/`styles` itself. `classList.add` and style assignment are
  // idempotent, so a future conformant Charts needs no change here.
  useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    if (unstyled) node.classList.remove('fkc-sparkline');
    for (const name of SPARKLINE_PARTS) {
      const resolved = part(name);
      node.querySelectorAll(`.fkc-sparkline__${name}`).forEach((element) => {
        const partEl = element as HTMLElement;
        if (unstyled) partEl.classList.remove(`fkc-sparkline__${name}`);
        if (resolved.className) {
          for (const token of resolved.className.split(/\s+/).filter(Boolean)) {
            partEl.classList.add(token);
          }
        }
        if (resolved.style) Object.assign(partEl.style, resolved.style);
      });
    }
  }, [part, unstyled]);

  // The compact chart renders its empty text on a bare span. Render it here so the
  // root keeps className, style and rest in the empty state just like in the svg state.
  if (!values.some((value) => finite(value) !== null)) {
    const emptyText = ctxTexts?.['charts.empty'] ?? DEFAULT_TEXTS.empty;
    const empty = part('empty');
    return withTooltip(
      <span
        {...(rest as unknown as HTMLAttributes<HTMLSpanElement>)}
        ref={setRootRef as unknown as Ref<HTMLSpanElement>}
        className={[root.className, empty.className].filter(Boolean).join(' ') || undefined}
        style={root.style}
      >
        {emptyText}
      </span>,
      tooltip
    );
  }

  const chartExtras = {
    classNames: partClassNames,
    styles: partStyles,
    unstyled
  } as unknown as Partial<ChartsProps>;

  return withTooltip(
    <Charts
      compact
      type={type}
      data={values.map((value, index) => ({ index, value }))}
      x="index"
      y="value"
      title={label}
      width={width}
      height={height}
      formatValue={formatValue}
      maxPoints={resolvedMaxPoints}
      className={root.className}
      style={root.style}
      ref={setRootRef as unknown as Ref<HTMLElement | SVGSVGElement>}
      {...(rest as unknown as HTMLAttributes<HTMLElement>)}
      {...chartExtras}
    />,
    tooltip
  );
});

Sparkline.displayName = 'Sparkline';
