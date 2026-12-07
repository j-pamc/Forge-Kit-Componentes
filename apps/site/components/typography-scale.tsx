'use client';

import { useEffect, useRef, useState } from 'react';
import RouterLink from 'next/link';
import { Code, Heading, Kbd, Link, Text, type TextProps } from '@forgekc/react';

/** One sentence at every step of the scale, so the sizes can be compared directly. */
const SAMPLE = 'The quick brown fox jumps over the lazy dog.';

const TEXT_TOKENS = [
  { name: 'xs', token: '--fkc-text-xs' },
  { name: 'sm', token: '--fkc-text-sm' },
  { name: 'md', token: '--fkc-text-md' },
  { name: 'lg', token: '--fkc-text-lg' },
  { name: 'xl', token: '--fkc-text-xl' },
  { name: '2xl', token: '--fkc-text-2xl' },
  { name: '3xl', token: '--fkc-text-3xl' },
  { name: '4xl', token: '--fkc-text-4xl' }
] as const;

/** The default size of each heading level. Levels are shown visually, not as page headings. */
const HEADING_TOKENS = [
  { name: 'h1', token: '--fkc-text-4xl' },
  { name: 'h2', token: '--fkc-text-3xl' },
  { name: 'h3', token: '--fkc-text-2xl' },
  { name: 'h4', token: '--fkc-text-xl' },
  { name: 'h5', token: '--fkc-text-lg' },
  { name: 'h6', token: '--fkc-text-md' }
] as const;

/** Text only exposes xs–2xl; the two larger steps inherit their size from the sample row. */
const TEXT_SIZE: Partial<Record<(typeof TEXT_TOKENS)[number]['name'], TextProps['size']>> = {
  xs: 'xs',
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  xl: 'xl',
  '2xl': '2xl'
};

const WEIGHTS = [
  { name: 'Regular', value: '400', token: '--fkc-weight-regular' },
  { name: 'Medium', value: '500', token: '--fkc-weight-medium' },
  { name: 'Semibold', value: '600', token: '--fkc-weight-semibold' },
  { name: 'Bold', value: '700', token: '--fkc-weight-bold' }
] as const;

const COLORS = ['default', 'muted', 'disabled', 'primary', 'success', 'warning', 'danger', 'info'] as const;

interface Measured {
  rem: string;
  px: string;
  leading: string;
  leadingPx: string;
}

const EMPTY: Measured = { rem: '—', px: '—', leading: '—', leadingPx: '—' };

/** Read the real browser values once mounted; keep them in step with theme and font changes. */
function useMeasuredSizes() {
  const nodes = useRef(new Map<string, { element: HTMLElement; token: string }>());
  const [sizes, setSizes] = useState<Record<string, Measured>>({});

  useEffect(() => {
    const read = () => {
      const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const round = (value: number) => String(Math.round(value * 100) / 100);
      const next: Record<string, Measured> = {};
      for (const [key, { element, token }] of nodes.current) {
        const style = getComputedStyle(element);
        const px = Number.parseFloat(style.fontSize);
        const line = Number.parseFloat(style.lineHeight);
        const rem = style.getPropertyValue(token).trim();
        next[key] = {
          rem: rem || `${round(px / root)}rem`,
          px: `${round(px)}px`,
          leading: px > 0 && Number.isFinite(line) ? round(line / px) : '—',
          leadingPx: Number.isFinite(line) ? `${round(line)}px` : '—'
        };
      }
      setSizes(next);
    };

    read();
    window.addEventListener('resize', read);
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
    return () => {
      window.removeEventListener('resize', read);
      observer.disconnect();
    };
  }, []);

  const refFor = (key: string, token: string) => (element: HTMLElement | null) => {
    if (element) nodes.current.set(key, { element, token });
    else nodes.current.delete(key);
  };

  return { sizes, refFor };
}

/** Text sizes, heading defaults, weights, families and colours — all rendered live. */
export function TypographyScale() {
  const { sizes, refFor } = useMeasuredSizes();

  return (
    <div className="site-type">
      <Text className="site-type__note" size="sm" color="muted">
        Every sample follows the current light or dark theme. Sizes and line heights are read from the browser.
      </Text>

      <Heading level={3} className="site-type__title">
        Text sizes
      </Heading>
      <ul className="site-type__rows">
        {TEXT_TOKENS.map(({ name, token }) => {
          const key = `text-${name}`;
          const measured = sizes[key] ?? EMPTY;
          return (
            <li className="site-type__row" key={key}>
              <div
                className="site-type__sample"
                ref={refFor(key, token)}
                style={{ fontSize: `var(${token})` }}
              >
                <Text as="span" size={TEXT_SIZE[name]}>
                  {SAMPLE}
                </Text>
              </div>
              <div className="site-type__meta">
                <code className="site-type__token">{token}</code>
                <span>
                  {measured.rem} / {measured.px}
                </span>
                <span>
                  line-height {measured.leading} ({measured.leadingPx})
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <Heading level={3} className="site-type__title">
        Heading defaults
      </Heading>
      <ul className="site-type__rows">
        {HEADING_TOKENS.map(({ name, token }) => {
          const key = `heading-${name}`;
          const measured = sizes[key] ?? EMPTY;
          return (
            <li className="site-type__row" key={key}>
              <div
                className="site-type__sample site-type__sample--heading"
                ref={refFor(key, token)}
                style={{ fontSize: `var(${token})` }}
              >
                <Heading level={4}>{SAMPLE}</Heading>
              </div>
              <div className="site-type__meta">
                <code className="site-type__token">{token}</code>
                <span>{name}</span>
                <span>
                  {measured.rem} / {measured.px}
                </span>
                <span>
                  line-height {measured.leading} ({measured.leadingPx})
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <Heading level={3} className="site-type__title">
        Weights
      </Heading>
      <ul className="site-type__grid">
        {WEIGHTS.map(({ name, value, token }) => (
          <li className="site-type__tile" key={name}>
            <Text as="span" className={`site-type__weight site-type__weight--${name.toLowerCase()}`}>
              Instrument Sans
            </Text>
            <span className="site-type__caption">
              {name} · {value} · <code className="site-type__token">{token}</code>
            </span>
          </li>
        ))}
      </ul>

      <Heading level={3} className="site-type__title">
        Families
      </Heading>
      <ul className="site-type__grid">
        <li className="site-type__tile">
          <Text as="span" className="site-type__family site-type__family--sans">
            Instrument Sans for the interface
          </Text>
          <span className="site-type__caption">
            <code className="site-type__token">--fkc-font-sans</code>
          </span>
        </li>
        <li className="site-type__tile">
          <Text as="span" className="site-type__family site-type__family--mono">
            Mono for <Code>pnpm build</Code> and <Kbd keys={['Mod', 'K']} />
          </Text>
          <span className="site-type__caption">
            <code className="site-type__token">--fkc-font-mono</code>
          </span>
        </li>
      </ul>

      <Heading level={3} className="site-type__title">
        Text colours
      </Heading>
      <ul className="site-type__grid">
        {COLORS.map((color) => (
          <li className="site-type__tile" key={color}>
            <Text as="span" color={color}>
              {/* Disabled text is below 4.5:1 on purpose: WCAG 1.4.3 exempts inactive controls. */}
              {color === 'disabled' ? 'Inactive controls only' : 'Readable on the surface'}
            </Text>
            <span className="site-type__caption">{color}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Each live example sits directly above the matching TSX on the page. */
export function TypographyCode() {
  return (
    <div className="site-type__preview">
      <Text as="span">
        Run <Code>pnpm build</Code> before the release.
      </Text>
    </div>
  );
}

export function TypographyKbd() {
  return (
    <div className="site-type__preview">
      <Kbd keys={['Mod', 'K']} />
      <Kbd keys={['Mod', 'K']} platform="mac" />
      <Kbd keys={['Shift', 'Enter']} />
    </div>
  );
}

export function TypographyLinks() {
  return (
    <div className="site-type__preview">
      <Link href="#scale">Jump to the scale</Link>
      <Link href="https://example.com" external>
        Example
      </Link>
      <Link href="#scale" asChild>
        <RouterLink href="#scale" className="site-type__nav">
          Projects
        </RouterLink>
      </Link>
    </div>
  );
}
