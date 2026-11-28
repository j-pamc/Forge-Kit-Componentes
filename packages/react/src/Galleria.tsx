'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type CSSProperties,
  type HTMLAttributes
} from 'react';
import { Carousel, type CarouselPart, type CarouselSlide } from './Carousel';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export interface GalleriaImage {
  /** Stable id used as the React key. */
  id: string;
  /** Image URL of the large view. */
  src: string;
  /** Alternative text of the image; also the thumbnail button name. */
  alt: string;
  /** Caption shown under the large view. */
  caption?: string;
  /** Thumbnail URL; defaults to `src`. */
  thumbnail?: string;
}

export type GalleriaPart =
  | 'main'
  | 'media'
  | 'caption'
  | 'controls'
  | 'previous'
  | 'next'
  | 'thumbnails'
  | 'thumb'
  | 'thumbnail'
  | 'live';
type GalleriaPartsProps = PartsProps<GalleriaPart>;

export interface GalleriaProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'>,
    GalleriaPartsProps {
  /** Images shown in the gallery. */
  images: GalleriaImage[];
  /** Aspect ratio of the stage, e.g. "4 / 3" (default) or "16 / 9". */
  aspectRatio?: string;
  /** How the large image fills the stage (default 'contain'). */
  fit?: 'contain' | 'cover';
  /** Controlled index of the current image. */
  index?: number;
  /** Initial image index when the component is uncontrolled. */
  defaultIndex?: number;
  /** Called with the new index whenever the current image changes. */
  onChange?: (index: number) => void;
  /** Starts the timer that advances the images (default false). */
  autoPlay?: boolean;
  /** Auto-play delay in milliseconds (default 5000). */
  interval?: number;
  /** Accessible name of the gallery region. */
  label?: string;
  /** Shows the thumbnail strip (default true). */
  showThumbnails?: boolean;
  /** Overrides for the control, announcement, fullscreen and dialog texts. */
  texts?: {
    previous?: string;
    next?: string;
    image?: string;
    close?: string;
    fullscreen?: string;
    pause?: string;
    play?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

const GALLERIA_TEXTS = messagesFor('galleria');
const DEFAULT_ASPECT_RATIO = '4 / 3';
/** Plain numeric ratios only: the value reaches an inline CSS custom property. */
const ASPECT_RATIO = /^\s*\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\s*$/;

/**
 * @deprecated Use `Carousel` with `thumbnails`, `fit` and `fullscreen` instead. This
 * wrapper maps every prop onto Carousel and will be removed in the next major version.
 */
export const Galleria = forwardRef<HTMLElement, GalleriaProps>(function Galleria(inputProps, ref) {
  const props = useDefaults('Galleria', inputProps);
  const part = useParts<GalleriaPart>('galleria', props);
  const {
    images,
    aspectRatio = '4 / 3',
    fit = 'contain',
    index,
    defaultIndex = 0,
    onChange,
    autoPlay = false,
    interval = 5000,
    label,
    showThumbnails = true,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip,
    'aria-label': ariaLabel,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLElement | null>(null);
  useContrastWarning('Galleria', rootRef, color, background, true);
  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref]
  );

  const safeAspectRatio = ASPECT_RATIO.test(aspectRatio) ? aspectRatio : DEFAULT_ASPECT_RATIO;
  const slides: CarouselSlide[] = images.map((image) => ({
    id: image.id,
    image: image.src,
    alt: image.alt,
    caption: image.caption,
    thumbnail: image.thumbnail
  }));

  // Galleria's parts are rendered by Carousel. Forward each part's resolved className/style to
  // the matching Carousel part; Carousel applies them after its own base classes, and drops
  // both sets when `unstyled` is passed down.
  const classNames: Partial<Record<CarouselPart | 'root', string>> = {};
  const styles: Partial<Record<CarouselPart | 'root', CSSProperties>> = {};
  const mapPart = (name: GalleriaPart, target: CarouselPart) => {
    const resolved = part(name);
    if (resolved.className) classNames[target] = resolved.className;
    if (resolved.style) styles[target] = resolved.style;
  };
  mapPart('main', 'track');
  mapPart('media', 'viewport');
  mapPart('caption', 'caption');
  mapPart('controls', 'controls');
  mapPart('previous', 'previous');
  mapPart('next', 'next');
  mapPart('thumbnails', 'thumbnails');
  mapPart('thumb', 'thumb');
  mapPart('thumbnail', 'thumbnail');
  mapPart('live', 'live');

  const root = part('root', { style: colorStyle('galleria', color, background) });

  return withTooltip(
    <Carousel
      {...rest}
      ref={setRootRef}
      className={root.className}
      slides={slides}
      aspectRatio={safeAspectRatio}
      fit={fit}
      index={index}
      defaultIndex={defaultIndex}
      onChange={onChange}
      autoPlay={autoPlay}
      interval={interval}
      thumbnails={showThumbnails}
      fullscreen
      label={ariaLabel ?? label ?? ctxTexts?.['galleria.label'] ?? GALLERIA_TEXTS.label}
      texts={{
        previous: texts?.previous ?? ctxTexts?.['galleria.previous'],
        next: texts?.next ?? ctxTexts?.['galleria.next'],
        image: texts?.image ?? ctxTexts?.['galleria.image'],
        close: texts?.close ?? ctxTexts?.['galleria.close'],
        fullscreen: texts?.fullscreen ?? ctxTexts?.['galleria.fullscreen'],
        pause: texts?.pause ?? ctxTexts?.['galleria.pause'],
        play: texts?.play ?? ctxTexts?.['galleria.play']
      }}
      style={root.style}
      classNames={classNames}
      styles={styles}
      unstyled={unstyled}
    />,
    tooltip
  );
});

Galleria.displayName = 'Galleria';
