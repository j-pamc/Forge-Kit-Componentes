'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { Image, type ImageFit, type ImageRadius } from './Image';

export type { LogoHeight } from './Image';

export interface LogoProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Logo used in the light theme. */
  src: string;
  /** Logo used in the dark theme; when missing, `src` is used in both. */
  srcDark?: string;
  /** Accessible name of the logo, also used as the link name. */
  alt: string;
  /** Height token; the width follows the image aspect ratio. */
  height?: 'sm' | 'md' | 'lg' | 'xl';
  /** When set, the logo is wrapped in a link to this URL. */
  href?: string;
  /** Content shown when the logo fails to load. */
  fallback?: ReactNode;
  /** CSS aspect ratio applied to the logo box. */
  ratio?: string;
  /** How the logo fills its box. */
  fit?: ImageFit;
  /** Corner radius token. */
  radius?: ImageRadius;
  /** Extra class names on the root span. */
  className?: string;
}

/** Once per process: a deprecated name in a long list must not flood the console. */
const warned = new Set<string>();

/**
 * @deprecated Use `<Image variant="logo" />` instead. This alias only forwards to
 * Image and will be removed in the next major version.
 */
export const Logo = forwardRef<HTMLSpanElement, LogoProps>(function Logo(
  { src, srcDark, alt, height, href, fallback, ratio, fit, radius, className, ...rest },
  ref
) {
  if (process.env.NODE_ENV !== 'production' && !warned.has('Logo')) {
    warned.add('Logo');
    console.warn('[ForgeKC] <Logo> is deprecated; use <Image variant="logo"> instead.');
  }

  return (
    <Image
      ref={ref}
      {...rest}
      variant="logo"
      src={src}
      srcDark={srcDark}
      alt={alt}
      height={height}
      href={href}
      fallback={fallback}
      ratio={ratio}
      fit={fit}
      radius={radius}
      className={className}
    />
  );
});

Logo.displayName = 'Logo';
