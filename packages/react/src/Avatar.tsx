'use client';

import {
  forwardRef,
  useCallback,
  useId,
  useRef,
  Children,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { colorStyle, contrastRatio, cssColor, parseColor, useContrastWarning } from './color-props';
import { Image } from './Image';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type AvatarSize = 'sm' | 'md' | 'lg';
export type AvatarShape = 'circle' | 'square';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

/** Real parts of the component, from the `fkc-avatar__*` classes it renders. */
export type AvatarPart = 'img' | 'fallback' | 'status';
type AvatarPartsProps = PartsProps<AvatarPart>;

/** Any HTML props not listed below land on the root element. */
export interface AvatarProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
    AvatarPartsProps {
  src?: string;
  alt?: string;
  /** Generates the fallback initials. */
  name?: string;
  /** Diameter token. */
  size?: AvatarSize;
  /** `circle` or `square`. */
  shape?: AvatarShape;
  status?: AvatarStatus;
  /** Text color, feeding `--fkc-avatar-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-avatar-bg`. */
  background?: string;
  /** Per-part class names: root, img, fallback and status. */
  classNames?: Partial<Record<AvatarPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<AvatarPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
  children?: ReactNode;
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLSpanElement> {
  /** Maximum number of visible avatars; the rest become a +N chip. */
  max?: number;
  texts?: { more?: string };
  children?: ReactNode;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_STATUS: Record<AvatarStatus, string> = messagesFor('avatar.status');

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = [words[0]?.[0], words[1]?.[0]].filter(Boolean) as string[];
  return letters.join('').toUpperCase() || '?';
}

/** Light-theme chart palette, used when CSS custom properties cannot be read (SSR/jsdom). */
const CHART_LIGHT = [
  '#E66D0A',
  '#3F6C8F',
  '#7A8B3A',
  '#8A4F7D',
  '#C9A23A',
  '#2F8F83',
  '#B5475A',
  '#6B625B'
] as const;

/** Stable 32-bit string hash: the same name always lands on the same chart token. */
function hashName(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function resolvedChartColor(index: number): string {
  if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(`--fkc-chart-${index}`)
      .trim();
    if (value) return value;
  }
  return CHART_LIGHT[index - 1] ?? CHART_LIGHT[0];
}

/** Black or white, whichever reaches the higher contrast against the chart surface. */
function readableForeground(background: string): string {
  const parsed = parseColor(background);
  if (!parsed) return 'var(--fkc-color-text)';
  const black = { r: 0, g: 0, b: 0, a: 1 };
  const white = { r: 255, g: 255, b: 255, a: 1 };
  return contrastRatio(white, parsed) >= contrastRatio(black, parsed) ? '#ffffff' : '#000000';
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(inputProps, ref) {
  const props = useDefaults('Avatar', inputProps);
  const part = useParts<AvatarPart>('avatar', props);
  const {
    src,
    alt,
    name,
    size = 'md',
    shape = 'circle',
    status,
    color,
    background,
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
  const statusId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  useContrastWarning('Avatar', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLSpanElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const label = alt ?? name;
  const decorative = alt === '';

  if (process.env.NODE_ENV !== 'production' && alt === undefined && !name) {
    console.error('[ForgeKC] <Avatar> missing alt. Add alt or name.');
  }

  const showImg = Boolean(src);
  const statusText = status
    ? (ctxTexts?.[`avatar.status.${status}`] ?? DEFAULT_STATUS[status])
    : undefined;

  const toneIndex = (hashName(name ?? label ?? '') % 8) + 1;
  const chartBackground = `var(--fkc-chart-${toneIndex})`;
  const resolvedBackground =
    background !== undefined ? (cssColor(background) ?? background) : resolvedChartColor(toneIndex);
  const foreground =
    color !== undefined ? cssColor(color) : readableForeground(resolvedBackground);
  const avatarStyle: CSSProperties = {
    ...(colorStyle('avatar', color, background) ?? {}),
    ...(background !== undefined ? {} : { '--fkc-avatar-bg': chartBackground }),
    ...(color !== undefined ? {} : { '--fkc-avatar-fg': foreground })
  } as CSSProperties;

  return withTooltip(
    <span
      {...rest}
      {...part('root', { style: avatarStyle })}
      ref={setRootRef}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label || undefined}
      aria-hidden={decorative || undefined}
      aria-describedby={status ? statusId : undefined}
      data-fkc-size={size}
      data-fkc-shape={shape}
      data-fkc-status={status}
      data-fkc-tone={toneIndex}
    >
      {showImg ? (
        <Image
          {...part('img')}
          src={src!}
          alt=""
          fallback={<span {...part('fallback')}>{initials(label ?? '')}</span>}
        />
      ) : (
        <span {...part('fallback')}>{initials(label ?? '')}</span>
      )}
      {status ? (
        <>
          <span {...part('status')} aria-hidden="true" />
          <span className={unstyled ? undefined : 'fkc-visually-hidden'} id={statusId}>
            {statusText}
          </span>
        </>
      ) : null}
    </span>,
    tooltip
  );
});

Avatar.displayName = 'Avatar';

export const AvatarGroup = forwardRef<HTMLSpanElement, AvatarGroupProps>(function AvatarGroup(
  { max = 3, texts, children, className, ...rest },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const items = Children.toArray(children);
  const limit = Number.isFinite(max) ? Math.max(0, Math.trunc(max)) : 0;
  const visible = items.slice(0, limit);
  const overflow = items.length - visible.length;
  const template = texts?.more ?? ctxTexts?.['avatar.more'] ?? '{count} more';
  const moreText = template.includes('{count}')
    ? template.replace('{count}', String(overflow))
    : `${template} (${overflow})`;

  return (
    <span
      ref={ref}
      {...rest}
      className={['fkc-avatar-group', className].filter(Boolean).join(' ')}
    >
      {visible}
      {overflow > 0 ? (
        <span className="fkc-avatar-group__overflow" role="img" aria-label={moreText}>
          +{overflow}
        </span>
      ) : null}
    </span>
  );
});

AvatarGroup.displayName = 'AvatarGroup';
