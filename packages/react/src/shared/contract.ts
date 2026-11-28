'use client';

import {
  cloneElement,
  isValidElement,
  useCallback,
  useMemo,
  type CSSProperties,
  type ReactElement,
  type ReactNode
} from 'react';
import type { Placement } from '@forgekc/behaviors';
import { useForgeKC } from '../context';

/** A tip for any component root: plain content, or the Tooltip options object. */
export type TooltipProp =
  | ReactNode
  | { content: ReactNode; placement?: Placement; delay?: number; disabled?: boolean };

interface TooltipOptions {
  content: ReactNode;
  placement?: Placement;
  delay?: number;
  disabled?: boolean;
}

const isTooltipOptions = (value: TooltipProp): value is TooltipOptions =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  !isValidElement(value) &&
  'content' in value;

/**
 * ReactNode tips live in this small module-level registry: the element carries only an id,
 * so a component with a rich tip still renders no extra React state or wrapper. The ref
 * callback removes the entry when the element unmounts.
 */
const TOOLTIP_DATA = 'data-fkc-tooltip';
const tooltipContent = new Map<string, ReactNode>();
let tooltipSeq = 0;

/** The TooltipLayer reads the rich content registered by `withTooltip`. */
export function tooltipContentFor(id: string): ReactNode | undefined {
  return tooltipContent.get(id);
}

/**
 * Annotates a component root for the shared TooltipLayer instead of wrapping it in Tooltip.
 * An absent, `null`, `false` or disabled tooltip returns the exact same element. Plain text
 * rides on `data-fkc-tooltip` (and a native `title` fallback without a provider); rich content
 * uses `data-fkc-tooltip-id`, backed by the module registry above.
 */
export function withTooltip(
  element: ReactElement,
  tooltip: TooltipProp | undefined
): ReactElement {
  if (tooltip == null || tooltip === false) return element;
  const options = isTooltipOptions(tooltip) ? tooltip : { content: tooltip };
  if (options.disabled) return element;

  const original = (element.props ?? {}) as Record<string, unknown>;
  const content = options.content;
  const attrs: Record<string, unknown> = {
    // React drops undefined attributes, so this covers the default placement and delay.
    [TOOLTIP_DATA + '-placement']: options.placement,
    [TOOLTIP_DATA + '-delay']: options.delay
  };

  if (typeof content === 'string') {
    attrs[TOOLTIP_DATA] = content;
    // Native fallback when no ForgeKCProvider (and so no TooltipLayer) is present. The layer
    // removes it while it owns the hover, so the browser never shows a second tip.
    attrs.title = (original.title as string | undefined) ?? content;
  } else {
    const id = String(++tooltipSeq);
    attrs[TOOLTIP_DATA + '-id'] = id;
    attrs.ref = (node: HTMLElement | null) => {
      if (node) tooltipContent.set(id, content);
      else tooltipContent.delete(id);
      if (typeof original.ref === 'function') original.ref(node);
      else if (original.ref) (original.ref as { current: HTMLElement | null }).current = node;
    };
  }

  return cloneElement(element, attrs);
}

/**
 * The universal customization props every component can accept.
 *
 * `P` is the union of part names declared in the component contract, without `root`.
 */
export interface PartsProps<P extends string> {
  /** Extra class names for the root element. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Per-part class names; `root` targets the root element. */
  classNames?: Partial<Record<P | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<P | 'root', CSSProperties>>;
  /** Drops the `fkc-*` classes while keeping the data attributes and ARIA. */
  unstyled?: boolean;
  /** A tip shown on hover or focus; plain content or `{ content, placement, delay, disabled }`. */
  tooltip?: TooltipProp;
}

/**
 * Props win; a prop left undefined takes the value from
 * `ForgeKCProvider config.components.defaults[name]`.
 */
export function useDefaults<T extends object>(name: string, props: T): T {
  const { config } = useForgeKC();
  const defaults = useMemo(() => {
    const entry = config?.components?.defaults?.[name];
    return entry && typeof entry === 'object' ? entry : undefined;
  }, [config, name]);

  return useMemo(() => {
    if (!defaults) return props;
    const merged: Record<string, unknown> = { ...defaults };
    for (const [key, value] of Object.entries(props)) {
      if (value !== undefined) merged[key] = value;
    }
    return merged as T;
  }, [defaults, props]);
}

/**
 * Returns a function giving className and style for each part: the base class `fkc-<block>` for
 * root and `fkc-<block>__<part>` for parts, plus `classNames[part]`; root also gets `className` and
 * `style`. With `unstyled` the base classes (and library modifier classes) are omitted, while
 * consumer classes are kept. Inline styles merge `extra.style`, then `styles[part]`, then (root only)
 * `style`, so the consumer wins.
 */
export function useParts<P extends string>(
  block: string,
  props: PartsProps<P>
): (
  part: P | 'root',
  extra?: { className?: string | false | null; style?: CSSProperties }
) => { className: string | undefined; style: CSSProperties | undefined } {
  const { className, style, classNames, styles, unstyled } = props;

  return useCallback(
    (part, extra) => {
      const isRoot = part === 'root';
      const classes: string[] = [];

      if (!unstyled) classes.push(isRoot ? `fkc-${block}` : `fkc-${block}__${part}`);
      const named = classNames?.[part];
      if (named) classes.push(named);
      if (isRoot && className) classes.push(className);

      if (extra?.className) {
        for (const token of extra.className.split(/\s+/).filter(Boolean)) {
          // Modifiers such as fkc-button--full belong to the library, not to the consumer.
          if (unstyled && token.startsWith('fkc-')) continue;
          classes.push(token);
        }
      }

      const mergedStyle: CSSProperties = {
        ...extra?.style,
        ...styles?.[part],
        ...(isRoot ? style : undefined)
      };

      return {
        className: classes.length ? classes.join(' ') : undefined,
        style: Object.keys(mergedStyle).length ? mergedStyle : undefined
      };
    },
    [block, unstyled, className, style, classNames, styles]
  );
}
