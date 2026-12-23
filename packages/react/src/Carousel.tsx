'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type UIEvent as ReactUIEvent
} from 'react';
import { useForgeKC } from './context';
import { useHydrating } from './shared/hydration';
import { ForgeKCProvider } from './provider';
import { Icon } from './Icon';
import { isRtl } from './dir';
import { Dialog } from './Dialog';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

/**
 * A slide carries either an image (with required `alt`) or custom content. Image
 * slides may also layer custom content over the image, and both kinds can show a caption.
 */
export type CarouselSlide = {
  /** Stable id used as the React key. */
  id: string;
  /** Accessible name of the slide, overriding the default Slide N of M. */
  label?: string;
  /** Optional caption overlaid at the bottom of the slide. */
  caption?: ReactNode;
} & (
  | {
      /** Image URL, rendered as a cover image filling the slide. */
      image: string;
      /** Alternative text for the image (required whenever `image` is set). */
      alt: string;
      /** Custom React content rendered over the image. */
      content?: ReactNode;
      /** Thumbnail URL; defaults to `image` when the thumbnail strip is shown. */
      thumbnail?: string;
    }
  | {
      image?: undefined;
      alt?: undefined;
      /** Slide content (text, media or any React node). */
      content: ReactNode;
    }
);

export type CarouselPart =
  | 'viewport'
  | 'track'
  | 'slide'
  | 'content'
  | 'caption'
  | 'controls'
  | 'previous'
  | 'next'
  | 'play'
  | 'fullscreen'
  | 'indicators'
  | 'indicator'
  | 'live'
  | 'thumbnails'
  | 'thumb'
  | 'thumbnail'
  | 'caption-row'
  | 'counter'
  | 'dialog'
  | 'fullscreen-content';
type CarouselPartsProps = PartsProps<CarouselPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root `<section>` receives `className`/`style` and every other DOM prop
 * (`id`, `aria-*`, `data-*`, …); each part accepts `classNames.<part>` and `styles.<part>`.
 */
export interface CarouselProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>,
    CarouselPartsProps {
  /** Slides shown one at a time on the track. */
  slides: CarouselSlide[];
  /** Aspect ratio of the slide box, e.g. "16 / 9" (default) or "4 / 3". */
  aspectRatio?: string;
  /** Controlled index of the current slide. */
  index?: number;
  /** Initial slide index when the component is uncontrolled. */
  defaultIndex?: number;
  /** Called with the new index whenever the slide changes. */
  onChange?: (index: number) => void;
  /** Starts the timer that advances the slides (default false). */
  autoPlay?: boolean;
  /** Auto-play delay in milliseconds (default 5000). */
  interval?: number;
  /** Wraps from the last slide to the first and back (default false). */
  loop?: boolean;
  /** Shows the previous and next buttons (default true). */
  showControls?: boolean;
  /** Shows the indicator buttons (default true). */
  showIndicators?: boolean;
  /** Shows a thumbnail strip with the active slide ringed (default false). */
  thumbnails?: boolean;
  /** How an image fills the slide box (default 'cover'); 'contain' keeps the whole picture visible. */
  fit?: 'contain' | 'cover';
  /** Shows a button that opens the slides in a fullscreen dialog (default false). */
  fullscreen?: boolean;
  /** Accessible name of the carousel region. */
  label?: string;
  /** Overrides for the control, slide and play/pause texts. */
  texts?: {
    previous?: string;
    next?: string;
    slide?: string;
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

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('carousel');
const DEFAULT_IMAGE_TEXT = messagesFor('galleria').image;
const DEFAULT_CLOSE_TEXT = messagesFor('dialog').close;
const DEFAULT_FULLSCREEN_TEXT = 'Fullscreen';

const DEFAULT_ASPECT_RATIO = '16 / 9';
/** Plain numeric ratios only: the prop reaches an inline CSS custom property. */
const ASPECT_RATIO = /^\s*\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\s*$/;

/** Reports the current prefers-reduced-motion setting and keeps it in sync. */
function useReducedMotion(): boolean {
  const hydrating = useHydrating();
  const [reduced, setReduced] = useState(() => {
    if (hydrating || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  return reduced;
}

export const Carousel = forwardRef<HTMLElement, CarouselProps>(function Carousel(
  inputProps,
  ref
) {
  const props = useDefaults('Carousel', inputProps);
  const part = useParts<CarouselPart>('carousel', props);
  const {
    slides,
    aspectRatio = DEFAULT_ASPECT_RATIO,
    index,
    defaultIndex = 0,
    onChange,
    autoPlay = false,
    interval = 5000,
    loop = false,
    showControls = true,
    showIndicators = true,
    thumbnails = false,
    fit = 'cover',
    fullscreen = false,
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    'aria-label': ariaLabel,
    onKeyDown,
    onFocus,
    onBlur,
    onMouseEnter,
    onMouseLeave,
    onPointerEnter,
    onPointerLeave,
    ...rest
  } = props;
  const { texts: ctxTexts, icons: ctxIcons, locale: ctxLocale } = useForgeKC();
  const controlled = index !== undefined;
  const gallery = thumbnails || fullscreen;
  const [innerIndex, setInnerIndex] = useState(defaultIndex);
  const rawIndex = controlled ? index : innerIndex;
  const current =
    slides.length === 0 ? 0 : Math.min(Math.max(rawIndex, 0), slides.length - 1);
  const currentSlide = slides[current];

  // The type requires `alt`, but JS/`any` consumers can omit it: never ship an unlabelled image silently.
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    slides.forEach((slide, position) => {
      if (slide.image && !slide.alt) {
        console.error(`[ForgeKC] <Carousel> slide ${position + 1} has an image without alt.`);
      }
    });
  }, [slides]);

  // A shrinking list clamps the shown slide; keep the stored index in step so a
  // list that grows again does not open on a stale slide.
  useEffect(() => {
    setInnerIndex((value) => {
      const clamped = Math.min(Math.max(value, 0), Math.max(slides.length - 1, 0));
      return clamped === value ? value : clamped;
    });
  }, [slides.length]);

  const [playing, setPlaying] = useState(true);

  // A pause is transient: turning auto-play off and on again starts the timer again.
  useEffect(() => {
    if (autoPlay) setPlaying(true);
  }, [autoPlay]);

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pageHidden, setPageHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );
  const reducedMotion = useReducedMotion();

  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  useContrastWarning('Carousel', rootRef, color, background, true);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbnailsRef = useRef<HTMLUListElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef(current);
  const revealRef = useRef(false);
  currentRef.current = current;

  const textOf = (key: Exclude<keyof typeof DEFAULT_TEXTS, 'label'>) =>
    texts?.[key] ?? ctxTexts?.[`carousel.${key}`] ?? DEFAULT_TEXTS[key];

  /* Gallery texts stay available under the Carousel's texts prop; the old galleria.* keys are aliases. */
  const galleryTextOf = (key: 'image' | 'close' | 'fullscreen') => {
    if (key === 'image')
      return texts?.image ?? ctxTexts?.['galleria.image'] ?? DEFAULT_IMAGE_TEXT;
    if (key === 'close')
      return texts?.close ?? ctxTexts?.['dialog.close'] ?? DEFAULT_CLOSE_TEXT;
    return texts?.fullscreen ?? ctxTexts?.['galleria.fullscreen'] ?? DEFAULT_FULLSCREEN_TEXT;
  };

  const slideText = useCallback(
    (position: number) =>
      textOf('slide')
        .replace('{current}', String(position + 1))
        .replace('{total}', String(slides.length)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- textOf only reads texts and ctxTexts
    [texts, ctxTexts, slides.length]
  );

  const imageText = useCallback(
    (position: number) =>
      galleryTextOf('image')
        .replace('{current}', String(position + 1))
        .replace('{total}', String(slides.length)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- galleryTextOf only reads texts and ctxTexts
    [texts, ctxTexts, slides.length]
  );

  const goTo = useCallback(
    (target: number, reveal = false) => {
      const count = slides.length;
      if (count === 0) return;
      const next = loop
        ? ((target % count) + count) % count
        : Math.min(Math.max(target, 0), count - 1);
      // Only an explicit thumbnail or key action reveals the active thumb; auto-play and swipes leave it alone.
      if (reveal && next !== currentRef.current) revealRef.current = true;
      if (!controlled) setInnerIndex(next);
      if (next !== currentRef.current) onChange?.(next);
    },
    [controlled, loop, onChange, slides.length]
  );

  /** Manual/wheel scrolling moves the visible slide; dots and aria-current follow it. */
  const handleTrackScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    const node = event.currentTarget;
    const width = node.clientWidth;
    if (!width) return;
    const next = Math.round(node.scrollLeft / width);
    if (next !== current) goTo(next);
  };

  useEffect(() => {
    if (!revealRef.current) return;
    revealRef.current = false;
    thumbnailsRef.current
      ?.querySelector<HTMLElement>('[aria-current="true"]')
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [current, thumbnails]);

  useEffect(() => {
    const sync = () => setPageHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  // Swipe: lock to one axis so a vertical gesture stays a native scroll.
  // The track is translated from `current`, so no scrollIntoView fights the user (T1270).
  const dragRef = useRef<{
    id: number;
    x: number;
    y: number;
    at: number;
    axis: 'x' | 'y' | null;
  } | null>(null);

  const handleDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp || Date.now(),
      axis: null
    };
  };

  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) drag.axis = 'x';
      else if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) drag.axis = 'y';
    }
    if (drag.axis !== 'x') return;
    const width = event.currentTarget.getBoundingClientRect().width || 1;
    const offset = Math.max(-0.4, Math.min(0.4, (isRtl(event.currentTarget) ? -dx : dx) / width));
    event.currentTarget.style.setProperty('--fkc-carousel-drag', String(offset));
  };

  const handleDragEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
      const drag = dragRef.current;
      dragRef.current = null;
      event.currentTarget.style.removeProperty('--fkc-carousel-drag');
      if (!drag || drag.id !== event.pointerId || cancelled || drag.axis !== 'x') return;
      const dx = event.clientX - drag.x;
      const width = event.currentTarget.getBoundingClientRect().width || 1;
      const elapsed = Math.max((event.timeStamp || Date.now()) - drag.at, 1);
      // A deliberate drag (>15% of the slide) or a quick flick changes the slide.
      if (Math.abs(dx) / width <= 0.15 && !(elapsed < 300 && Math.abs(dx) > 24)) return;
      const direction = Math.sign(dx) * (isRtl(event.currentTarget) ? 1 : -1);
      goTo(currentRef.current + direction);
    },
    [goTo]
  );

  const autoPlaying =
    autoPlay &&
    playing &&
    !hovered &&
    !focused &&
    !pageHidden &&
    !reducedMotion &&
    slides.length > 1 &&
    (loop || current < slides.length - 1);

  useEffect(() => {
    if (!autoPlaying) return;
    const id = window.setInterval(() => goTo(currentRef.current + 1), interval);
    return () => window.clearInterval(id);
  }, [autoPlaying, goTo, interval]);

  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    const rtl = isRtl(event.currentTarget);
    if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(slides.length - 1, true);
    } else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault();
      goTo(current + 1, true);
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault();
      goTo(current - 1, true);
    }
  };

  const handleFocus = (event: ReactFocusEvent<HTMLElement>) => {
    onFocus?.(event);
    setFocused(true);
  };

  const handleBlur = (event: ReactFocusEvent<HTMLElement>) => {
    onBlur?.(event);
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
  };

  const handleMouseEnter = (event: ReactMouseEvent<HTMLElement>) => {
    onMouseEnter?.(event);
    setHovered(true);
  };

  const handleMouseLeave = (event: ReactMouseEvent<HTMLElement>) => {
    onMouseLeave?.(event);
    setHovered(false);
  };

  const handlePointerEnter = (event: ReactPointerEvent<HTMLElement>) => {
    onPointerEnter?.(event);
    setHovered(true);
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLElement>) => {
    onPointerLeave?.(event);
    setHovered(false);
  };

  const previousDisabled = !loop && current <= 0;
  const nextDisabled = !loop && current >= slides.length - 1;
  /* A gallery keeps its navigation visible (disabled at the ends) even with a single slide. */
  const withControls = gallery ? slides.length > 0 : slides.length > 1;
  const aspect = ASPECT_RATIO.test(aspectRatio) ? aspectRatio : DEFAULT_ASPECT_RATIO;
  const root = part('root', {
    className: gallery ? 'fkc-carousel--gallery' : undefined,
    style: colorStyle('carousel', color, background, {
      ['--fkc-carousel-aspect-ratio' as string]: aspect,
      /* Legacy alias: consumers that styled the old gallery custom property keep working. */
      ...(gallery ? { ['--fkc-galleria-aspect-ratio' as string]: aspect } : {}),
      ['--fkc-carousel-index' as string]: current
    } as CSSProperties)
  });

  /* The stage is shared by the inline carousel and the fullscreen dialog. */
  const stage = (inDialog: boolean) => {
    const viewport = part('viewport', {
      className: inDialog ? 'fkc-carousel__viewport--dialog' : undefined
    });
    const track = part('track');
    const slidePart = part('slide');
    const content = part('content');
    const caption = part('caption');
    const controls = part('controls');
    const previousPart = part('previous');
    const nextPart = part('next');
    const playPart = part('play');
    const fullscreenPart = part('fullscreen');

    return (
    <div className={viewport.className} style={viewport.style} data-fkc-fit={fit}>
      <div
        className={track.className}
        style={track.style}
        ref={inDialog ? undefined : trackRef}
        tabIndex={slides.length > 0 ? 0 : undefined}
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={(event) => handleDragEnd(event, false)}
        onPointerCancel={(event) => handleDragEnd(event, true)}
        onScroll={handleTrackScroll}
      >
        {slides.map((slide, position) => (
          <div
            key={slide.id}
            className={slidePart.className}
            style={slidePart.style}
            role="group"
            aria-roledescription="slide"
            aria-label={slide.label ?? (gallery ? imageText(position) : slideText(position))}
            inert={position !== current ? true : undefined}
          >
            <div className={content.className} style={content.style}>
              {slide.image ? (
                <img
                  src={slide.image}
                  alt={slide.alt}
                  loading={position === current || position === current + 1 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                />
              ) : null}
              {slide.content}
            </div>
            {!gallery && slide.caption ? (
              <div className={caption.className} style={caption.style}>{slide.caption}</div>
            ) : null}
          </div>
        ))}
      </div>

      {(showControls && withControls) || autoPlay ? (
        <div className={controls.className} style={controls.style}>
          {showControls && withControls ? (
            <button
              type="button"
              className={previousPart.className}
              style={previousPart.style}
              aria-label={textOf('previous')}
              disabled={previousDisabled}
              onClick={() => goTo(current - 1)}
            >
              <span aria-hidden="true">
                <Icon name="chevron-left" size="sm" directional />
              </span>
            </button>
          ) : null}
          {autoPlay ? (
            <button
              type="button"
              className={playPart.className}
              style={playPart.style}
              aria-label={playing ? textOf('pause') : textOf('play')}
              onClick={() => setPlaying((value) => !value)}
            >
              <span aria-hidden="true">
                <Icon name={playing ? 'pause' : 'play'} size="sm" />
              </span>
            </button>
          ) : null}
          {showControls && withControls ? (
            <button
              type="button"
              className={nextPart.className}
              style={nextPart.style}
              aria-label={textOf('next')}
              disabled={nextDisabled}
              onClick={() => goTo(current + 1)}
            >
              <span aria-hidden="true">
                <Icon name="chevron-right" size="sm" directional />
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {fullscreen && !inDialog && slides.length > 0 ? (
        <button
          ref={fullscreenButtonRef}
          type="button"
          className={fullscreenPart.className}
          style={fullscreenPart.style}
          aria-label={galleryTextOf('fullscreen')}
          aria-haspopup="dialog"
          onClick={() => setFullscreenOpen(true)}
        >
          <span aria-hidden="true">
            <Icon name="maximize" size="sm" />
          </span>
        </button>
      ) : null}
    </div>
    );
  };

  const captionRowParts = {
    row: part('caption-row'),
    caption: part('caption'),
    counter: part('counter')
  };
  const captionRow = gallery && slides.length > 0 ? (
    <div className={captionRowParts.row.className} style={captionRowParts.row.style}>
      {currentSlide?.caption ? (
        <span className={captionRowParts.caption.className} style={captionRowParts.caption.style}>
          {currentSlide.caption}
        </span>
      ) : null}
      <span className={captionRowParts.counter.className} style={captionRowParts.counter.style}>
        {current + 1} / {slides.length}
      </span>
    </div>
  ) : null;

  const indicators = part('indicators');
  const indicator = part('indicator');
  const live = part('live');
  const thumbnailsPart = part('thumbnails');
  const thumbPart = part('thumb');
  const thumbnailPart = part('thumbnail');
  const dialogPart = part('dialog');
  const fullscreenContent = part('fullscreen-content');

  return (
    <section
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      aria-roledescription="carousel"
      aria-label={ariaLabel ?? label ?? ctxTexts?.['carousel.label'] ?? DEFAULT_TEXTS.label}
      tabIndex={gallery && slides.length > 0 ? 0 : undefined}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {stage(false)}
      {captionRow}

      {thumbnails && slides.length > 0 ? (
        <ul
          className={thumbnailsPart.className}
          style={thumbnailsPart.style}
          ref={thumbnailsRef}
        >
          {slides.map((slide, position) => (
            <li key={slide.id} className={thumbPart.className} style={thumbPart.style}>
              <button
                type="button"
                className={thumbnailPart.className}
                style={thumbnailPart.style}
                aria-label={slide.image ? slide.alt : slide.label ?? slideText(position)}
                aria-current={position === current ? 'true' : undefined}
                onClick={() => goTo(position, true)}
              >
                {slide.image ? (
                  <img
                    src={slide.thumbnail ?? slide.image}
                    alt=""
                    loading={position === current || position === current + 1 ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                  />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {showIndicators && !gallery && slides.length > 1 ? (
        <div className={indicators.className} style={indicators.style}>
          {slides.map((slide, position) => (
            <button
              key={slide.id}
              type="button"
              className={indicator.className}
              style={indicator.style}
              aria-label={slide.label ?? slideText(position)}
              aria-current={position === current ? 'true' : undefined}
              onClick={() => goTo(position)}
            />
          ))}
        </div>
      ) : null}

      <span
        className={live.className}
        style={live.style}
        aria-live={autoPlaying ? 'off' : 'polite'}
        aria-atomic="true"
      >
        {slides.length > 0 ? (gallery ? imageText(current) : slideText(current)) : ''}
      </span>

      {fullscreen ? (
        <ForgeKCProvider
          manageTheme={false}
          locale={ctxLocale}
          icons={ctxIcons}
          texts={{ ...ctxTexts, 'dialog.close': galleryTextOf('close') }}
        >
          <Dialog
            open={fullscreenOpen}
            onOpenChange={setFullscreenOpen}
            size="fullscreen"
            title={ariaLabel ?? label ?? ctxTexts?.['carousel.label'] ?? DEFAULT_TEXTS.label}
            returnFocus={fullscreenButtonRef}
            className={dialogPart.className}
            style={dialogPart.style}
          >
            {fullscreenOpen ? (
              <div
                className={fullscreenContent.className}
                style={fullscreenContent.style}
              >
                {stage(true)}
                {captionRow}
              </div>
            ) : null}
          </Dialog>
        </ForgeKCProvider>
      ) : null}
    </section>
  );
});

Carousel.displayName = 'Carousel';
