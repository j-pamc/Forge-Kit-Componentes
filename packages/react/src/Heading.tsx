'use client';

import { useRef, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type HeadingPartsProps = PartsProps<'root'>;

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement>, HeadingPartsProps {
  /** Semantic level 1–6 (independent of `size`). */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** Visual size, independent of the semantic level (file 04, A39). */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  children?: ReactNode;
}

export function Heading(inputProps: HeadingProps) {
  const props = useDefaults('Heading', inputProps);
  const part = useParts<'root'>('heading', props);
  const {
    level,
    size,
    color,
    children,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const rootRef = useRef<HTMLElement>(null);
  useContrastWarning('Heading', rootRef, color, undefined);

  // An untyped caller (JSON, CMS) can send 0 or 7: stay inside the six real heading levels.
  const Tag = `h${Math.min(6, Math.max(1, Math.round(Number(level)) || 1))}` as ElementType;
  const root = part('root', { style: colorStyle('heading', color, undefined) });

  return withTooltip(
    <Tag
      {...rest}
      ref={rootRef}
      className={root.className}
      style={root.style}
      data-fkc-size={size}
    >
      {children}
    </Tag>,
    tooltip
  );
}

Heading.displayName = 'Heading';
