'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { Image, type ImageFit, type ImageRadius } from './Image';

export type { ImageIconSize } from './Image';

export interface ImageIconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color' | 'children'> {
  /** URL of a PNG or SVG with a transparent background. */
  src: string;
  /** Alternative name; `''` (or no name at all) makes the icon decorative. */
  alt?: string;
  /** Size token, using the same steps as Icon. */
  size?: 'sm' | 'md' | 'lg';
  /** Tint: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Accessible name; without it the icon is decorative and aria-hidden. */
  label?: string;
  /** Content shown when the icon fails to load. */
  fallback?: ReactNode;
  /** CSS aspect ratio applied to the icon box. */
  ratio?: string;
  /** How the icon fills its box. */
  fit?: ImageFit;
  /** Corner radius token. */
  radius?: ImageRadius;
  /** Extra class names on the root span. */
  className?: string;
}

/** Once per process: a deprecated name in a long list must not flood the console. */
const warned = new Set<string>();

/**
 * @deprecated Use `<Image variant="icon" />` instead. This alias only forwards to
 * Image and will be removed in the next major version.
 */
export const ImageIcon = forwardRef<HTMLSpanElement, ImageIconProps>(function ImageIcon(
  { src, alt, size, color, label, fallback, ratio, fit, radius, className, ...rest },
  ref
) {
  if (process.env.NODE_ENV !== 'production' && !warned.has('ImageIcon')) {
    warned.add('ImageIcon');
    console.warn('[ForgeKC] <ImageIcon> is deprecated; use <Image variant="icon"> instead.');
  }

  return (
    <Image
      ref={ref}
      {...rest}
      variant="icon"
      src={src}
      alt={alt ?? label ?? ''}
      label={label ?? alt}
      fallback={fallback}
      ratio={ratio}
      fit={fit}
      radius={radius}
      size={size}
      color={color}
      className={className}
    />
  );
});

ImageIcon.displayName = 'ImageIcon';
