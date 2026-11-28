'use client';

import { useCallback, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { htmlToReact } from './Text/html';
import { markdownToReact } from './Text/markdown';

export type TextColor =
  | 'default'
  | 'muted'
  | 'disabled'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const SEMANTIC_COLORS: readonly TextColor[] = [
  'default',
  'muted',
  'disabled',
  'primary',
  'success',
  'warning',
  'danger',
  'info'
];

type TextPartsProps = PartsProps<'root'>;

export interface TextProps extends HTMLAttributes<HTMLElement>, TextPartsProps {
  /** Font size token. */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Semantic color, or a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: TextColor | string;
  /** Single line with an ellipsis. */
  truncate?: boolean;
  /** Clamp to this many lines with an ellipsis (wins over truncate). */
  lines?: number;
  /** Element to render. */
  as?: 'p' | 'span' | 'div';
  /** Sanitised HTML subset (b, strong, i, em, u, s, del, mark, code, kbd, a, br, sub, sup, small, span). */
  html?: string;
  /** Inline and block Markdown: bold, italic, strike, code, links, lists, tasks, quotes and headings. */
  markdown?: string;
  children?: ReactNode;
}

export function Text(inputProps: TextProps) {
  const props = useDefaults('Text', inputProps);
  const part = useParts<'root'>('text', props);
  const {
    size = 'md',
    color = 'default',
    truncate = false,
    lines,
    as: Tag = 'p',
    html,
    markdown,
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
  const rootRef = useRef<HTMLElement | null>(null);
  const setRootRef = useCallback((node: HTMLElement | null) => {
    rootRef.current = node;
  }, []);
  const hasHtml = html !== undefined;
  const hasMarkdown = markdown !== undefined;

  if (process.env.NODE_ENV !== 'production') {
    if (hasHtml && hasMarkdown) {
      console.warn('[ForgeKC] <Text> received both `html` and `markdown`; `html` wins.');
    }
    if ((hasHtml || hasMarkdown) && children !== undefined && children !== null) {
      console.warn('[ForgeKC] <Text> received `children` alongside `html`/`markdown`; rich content wins.');
    }
  }

  const rich = hasHtml
    ? htmlToReact(html)
    : hasMarkdown
      ? markdownToReact(markdown)
      : undefined;
  const prose = rich?.block ?? false;
  const Element = prose ? 'div' : Tag;
  const content = rich ? rich.nodes : children;

  // The semantic names keep their data attribute and CSS mapping; any other string is a
  // real CSS colour (or a token) and feeds --fkc-text-fg instead.
  const semantic = SEMANTIC_COLORS.includes(color as TextColor) ? (color as TextColor) : undefined;
  const tint = semantic ? undefined : color;
  useContrastWarning('Text', rootRef, tint, undefined);

  // A line count is a whole number: 2.5 reads as 2, and 0, negatives or NaN mean "not set".
  const lineCount = typeof lines === 'number' && Number.isFinite(lines) ? Math.floor(lines) : undefined;
  const clamped = lineCount !== undefined && lineCount > 1;
  const singleLine = clamped ? false : truncate || lineCount === 1;
  const lineStyle: CSSProperties | undefined = clamped
    ? { '--fkc-text-lines': String(lineCount) } as CSSProperties
    : undefined;
  const root = part('root', {
    className: prose ? 'fkc-text--prose' : undefined,
    style: colorStyle('text', tint, undefined, lineStyle)
  });

  return withTooltip(
    <Element
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      data-fkc-size={size}
      data-fkc-color={semantic && semantic !== 'default' ? semantic : undefined}
      data-fkc-truncate={singleLine ? '' : undefined}
      data-fkc-lines={clamped ? String(lineCount) : undefined}
    >
      {content}
    </Element>,
    tooltip
  );
}

Text.displayName = 'Text';
