'use client';

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { Dialog } from './Dialog';
import { cssColor } from './color-props';
import { safeHref } from './shared/sanitize';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ImageFit = 'cover' | 'contain';
export type ImageRadius = 'none' | 'sm' | 'md' | 'lg';
/** One component for a plain image, a tinted icon and a brand logo. */
export type ImageVariant = 'image' | 'icon' | 'logo';
/** Steps shared with Icon; used by `variant="icon"`. */
export type ImageIconSize = 'sm' | 'md' | 'lg';
/** Height steps; used by `variant="logo"`. */
export type LogoHeight = 'sm' | 'md' | 'lg' | 'xl';

export type ImagePart =
  | 'media'
  | 'img'
  | 'fallback'
  | 'placeholder'
  | 'button'
  | 'zoom'
  | 'probe';
type ImagePartsProps = PartsProps<ImagePart>;

export interface ImageProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
    ImagePartsProps {
  /** Image URL; only http(s), relative and data:image URLs are rendered. */
  src: string;
  /** Alternative text; use '' only when the image is decorative. */
  alt: string;
  /** Which form to render: a plain image (default), an icon or a brand logo. */
  variant?: ImageVariant;
  /** Content shown when the image fails to load; defaults to the alt text, or initials in icon mode. */
  fallback?: ReactNode;
  /** CSS aspect ratio such as `16 / 9`, applied to the box so nothing shifts. */
  ratio?: string;
  /** How the image fills its box. */
  fit?: ImageFit;
  /** Corner radius token. */
  radius?: ImageRadius;
  /** Opens the image larger in a dialog when clicked (image mode only). */
  zoomable?: boolean;
  /** Intrinsic width, kept on the img to avoid layout shift. */
  width?: number;
  /** Intrinsic pixel height, or a height token when `variant="logo"`. */
  height?: number | LogoHeight;
  /** Overrides for the enlarged view texts. */
  texts?: { close?: string; zoom?: string };
  /** Icon mode: size token, using the same steps as Icon. */
  size?: ImageIconSize;
  /** Icon mode: tint (`--my-token`, `var(--my-token)` or any CSS color). */
  color?: string;
  /** Icon mode: accessible name; without `alt` the icon is decorative. */
  label?: string;
  /** Logo mode: logo used in the dark theme; when missing, `src` is used in both. */
  srcDark?: string;
  /** Logo mode: wraps the logo in a link to this URL. */
  href?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('image');

/** Only http(s), relative and data:image URLs are applied (never javascript: URLs). */
function safeImageSrc(src: string): string | undefined {
  const value = src.trim();
  if (!value) return undefined;
  if (/^data:image\/[a-z0-9.+-]+[;,]/.test(value)) return value;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(value)) return undefined;
  return value;
}

const cssUrl = (value: string): string => `url("${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;

/** Up to two initials, used as the default fallback for the icon mode. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? words[0]!.slice(0, 2) : words.slice(0, 2).map((word) => word[0]).join('');
  return letters.toUpperCase();
}

/** Once per variant and source: a bad URL in a long list must not flood the console. */
const warnedSources = new Set<string>();

export const Image = forwardRef<HTMLSpanElement, ImageProps>(function Image(inputProps, ref) {
  const props = useDefaults('Image', inputProps);
  const part = useParts<ImagePart>('image', props);
  const {
    src,
    alt,
    variant = 'image',
    fallback,
    ratio,
    fit = 'cover',
    radius = 'none',
    zoomable = false,
    width,
    height,
    texts,
    size = 'md',
    color,
    label,
    srcDark,
    href,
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
  const [failed, setFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const zoomButtonRef = useRef<HTMLButtonElement>(null);
  const zoomContentRef = useRef<HTMLSpanElement>(null);
  const safeSrc = safeImageSrc(src);
  const safeDarkSrc = srcDark === undefined ? undefined : safeImageSrc(srcDark);
  const closeText = texts?.close ?? ctxTexts?.['image.close'] ?? DEFAULT_TEXTS.close;
  // `alt` is required by the contract; the fallback also keeps untyped callers safe.
  const accessibleAlt = alt ?? '';
  const iconName = label ?? accessibleAlt;
  const componentLabel = variant === 'icon' ? 'ImageIcon' : variant === 'logo' ? 'Logo' : 'Image';

  useEffect(() => {
    setFailed(false);
  }, [src, srcDark, variant]);

  // The enlarged view needs a trigger and a working image: close it when either goes away.
  useEffect(() => {
    if (!zoomable || failed) setZoomed(false);
  }, [zoomable, failed]);

  // Dialog owns the close button; the image's own texts.close names it for this view.
  useEffect(() => {
    const dialog = zoomContentRef.current?.closest('dialog');
    const close = dialog?.querySelector<HTMLButtonElement>('.fkc-dialog__close');
    close?.setAttribute('aria-label', closeText);
  }, [closeText, zoomed]);

  if (!safeSrc || (safeDarkSrc === undefined && srcDark !== undefined)) {
    if (process.env.NODE_ENV !== 'production') {
      const key = `${variant}:${src}`;
      if (!warnedSources.has(key)) {
        warnedSources.add(key);
        console.error(
          `[ForgeKC] <${componentLabel}> invalid src "${src}": only http(s), relative and data:image URLs are allowed.`
        );
      }
    }
    return null;
  }

  const ratioStyle: CSSProperties | undefined = ratio ? { aspectRatio: ratio } : undefined;
  const sharedStyle = ratioStyle;
  const sharedData = {
    'data-fkc-variant': variant,
    'data-fkc-fit': fit,
    'data-fkc-radius': radius,
    'data-fkc-failed': failed ? '' : undefined,
    'data-fkc-ratio': ratio ? '' : undefined
  };

  // Icon mode keeps the mask-based DOM of the old ImageIcon. The visually hidden img
  // carries lazy loading and reports load errors so the icon can show initials/icon fallback.
  if (variant === 'icon') {
    const tint = cssColor(color);
    const root = part('root', {
      className: 'fkc-image-icon',
      style: {
        ...(sharedStyle ?? {}),
        '--fkc-image-icon-src': cssUrl(safeSrc),
        ...(tint ? { '--fkc-image-icon-color': tint } : null)
      } as CSSProperties
    });
    const probe = part('probe', { className: 'fkc-image-icon__probe' });
    const fallbackPart = part('fallback', { className: 'fkc-image-icon__fallback' });
    const named = Boolean(iconName);

    return withTooltip(
      <span
        ref={ref}
        {...rest}
        {...sharedData}
        className={root.className}
        data-fkc-size={size}
        role={named ? 'img' : undefined}
        aria-label={iconName || undefined}
        aria-hidden={named ? undefined : true}
        style={root.style}
      >
        <img
          className={probe.className}
          style={probe.style}
          src={safeSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
        {failed ? (
          <span
            className={fallbackPart.className}
            style={fallbackPart.style}
            aria-hidden={named ? undefined : true}
          >
            {fallback ?? initialsOf(iconName)}
          </span>
        ) : null}
      </span>,
      tooltip
    );
  }

  // Logo mode keeps the two themed images and the optional link of the old Logo,
  // with the shared fallback, ratio, fit and radius applied to the same root.
  if (variant === 'logo') {
    const logoHeight: LogoHeight = typeof height === 'string' ? height : 'md';
    const intrinsicHeight = typeof height === 'number' ? height : undefined;
    const root = part('root', { className: 'fkc-logo', style: sharedStyle });
    const fallbackPart = part('fallback', { className: 'fkc-logo__fallback' });
    const placeholder = part('placeholder');
    const light = part('img', { className: 'fkc-logo__img fkc-logo__light' });
    const dark = part('img', { className: 'fkc-logo__img fkc-logo__dark' });
    const named = Boolean(accessibleAlt);
    const images = failed ? (
      <span
        className={fallbackPart.className}
        style={fallbackPart.style}
        role={named ? 'img' : undefined}
        aria-label={accessibleAlt || undefined}
        aria-hidden={named ? undefined : true}
      >
        {fallback ?? <span className={placeholder.className} style={placeholder.style}>{accessibleAlt}</span>}
      </span>
    ) : (
      <>
        <img
          className={light.className}
          style={light.style}
          src={safeSrc}
          alt={accessibleAlt}
          width={width}
          height={intrinsicHeight}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
        {safeDarkSrc ? (
          <img
            className={dark.className}
            style={dark.style}
            src={safeDarkSrc}
            alt={accessibleAlt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
          />
        ) : null}
      </>
    );

    return withTooltip(
      <span
        ref={ref}
        {...rest}
        {...sharedData}
        className={root.className}
        data-fkc-height={logoHeight}
        style={root.style}
      >
        {href && safeHref(href) ? (
          <a
            className={unstyled ? undefined : 'fkc-logo__link'}
            href={safeHref(href)}
            aria-label={accessibleAlt || undefined}
          >
            {images}
          </a>
        ) : (
          images
        )}
      </span>,
      tooltip
    );
  }

  const zoomText = texts?.zoom ?? ctxTexts?.['image.zoom'] ?? DEFAULT_TEXTS.zoom;
  const zoomLabel = accessibleAlt ? `${zoomText} ${accessibleAlt}` : zoomText;
  const root = part('root');
  const media = part('media', { style: ratioStyle });
  const img = part('img');
  const fallbackPart = part('fallback');
  const placeholder = part('placeholder');
  const button = part('button');
  const zoom = part('zoom');
  const zoomImg = part('img', { className: 'fkc-image__zoom-img' });

  const content = failed ? (
    <span
      className={fallbackPart.className}
      style={fallbackPart.style}
      role={accessibleAlt ? 'img' : undefined}
      aria-label={accessibleAlt || undefined}
      aria-hidden={accessibleAlt ? undefined : true}
    >
      {fallback ?? <span className={placeholder.className} style={placeholder.style}>{accessibleAlt}</span>}
    </span>
  ) : (
    <img
      className={img.className}
      style={img.style}
      src={safeSrc}
      alt={accessibleAlt}
      width={width}
      height={height as number | undefined}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );

  const mediaNode = (
    <span className={media.className} style={media.style}>
      {content}
    </span>
  );

  return (
    <>
      {withTooltip(
        <span
          ref={ref}
          {...rest}
          {...sharedData}
          className={root.className}
          style={root.style}
        >
          {zoomable && !failed ? (
            <button
              ref={zoomButtonRef}
              type="button"
              className={button.className}
              style={button.style}
              aria-label={zoomLabel}
              aria-haspopup="dialog"
              onClick={() => setZoomed(true)}
            >
              {mediaNode}
            </button>
          ) : (
            mediaNode
          )}
        </span>,
        tooltip
      )}
      {zoomable ? (
        <Dialog
          open={zoomed}
          onOpenChange={setZoomed}
          size="lg"
          aria-label={accessibleAlt || zoomLabel}
          returnFocus={zoomButtonRef}
          className={unstyled ? undefined : 'fkc-image__dialog'}
        >
          <span className={zoom.className} style={zoom.style} ref={zoomContentRef}>
            <img
              className={zoomImg.className}
              style={zoomImg.style}
              src={safeSrc}
              alt={accessibleAlt}
              width={width}
              height={height as number | undefined}
            />
          </span>
        </Dialog>
      ) : null}
    </>
  );
});

Image.displayName = 'Image';
