'use client';

import type { ComponentType, CSSProperties } from 'react';
import { icons, type IconDefinition, type IconName } from '@forgekc/core';
import { resolveIconName } from '@forgekc/core/icons';
import { colorStyle, cssColor } from './color-props';
import { useForgeKC } from './context';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

/** An icon component from any library (e.g. lucide-react), rendered inside the icon wrapper. */
export type IconComponent = ComponentType<{
  className?: string;
  width?: number | string;
  height?: number | string;
  'aria-hidden'?: boolean;
  strokeWidth?: number;
}>;

type IconPartsProps = PartsProps<'root'>;

export interface IconProps extends IconPartsProps {
  /** Icon from the core set, or one registered with `ForgeKCProvider icons`. */
  name: IconName | (string & {});
  /** Size token. */
  size?: 'sm' | 'md' | 'lg';
  /** Stroke width of the drawing. */
  strokeWidth?: number;
  /** Accessible name; without it the icon is decorative (spec rule 1). */
  label?: string;
  /** Flips horizontally under [dir="rtl"] (spec rule 4). */
  directional?: boolean;
  /** Colour: token name (`--x`), `var(--x)` or any CSS colour. */
  color?: string;
}

const warnedNames = new Set<string>();

/** Pixel values of the --fkc-icon-sm/md/lg tokens, used only as SVG attributes. */
const ICON_PX = { sm: 16, md: 20, lg: 24 } as const;

function isIconComponent(entry: IconDefinition | IconComponent): entry is IconComponent {
  return (
    typeof entry === 'function' ||
    (typeof entry === 'object' && entry !== null && '$$typeof' in entry)
  );
}

export function Icon(inputProps: IconProps) {
  const props = useDefaults('Icon', inputProps);
  const part = useParts<'root'>('icon', props);
  const {
    name,
    size = 'md',
    strokeWidth = 1.75,
    label,
    directional = false,
    color,
    tooltip,
    // Consumed by useParts; kept out of the DOM props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled
  } = props;
  const { icons: extra } = useForgeKC();
  const canonical = resolveIconName(String(name));
  const definition =
    extra?.[name] ??
    extra?.[canonical] ??
    (icons as Record<string, IconDefinition | undefined>)[canonical];
  if (!definition) {
    // Once per name: a bad name inside a long list must not flood the console on every render.
    if (process.env.NODE_ENV !== 'production' && !warnedNames.has(String(name))) {
      warnedNames.add(String(name));
      console.error(`[ForgeKC] <Icon> unknown name "${String(name)}".`);
    }
    return null;
  }

  const root = part('root', {
    className: directional ? 'fkc-icon--directional' : undefined,
    style: colorStyle('icon', color, undefined)
  });
  // Keep the historical inline `color` for callers that read the attribute directly, while
  // also feeding the component token so CSS can pick the colour up.
  const tint = cssColor(color);
  const mergedStyle = { ...root.style, ...(tint ? { color: tint } : null) } as CSSProperties;

  if (isIconComponent(definition)) {
    const Entry = definition;
    return withTooltip(
      <span
        className={root.className}
        data-fkc-size={size}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        style={mergedStyle}
      >
        <Entry width="100%" height="100%" aria-hidden strokeWidth={strokeWidth} />
      </span>,
      tooltip
    );
  }

  return withTooltip(
    <svg
      className={root.className}
      data-fkc-size={size}
      // Fallback size for an icon nested in another SVG (diagrams), where the CSS size tokens do
      // not apply; in HTML the --fkc-icon-* tokens win over these attributes.
      width={ICON_PX[size]}
      height={ICON_PX[size]}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      style={mergedStyle}
    >
      <path
        d={definition.d}
        fill={definition.fill ? 'currentColor' : undefined}
        stroke={definition.fill ? 'none' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>,
    tooltip
  );
}

Icon.displayName = 'Icon';
