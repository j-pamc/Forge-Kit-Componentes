'use client';

import { messagesFor } from '@forgekc/core';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { LiveRegion } from './LiveRegion';
import { Tabs } from './Tabs';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import {
  LANGUAGE_LABELS,
  normalizeLanguage,
  tokenizeLines,
  type CodeLanguage,
  type CodeToken
} from './Code/highlight';
import { colorStyle } from './color-props';

export type CodePart = 'root' | 'header' | 'title' | 'copy' | 'body' | 'line';
type CodePartsProps = PartsProps<CodePart>;

export interface CodeTab {
  /** Stable id; generated from the index when omitted. */
  id?: string;
  /** Tab label, normally the language name (`TSX`, `CSS`). */
  label: ReactNode;
  /** Language of this snippet. Unknown languages render as plain text. */
  language?: CodeLanguage | (string & {});
  /** File name shown in the snippet header; falls back to the language label. */
  title?: string;
  /** Snippet source. `children` is used when this is omitted. */
  code?: string;
  children?: ReactNode;
  /** Shows the Copy button for this snippet. */
  copy?: boolean;
  /** Adds a non-copied gutter with line numbers. */
  lineNumbers?: boolean;
  /** 1-based lines to highlight, for example `[2, 4]`. */
  highlight?: number[];
  /** Wraps long lines instead of scrolling horizontally. */
  wrap?: boolean;
}

export interface CodeTexts {
  copy?: string;
  copied?: string;
}

export interface CodeProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'title'>,
    CodePartsProps {
  /** Renders a full code block (`figure` + `pre`) instead of inline `code`. */
  block?: boolean;
  /** `tsx`/`ts`/`js`/`jsx`, `css`, `html`, `json` or `bash`; unknown values render plain. */
  language?: CodeLanguage | (string & {});
  /** File name shown in the block header. Takes precedence over the language label. */
  title?: string;
  /** Shows the Copy button. */
  copy?: boolean;
  /** Adds a non-copied gutter with line numbers. */
  lineNumbers?: boolean;
  /** 1-based lines to highlight, for example `[2, 4]`. */
  highlight?: number[];
  /** Wraps long lines instead of scrolling horizontally. */
  wrap?: boolean;
  /** Desktop-style window bar for a block: dots, title or language, and Copy. */
  frame?: 'none' | 'window';
  /** Several snippets switched with the library Tabs look. Implies `block`. */
  tabs?: CodeTab[];
  /** Overrides for the Copy and Copied texts. */
  texts?: CodeTexts;
  children?: ReactNode;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('code');

type CodePartFn = (
  part: CodePart | 'root',
  extra?: { className?: string | false | null; style?: CSSProperties }
) => { className: string | undefined; style: CSSProperties | undefined };

interface CodeSurfaceProps {
  source: string;
  language?: string;
  title?: string;
  copy: boolean;
  lineNumbers: boolean;
  highlight?: number[];
  wrap: boolean;
  frame: 'none' | 'window';
  part: CodePartFn;
  copyText: string;
  copiedText: string;
}

/** One snippet: header (title/language + Copy) and the `<pre><code>` body. */
function CodeSurface({
  source,
  language,
  title,
  copy,
  lineNumbers,
  highlight,
  wrap,
  frame,
  part,
  copyText,
  copiedText
}: CodeSurfaceProps) {
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bodyRef = useRef<HTMLDivElement>(null);
  // A body that scrolls must be reachable with the keyboard (WCAG 2.1.1): it joins the tab order
  // only while its content overflows.
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const measure = () =>
      setScrollable(body.scrollWidth > body.clientWidth + 1 || body.scrollHeight > body.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    return () => observer.disconnect();
  }, [source, wrap]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  // Tokenizing lives here, so an inline <Code> never builds a token stream.
  const lines = useMemo(() => tokenizeLines(source, language), [source, language]);
  const highlighted = useMemo(() => new Set(highlight ?? []), [highlight]);

  const normalized = normalizeLanguage(language);
  const label = title || (language ? (normalized ? LANGUAGE_LABELS[normalized] : language) : '');
  const windowFrame = frame === 'window';
  const showHeader = Boolean(label || copy || windowFrame);

  const copySource = async () => {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(source);
    } catch {
      return;
    }
    setCopied(true);
    setAnnouncement(copiedText);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCopied(false);
      setAnnouncement('');
    }, 1500);
  };

  const token = (item: CodeToken, index: number) =>
    item.type === 'plain' ? (
      item.text
    ) : (
      <span key={index} className={`fkc-code__token fkc-code__token--${item.type}`}>
        {item.text}
      </span>
    );

  return (
    <>
      {showHeader ? (
        <div {...part('header', { className: windowFrame ? 'fkc-code__header--window' : undefined })}>
          {windowFrame ? (
            <span className="fkc-code__frame-dots" aria-hidden="true">
              <span className="fkc-code__frame-dot" />
              <span className="fkc-code__frame-dot" />
              <span className="fkc-code__frame-dot" />
            </span>
          ) : null}
          {label ? <span {...part('title')}>{label}</span> : null}
          {copy ? (
            <button
              type="button"
              {...part('copy')}
              aria-label={copied ? copiedText : copyText}
              onClick={() => void copySource()}
            >
              <Icon name={copied ? 'check' : 'copy'} size="sm" />
              <span aria-hidden="true">{copied ? copiedText : copyText}</span>
            </button>
          ) : null}
        </div>
      ) : null}
      <div
        {...part('body')}
        ref={bodyRef}
        tabIndex={scrollable ? 0 : undefined}
        role={scrollable && label ? 'region' : undefined}
        aria-label={scrollable && label ? label : undefined}
        data-fkc-line-numbers={lineNumbers ? '' : undefined}
        data-fkc-wrap={wrap ? '' : undefined}
      >
        <pre className="fkc-code__pre">
          <code className="fkc-code__code">
            {lines.map((line, index) => {
              const isHighlighted = highlighted.has(index + 1);
              return (
                <span
                  key={index}
                  {...part('line')}
                  data-fkc-highlight={isHighlighted ? '' : undefined}
                >
                  {line.map(token)}
                </span>
              );
            })}
          </code>
        </pre>
      </div>
      {copy ? <LiveRegion message={announcement} /> : null}
    </>
  );
}

export function Code(inputProps: CodeProps) {
  const props = useDefaults('Code', inputProps);
  const part = useParts<CodePart>('code', props);
  const { texts: ctxTexts } = useForgeKC();
  const {
    block = false,
    language,
    title,
    copy = false,
    lineNumbers = false,
    highlight,
    wrap = false,
    frame = 'none',
    tabs,
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    children,
    color: _color,
    background: _background,
    ...rest
  } = props;

  const copyText = texts?.copy ?? ctxTexts?.['code.copy'] ?? DEFAULT_TEXTS.copy;
  const copiedText = texts?.copied ?? ctxTexts?.['code.copied'] ?? DEFAULT_TEXTS.copied;
  const source = typeof children === 'string' || typeof children === 'number' ? String(children) : '';
  const isBlock = block || Boolean(tabs);

  if (!isBlock) {
    return (
      <code {...rest} title={title} {...part('root', { style: colorStyle('code', props.color, props.background) })}>
        {children}
      </code>
    );
  }

  return (
    <figure {...rest} {...part('root', { className: 'fkc-code--block', style: colorStyle('code', props.color, props.background) })} data-fkc-block="">
      {tabs && tabs.length > 0 ? (
        <Tabs
          label={title}
          items={tabs.map((tab, index) => ({
            id: tab.id ?? `code-tab-${index}`,
            label: tab.label,
            content: (
              <CodeSurface
                source={
                  tab.code ??
                  (typeof tab.children === 'string' || typeof tab.children === 'number'
                    ? String(tab.children)
                    : '')
                }
                language={tab.language ?? language}
                title={tab.title}
                copy={tab.copy ?? copy}
                lineNumbers={tab.lineNumbers ?? lineNumbers}
                highlight={tab.highlight ?? highlight}
                wrap={tab.wrap ?? wrap}
                frame={frame}
                part={part}
                copyText={copyText}
                copiedText={copiedText}
              />
            )
          }))}
        />
      ) : (
        <CodeSurface
          source={source}
          language={language}
          title={title}
          copy={copy}
          lineNumbers={lineNumbers}
          highlight={highlight}
          wrap={wrap}
          frame={frame}
          part={part}
          copyText={copyText}
          copiedText={copiedText}
        />
      )}
    </figure>
  );
}

Code.displayName = 'Code';
