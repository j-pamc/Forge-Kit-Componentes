/**
 * Spec tests — Carousel (spec/components/Carousel.md; contract: src/Carousel/component.json)
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Carousel } from '../src';

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  if (originalMatchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia
    });
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
  document.documentElement.dir = '';
});

const slides = [
  { id: 'a', content: 'First slide' },
  { id: 'b', content: 'Second slide' },
  { id: 'c', content: 'Third slide' }
];

const stubMatchMedia = (reduce: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduce : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn()
    })
  });
};

const carousel = () => screen.getByRole('region', { name: 'Highlights' });
const slideEls = () => Array.from(document.querySelectorAll<HTMLElement>('.fkc-carousel__slide'));
const currentSlide = () => slideEls().find((slide) => !slide.hasAttribute('inert'))!;
const previous = () => screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement;
const next = () => screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement;
const live = () => document.querySelector('.fkc-carousel__live') as HTMLElement;
const css = () =>
  readFileSync(path.resolve(process.cwd(), '../styles/src/components/carousel.css'), 'utf8');
const rule = (selector: string) => {
  const styles = css();
  const start = styles.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  const block = styles.slice(start);
  return block.slice(0, block.indexOf('}'));
};
const track = () => document.querySelector('.fkc-carousel__track') as HTMLElement;

describe('Carousel — structure (spec behaviour 1)', () => {
  it('section with carousel roledescription and label, group per slide with Slide N of M', () => {
    const { container } = render(<Carousel label="Highlights" slides={slides} />);
    const root = container.querySelector<HTMLElement>('section.fkc-carousel')!;
    expect(root.getAttribute('aria-roledescription')).toBe('carousel');
    expect(root.getAttribute('aria-label')).toBe('Highlights');

    const groups = screen.getAllByRole('group');
    expect(groups).toHaveLength(3);
    groups.forEach((group, position) => {
      expect(group.getAttribute('aria-roledescription')).toBe('slide');
      expect(group.getAttribute('aria-label')).toBe(`Slide ${position + 1} of 3`);
    });
    expect(screen.getByText('First slide')).toBeTruthy();
  });

  it('slides sit in a horizontally scrolling scroll-snap track', () => {
    const { container } = render(<Carousel label="Highlights" slides={slides} />);
    expect(container.querySelector('.fkc-carousel__track .fkc-carousel__slide')).toBeTruthy();
    const stylesheet = css();
    expect(stylesheet).toContain('@layer fkc.components');
    expect(stylesheet).toContain('scroll-snap-type: x mandatory');
    expect(stylesheet).toContain('scroll-snap-align: start');
    expect(stylesheet).toContain('overflow-x: auto');
  });

  it('slide labels can override the default name', () => {
    render(
      <Carousel
        label="Highlights"
        slides={[
          { id: 'a', content: 'A', label: 'Overview' },
          ...slides.slice(1)
        ]}
      />
    );
    expect(screen.getByRole('group', { name: 'Overview' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Slide 2 of 3' })).toBeTruthy();
  });
});

describe('Carousel — controls, keyboard and indicators (spec behaviour 2)', () => {
  it('previous and next are buttons, disabled at the ends unless loop', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    expect(previous().disabled).toBe(true);
    expect(next().disabled).toBe(false);

    fireEvent.click(next());
    expect(currentSlide().textContent).toContain('Second slide');
    fireEvent.click(next());
    expect(currentSlide().textContent).toContain('Third slide');
    expect(next().disabled).toBe(true);

    fireEvent.click(previous());
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('loop keeps both buttons enabled and wraps from the last slide to the first', () => {
    render(<Carousel label="Highlights" slides={slides} defaultIndex={2} loop />);
    expect(previous().disabled).toBe(false);
    expect(next().disabled).toBe(false);
    fireEvent.click(next());
    expect(currentSlide().textContent).toContain('First slide');
    fireEvent.click(previous());
    expect(currentSlide().textContent).toContain('Third slide');
  });

  it('arrow keys change the slide and are mirrored under dir=rtl', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    fireEvent.keyDown(carousel(), { key: 'ArrowRight' });
    expect(currentSlide().textContent).toContain('Second slide');
    fireEvent.keyDown(carousel(), { key: 'ArrowLeft' });
    expect(currentSlide().textContent).toContain('First slide');

    document.documentElement.dir = 'rtl';
    fireEvent.keyDown(carousel(), { key: 'ArrowLeft' });
    expect(currentSlide().textContent).toContain('Second slide');
    fireEvent.keyDown(carousel(), { key: 'ArrowRight' });
    expect(currentSlide().textContent).toContain('First slide');
  });

  it('indicators are buttons marked with aria-current', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    const indicators = () =>
      Array.from(document.querySelectorAll<HTMLButtonElement>('.fkc-carousel__indicator'));
    expect(indicators()).toHaveLength(3);
    expect(indicators()[0]!.getAttribute('aria-current')).toBe('true');
    expect(indicators()[1]!.hasAttribute('aria-current')).toBe(false);

    fireEvent.click(indicators()[2]!);
    expect(indicators()[2]!.getAttribute('aria-current')).toBe('true');
    expect(currentSlide().textContent).toContain('Third slide');
  });

  it('follows manual scrolling of the track', () => {
    const onChange = vi.fn();
    render(<Carousel label="Highlights" slides={slides} onChange={onChange} />);
    const track = document.querySelector('.fkc-carousel__track') as HTMLElement;
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 300 });
    track.scrollLeft = 300;

    fireEvent.scroll(track);

    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(
      document.querySelectorAll('.fkc-carousel__indicator')[1]!.getAttribute('aria-current')
    ).toBe('true');
  });

  it('warns in development when an image slide has no alt', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <Carousel
        label="Photos"
        slides={[{ id: 'p', image: '/p.jpg' } as unknown as (typeof slides)[number]]}
      />
    );
    expect(spy.mock.calls.flat().join(' ')).toContain('without alt');
    spy.mockRestore();
  });

  it('calls onChange with the new index and respects the controlled index', () => {
    const onChange = vi.fn();
    render(<Carousel label="Highlights" slides={slides} index={1} onChange={onChange} />);
    expect(currentSlide().textContent).toContain('Second slide');
    fireEvent.click(previous());
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('hides controls and indicators on request', () => {
    render(
      <Carousel label="Highlights" slides={slides} showControls={false} showIndicators={false} />
    );
    expect(screen.queryByRole('button', { name: 'Previous' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(document.querySelectorAll('.fkc-carousel__indicator')).toHaveLength(0);
  });

  it('texts override the control and slide copy through props and the provider', () => {
    const { unmount } = render(
      <Carousel
        label="Highlights"
        slides={slides}
        autoPlay
        texts={{ previous: 'Anterior', next: 'Seguinte', slide: 'Foto {current} de {total}', pause: 'Pausar' }}
      />
    );
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seguinte' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Foto 1 de 3' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'carousel.next': 'Depois', 'carousel.slide': 'Diapositivo {current}/{total}' }}>
        <Carousel label="Highlights" slides={slides} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Depois' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Diapositivo 1/3' })).toBeTruthy();
  });
});

describe('Carousel — auto-play (spec behaviour 3)', () => {
  it('advances automatically at the interval', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Second slide');
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Third slide');
  });

  it('never starts under prefers-reduced-motion', () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(currentSlide().textContent).toContain('First slide');
  });

  it('pauses on hover and resumes on leave', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    fireEvent.mouseEnter(carousel());
    act(() => vi.advanceTimersByTime(2000));
    expect(currentSlide().textContent).toContain('First slide');
    fireEvent.mouseLeave(carousel());
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('pauses while focus is inside and resumes when it leaves', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    act(() => next().focus());
    act(() => vi.advanceTimersByTime(2000));
    expect(currentSlide().textContent).toContain('First slide');
    act(() => next().blur());
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('pauses while the page is hidden', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    const descriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    try {
      render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden'
      });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      act(() => vi.advanceTimersByTime(2000));
      expect(currentSlide().textContent).toContain('First slide');

      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'visible'
      });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      act(() => vi.advanceTimersByTime(1000));
      expect(currentSlide().textContent).toContain('Second slide');
    } finally {
      if (descriptor) Object.defineProperty(document, 'visibilityState', descriptor);
    }
  });

  it('shows a pause/play button whenever autoPlay is on and stops while paused', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    render(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(currentSlide().textContent).toContain('First slide');

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('live region is polite when not auto-playing and off while auto-playing', () => {
    const { unmount } = render(<Carousel label="Highlights" slides={slides} />);
    expect(live().getAttribute('aria-live')).toBe('polite');
    unmount();

    stubMatchMedia(false);
    render(<Carousel label="Highlights" slides={slides} autoPlay />);
    expect(live().getAttribute('aria-live')).toBe('off');
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(live().getAttribute('aria-live')).toBe('polite');
  });
});

describe('Carousel — assistive technology exposure (spec behaviour 4)', () => {
  it('only the current slide is exposed, the others are inert', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    expect(slideEls()[0]!.hasAttribute('inert')).toBe(false);
    expect(slideEls()[1]!.hasAttribute('inert')).toBe(true);
    expect(slideEls()[2]!.hasAttribute('inert')).toBe(true);

    fireEvent.click(next());
    expect(slideEls()[0]!.hasAttribute('inert')).toBe(true);
    expect(slideEls()[1]!.hasAttribute('inert')).toBe(false);
  });
});

describe('Carousel — containment (spec behaviour 5)', () => {
  it('never exceeds its container width and fills it inside a flex parent', () => {
    const stylesheet = css();
    expect(stylesheet).toMatch(/\.fkc-carousel\s*\{[^}]*inline-size:\s*100%/);
    expect(stylesheet).toMatch(/\.fkc-carousel\s*\{[^}]*max-inline-size:\s*100%/);
    expect(stylesheet).toMatch(/\.fkc-carousel\s*\{[^}]*min-inline-size:\s*0/);
    expect(stylesheet).toMatch(/\.fkc-carousel__track\s*\{[^}]*max-inline-size:\s*100%/);
    expect(stylesheet).toMatch(/\.fkc-carousel__track\s*\{[^}]*min-inline-size:\s*0/);
  });
});

describe('Carousel track keyboard access', () => {
  it('the scrollable track is focusable so keyboard users can scroll it (axe scrollable-region-focusable)', () => {
    const { container } = render(<Carousel label="Demo" slides={[{ id: 'a', content: 'A' }, { id: 'b', content: 'B' }]} />);
    expect(container.querySelector('.fkc-carousel__track')!.getAttribute('tabindex')).toBe('0');
  });
});

describe('Carousel — the caller keeps the region name', () => {
  it('an aria-label passed through the remaining attributes wins over the registry fallback', () => {
    const { container } = render(<Carousel aria-label="Weekly deals" slides={slides} />);
    expect(container.querySelector('section.fkc-carousel')!.getAttribute('aria-label')).toBe(
      'Weekly deals'
    );
  });

  it('an aria-label wins over label and label wins over the fallback', () => {
    const { container, unmount } = render(
      <Carousel aria-label="Weekly deals" label="Highlights" slides={slides} />
    );
    expect(container.querySelector('section.fkc-carousel')!.getAttribute('aria-label')).toBe(
      'Weekly deals'
    );
    unmount();

    const second = render(<Carousel label="Highlights" slides={slides} />);
    expect(second.container.querySelector('section.fkc-carousel')!.getAttribute('aria-label')).toBe(
      'Highlights'
    );
    second.unmount();

    const third = render(<Carousel slides={slides} />);
    expect(third.container.querySelector('section.fkc-carousel')!.getAttribute('aria-label')).toBe(
      'Carousel'
    );
  });
});

describe('Carousel — motion uses a translated track (T1270)', () => {
  const stubScroll = () => {
    const original = HTMLElement.prototype.scrollIntoView;
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    return {
      scroll,
      restore: () => {
        if (original) HTMLElement.prototype.scrollIntoView = original;
        else Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    };
  };

  it('never scrolls the changed slide into view', () => {
    const { scroll, restore } = stubScroll();
    try {
      stubMatchMedia(false);
      render(<Carousel label="Highlights" slides={slides} />);
      fireEvent.click(next());
      expect(currentSlide().textContent).toContain('Second slide');
      expect(scroll).not.toHaveBeenCalled();
      expect(carousel().style.getPropertyValue('--fkc-carousel-index')).toBe('1');
    } finally {
      restore();
    }
  });

  it('translates the track with tokens and stops animating under reduced motion', () => {
    const block = rule('.fkc-carousel__track');
    expect(block).toContain(
      'translate: calc((var(--fkc-carousel-drag, 0) - var(--fkc-carousel-index, 0)) * 100%) 0;'
    );
    expect(block).toContain(
      'transition: translate var(--fkc-duration-normal) var(--fkc-ease-standard);'
    );
    const styles = css();
    const reduced = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced.slice(0, reduced.indexOf('}'))).toContain('transition: none;');
  });
});

describe('Carousel — auto-play state', () => {
  it('starts playing again when autoPlay is turned off and back on', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    const { rerender } = render(
      <Carousel label="Highlights" slides={slides} autoPlay interval={1000} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => vi.advanceTimersByTime(2000));
    expect(currentSlide().textContent).toContain('First slide');

    rerender(<Carousel label="Highlights" slides={slides} autoPlay={false} />);
    rerender(<Carousel label="Highlights" slides={slides} autoPlay interval={1000} />);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1000));
    expect(currentSlide().textContent).toContain('Second slide');
  });
});

describe('Carousel — empty and shrinking lists', () => {
  it('renders no slide count and no tab stop when there are no slides', () => {
    render(<Carousel label="Empty" slides={[]} />);
    expect(live().textContent).toBe('');
    expect(track().getAttribute('tabindex')).toBeNull();
    expect(screen.queryByText(/Slide 1 of 0/)).toBeNull();
  });

  it('clamps the stored index when the list shrinks, so a later list opens on it', () => {
    const { rerender } = render(<Carousel label="Highlights" slides={slides} defaultIndex={2} />);
    expect(currentSlide().textContent).toContain('Third slide');

    rerender(<Carousel label="Highlights" slides={slides.slice(0, 1)} />);
    expect(currentSlide().textContent).toContain('First slide');

    rerender(<Carousel label="Highlights" slides={slides} />);
    expect(currentSlide().textContent).toContain('First slide');
    expect(live().textContent).toBe('Slide 1 of 3');
  });
});

describe('Carousel — visual and layout fixes', () => {
  it('does not clip the control focus ring with overflow on the root', () => {
    expect(rule('.fkc-carousel')).not.toContain('overflow');
  });

  it('draws a focus ring for the focusable track inside the scroll box', () => {
    expect(css()).toContain('.fkc-carousel__track:focus-visible');
    expect(rule('.fkc-carousel__track:focus-visible')).toContain(
      'outline: var(--fkc-stroke-2) solid var(--fkc-color-focus);'
    );
    expect(rule('.fkc-carousel__track:focus-visible')).toContain(
      'outline-offset: calc(-1 * var(--fkc-stroke-2));'
    );
  });

  it('hides the live region with tokens instead of raw lengths', () => {
    const block = rule('.fkc-carousel__live');
    expect(block).toContain('inline-size: var(--fkc-stroke-1);');
    expect(block).toContain('block-size: var(--fkc-stroke-1);');
    expect(block).toContain('margin: calc(var(--fkc-stroke-1) * -1);');
    expect(block).not.toMatch(/\d+(\.\d+)?px/);
  });

  it('constrains embedded media to the slide', () => {
    const block = rule('.fkc-carousel__slide :where(img, video)');
    expect(block).toContain('max-inline-size: 100%;');
    expect(block).toContain('block-size: auto;');
  });

  it('keeps the indicator dot visible in forced-colors mode', () => {
    const styles = css();
    const forced = styles.slice(styles.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-carousel__indicator::before');
    expect(forced).toContain('background: CanvasText;');
    expect(forced).toContain('.fkc-carousel__indicator[aria-current="true"]::before');
    expect(forced).toContain('background: Highlight;');
  });
});

describe('Carousel — slide box, caption and text', () => {
  it('defaults to a 16 / 9 box and accepts a custom ratio', () => {
    const { container, rerender } = render(<Carousel label="Highlights" slides={slides} />);
    const root = container.querySelector<HTMLElement>('section.fkc-carousel')!;
    expect(root.style.getPropertyValue('--fkc-carousel-aspect-ratio')).toBe('16 / 9');
    rerender(<Carousel label="Highlights" aspectRatio="4 / 3" slides={slides} />);
    expect(root.style.getPropertyValue('--fkc-carousel-aspect-ratio')).toBe('4 / 3');
    expect(rule('.fkc-carousel__viewport')).toContain(
      'aspect-ratio: var(--fkc-carousel-aspect-ratio, 16 / 9);'
    );
  });

  it('rejects a ratio that is not a plain pair of numbers', () => {
    const { container } = render(
      <Carousel label="Highlights" aspectRatio="url(evil)" slides={slides} />
    );
    expect(
      container.querySelector<HTMLElement>('section.fkc-carousel')!.style.getPropertyValue(
        '--fkc-carousel-aspect-ratio'
      )
    ).toBe('16 / 9');
  });

  it('renders an optional caption over the gradient scrim', () => {
    render(
      <Carousel
        label="Highlights"
        slides={[{ ...slides[0]!, caption: 'Sunset over the coast' }, ...slides.slice(1)]}
      />
    );
    const captions = document.querySelectorAll('.fkc-carousel__caption');
    expect(captions).toHaveLength(1);
    expect(captions[0]!.textContent).toBe('Sunset over the coast');
    expect(css()).toContain(
      '--_caption-scrim: linear-gradient(to top, rgb(0 0 0 / .55), transparent);'
    );
    expect(rule('.fkc-carousel__caption')).toContain(
      'background: var(--fkc-carousel-caption-scrim, var(--_caption-scrim));'
    );
    expect(rule('.fkc-carousel__caption')).toContain('font-size: var(--fkc-text-sm);');
  });

  it('centres text-only slides and covers the box with embedded media', () => {
    const { container } = render(<Carousel label="Highlights" slides={slides} />);
    expect(container.querySelector('.fkc-carousel__slide .fkc-carousel__content')).toBeTruthy();
    expect(rule('.fkc-carousel__content')).toContain('font-size: var(--fkc-text-lg);');
    expect(rule('.fkc-carousel__content')).toContain('padding: var(--fkc-space-6);');
    expect(rule('.fkc-carousel__content > :where(img, video)')).toContain('object-fit: cover;');
  });
});

describe('Carousel — image slides', () => {
  const imageSlides = [
    {
      id: 'a',
      image: '/samples/mountains.svg',
      alt: 'Mountains at dawn',
      caption: 'Mountains at dawn'
    },
    { id: 'b', image: '/samples/ocean.svg', alt: 'Ocean waves' },
    { id: 'c', image: '/samples/dunes.svg', alt: 'Desert dunes' }
  ];

  it('renders an img with the slide image and alt, and keeps the caption', () => {
    const { container } = render(<Carousel label="Highlights" slides={imageSlides} />);
    const image = screen.getByRole('img', { name: 'Mountains at dawn' });
    expect(image.getAttribute('src')).toBe('/samples/mountains.svg');
    expect(image.getAttribute('alt')).toBe('Mountains at dawn');
    expect(image.getAttribute('decoding')).toBe('async');
    // A direct child of the content box, so the CG1 cover rule applies to it.
    expect(container.querySelector('.fkc-carousel__content > img')).toBe(image);
    expect(document.querySelectorAll('.fkc-carousel__caption')).toHaveLength(1);
    expect(screen.getByText('Mountains at dawn')).toBeTruthy();
  });

  it('loads the current and next images eagerly and the rest lazily', () => {
    render(<Carousel label="Highlights" slides={imageSlides} />);
    expect(screen.getByRole('img', { name: 'Mountains at dawn' }).getAttribute('loading')).toBe(
      'eager'
    );
    expect(screen.getByRole('img', { name: 'Ocean waves' }).getAttribute('loading')).toBe('eager');
    expect(screen.getByRole('img', { name: 'Desert dunes' }).getAttribute('loading')).toBe('lazy');

    fireEvent.click(next());
    expect(screen.getByRole('img', { name: 'Ocean waves' }).getAttribute('loading')).toBe('eager');
    expect(screen.getByRole('img', { name: 'Desert dunes' }).getAttribute('loading')).toBe('eager');
    expect(screen.getByRole('img', { name: 'Mountains at dawn' }).getAttribute('loading')).toBe(
      'lazy'
    );
  });

  it('renders custom content over the image when both are present', () => {
    render(
      <Carousel
        label="Highlights"
        slides={[{ ...imageSlides[0]!, content: <strong>Custom overlay</strong> }]}
      />
    );
    expect(screen.getByRole('img', { name: 'Mountains at dawn' })).toBeTruthy();
    expect(screen.getByText('Custom overlay')).toBeTruthy();
  });
});

describe('Carousel — overlaid controls and pill indicators', () => {
  it('places the controls inside the slide viewport, not in a row below it', () => {
    const { container } = render(<Carousel label="Highlights" slides={slides} />);
    const viewport = container.querySelector('.fkc-carousel__viewport')!;
    expect(viewport.querySelector('.fkc-carousel__track')).toBeTruthy();
    expect(viewport.querySelector('.fkc-carousel__controls')).toBeTruthy();
    expect(rule('.fkc-carousel__controls')).toContain('position: absolute;');
    expect(rule('.fkc-carousel__viewport')).toContain('overflow: hidden;');
    expect(rule('.fkc-carousel__viewport')).toContain(
      'border-radius: var(--fkc-carousel-radius, var(--_radius));'
    );
  });

  it('uses round translucent 40px buttons with a shadow and chevron icons', () => {
    const { container } = render(<Carousel label="Highlights" slides={slides} />);
    expect(
      container.querySelectorAll('.fkc-carousel__previous .fkc-icon, .fkc-carousel__next .fkc-icon')
    ).toHaveLength(2);
    const styles = css();
    expect(styles).toContain('--_control-size: var(--fkc-size-40);');
    expect(styles).toContain(
      '--_control-bg: color-mix(in srgb, var(--fkc-color-surface) 85%, transparent);'
    );
    expect(styles).toContain('box-shadow: var(--fkc-shadow-sm);');
    expect(styles).toContain('border-radius: var(--fkc-radius-full);');
  });

  it('reveals arrows on hover/focus for pointers, always on touch, and hides them at the ends', () => {
    const styles = css();
    expect(styles).toContain('@media (hover: hover) and (pointer: fine)');
    expect(styles).toContain('.fkc-carousel:hover .fkc-carousel__previous:not(:disabled)');
    expect(styles).toContain('.fkc-carousel:focus-within .fkc-carousel__next:not(:disabled)');
    expect(styles).toContain('@media (hover: none)');
    expect(styles).toMatch(/\.fkc-carousel__previous:disabled[\s\S]*?visibility: hidden;/);
    expect(styles).toMatch(
      /opacity: 0;\s*visibility: hidden;\s*transition:[\s\S]*?opacity var\(--fkc-duration-normal\)/
    );
  });

  it('draws the active indicator as a wider pill', () => {
    const styles = css();
    expect(styles).toContain('--_indicator-size: var(--fkc-size-8);');
    expect(styles).toContain('--_indicator-active-size: var(--fkc-size-24);');
    expect(rule('.fkc-carousel__indicator[aria-current="true"]::before')).toContain(
      'inline-size: var(--fkc-carousel-indicator-active-size, var(--_indicator-active-size));'
    );
    expect(rule('.fkc-carousel__indicator::before')).toContain('transition:');
  });
});

describe('Carousel — swipe', () => {
  const swipe = (element: HTMLElement, fromX: number, toX: number, fromY = 0, toY = 0) => {
    fireEvent.pointerDown(element, { pointerId: 1, pointerType: 'touch', clientX: fromX, clientY: fromY });
    fireEvent.pointerMove(element, { pointerId: 1, pointerType: 'touch', clientX: toX, clientY: toY });
    fireEvent.pointerUp(element, { pointerId: 1, pointerType: 'touch', clientX: toX, clientY: toY });
  };

  it('changes slide after a horizontal drag past 15% of the width', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    const element = track();
    element.getBoundingClientRect = () => ({ width: 200 } as DOMRect);
    swipe(element, 150, 110);
    expect(currentSlide().textContent).toContain('Second slide');
    swipe(element, 150, 190);
    expect(currentSlide().textContent).toContain('First slide');
    expect(element.style.getPropertyValue('--fkc-carousel-drag')).toBe('');
  });

  it('changes slide on a quick flick shorter than the drag threshold', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    const element = track();
    element.getBoundingClientRect = () => ({ width: 1000 } as DOMRect);
    swipe(element, 400, 370);
    expect(currentSlide().textContent).toContain('Second slide');
  });

  it('ignores a short drag and keeps vertical gestures native', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    const element = track();
    element.getBoundingClientRect = () => ({ width: 200 } as DOMRect);
    swipe(element, 100, 95);
    expect(currentSlide().textContent).toContain('First slide');
    swipe(element, 100, 60, 0, 80);
    expect(currentSlide().textContent).toContain('First slide');
    expect(rule('.fkc-carousel__track')).toContain('touch-action: pan-y;');
  });

  it('mirrors the swipe direction under dir=rtl', () => {
    document.documentElement.dir = 'rtl';
    render(<Carousel label="Highlights" slides={slides} />);
    const element = track();
    element.getBoundingClientRect = () => ({ width: 200 } as DOMRect);
    swipe(element, 100, 140);
    expect(currentSlide().textContent).toContain('Second slide');
  });
});

describe('Carousel — gallery mode (thumbnails, fit, counter and fullscreen)', () => {
  const gallerySlides = [
    { id: 'a', image: '/samples/mountains.svg', alt: 'Mountains at dawn', caption: 'Mountains at dawn' },
    { id: 'b', image: '/samples/ocean.svg', alt: 'Ocean waves', caption: 'Ocean waves' },
    { id: 'c', image: '/samples/dunes.svg', alt: 'Desert dunes', caption: 'Desert dunes' }
  ];
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const thumbs = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.fkc-carousel__thumbnail'));
  const currentImage = () =>
    document.querySelector<HTMLImageElement>('.fkc-carousel__viewport .fkc-carousel__slide:not([inert]) img');

  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  it('draws a thumbnail strip with a named button and an active ring, and reveals the selection', () => {
    render(<Carousel label="Photos" slides={gallerySlides} thumbnails />);
    expect(thumbs()).toHaveLength(3);
    expect(thumbs()[0]!.getAttribute('aria-label')).toBe('Mountains at dawn');
    expect(thumbs()[0]!.getAttribute('aria-current')).toBe('true');
    expect(thumbs()[0]!.closest('.fkc-carousel__thumb')).toBeTruthy();

    fireEvent.click(thumbs()[2]!);
    expect(thumbs()[2]!.getAttribute('aria-current')).toBe('true');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    expect(currentImage()!.getAttribute('alt')).toBe('Desert dunes');
  });

  it('loads the current and next thumbnails eagerly and the rest lazily', () => {
    render(<Carousel label="Photos" slides={gallerySlides} thumbnails />);
    const imgs = thumbs().map((button) => button.querySelector('img')!);
    expect(imgs.map((img) => img.getAttribute('loading'))).toEqual(['eager', 'eager', 'lazy']);
    fireEvent.click(thumbs()[1]!);
    const changed = thumbs().map((button) => button.querySelector('img')!);
    expect(changed.map((img) => img.getAttribute('loading'))).toEqual(['lazy', 'eager', 'eager']);
  });

  it('shows a caption and a counter under the stage in gallery mode', () => {
    render(<Carousel label="Photos" slides={gallerySlides} thumbnails defaultIndex={1} />);
    expect(document.querySelector('.fkc-carousel__caption-row')!.textContent).toContain('Ocean waves');
    expect(document.querySelector('.fkc-carousel__counter')!.textContent).toBe('2 / 3');
    // The caption lives in the row, not overlaid twice on the slide.
    expect(document.querySelectorAll('.fkc-carousel__caption')).toHaveLength(1);
  });

  it('uses the image template for the live region in gallery mode', () => {
    const { unmount } = render(<Carousel label="Photos" slides={gallerySlides} thumbnails />);
    expect(document.querySelector('.fkc-carousel__live')!.textContent).toBe('Image 1 of 3');
    unmount();
    render(
      <Carousel label="Photos" slides={gallerySlides} thumbnails texts={{ image: 'Foto {current} de {total}' }} />
    );
    expect(document.querySelector('.fkc-carousel__live')!.textContent).toBe('Foto 1 de 3');
  });

  it('exposes the image fit on the viewport and styles both contain and cover', () => {
    const { container, rerender } = render(<Carousel label="Photos" slides={gallerySlides} thumbnails fit="contain" />);
    expect(container.querySelector('.fkc-carousel__viewport')!.getAttribute('data-fkc-fit')).toBe('contain');
    rerender(<Carousel label="Photos" slides={gallerySlides} thumbnails fit="cover" />);
    expect(container.querySelector('.fkc-carousel__viewport')!.getAttribute('data-fkc-fit')).toBe('cover');
    const styles = css();
    expect(styles).toContain('[data-fkc-fit="contain"]');
    expect(styles).toContain('object-fit: contain;');
    expect(styles).toContain('object-fit: cover;');
  });

  it('opens a fullscreen dialog with the same navigation and honours the close and fullscreen texts', () => {
    render(
      <Carousel
        label="Photos"
        slides={gallerySlides}
        fullscreen
        texts={{ close: 'Fechar', fullscreen: 'Ver em ecrã inteiro' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ver em ecrã inteiro' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-fkc-size')).toBe('fullscreen');
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeTruthy();
    const dialogSlides = within(dialog).getAllByRole('group');
    expect(dialogSlides[0]!.hasAttribute('inert')).toBe(false);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(dialogSlides[1]!.hasAttribute('inert')).toBe(false);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(dialog.hasAttribute('open')).toBe(false);
  });

  it('Home and End jump to the first and last slide', () => {
    render(<Carousel label="Highlights" slides={slides} />);
    fireEvent.keyDown(carousel(), { key: 'End' });
    expect(currentSlide().textContent).toContain('Third slide');
    fireEvent.keyDown(carousel(), { key: 'Home' });
    expect(currentSlide().textContent).toContain('First slide');
  });

  it('keeps the root inside its container and aliases the legacy aspect-ratio custom property', () => {
    const { container } = render(<Carousel label="Photos" slides={gallerySlides} thumbnails aspectRatio="4 / 3" />);
    const root = container.querySelector<HTMLElement>('section.fkc-carousel')!;
    expect(root.style.getPropertyValue('--fkc-carousel-aspect-ratio')).toBe('4 / 3');
    expect(root.style.getPropertyValue('--fkc-galleria-aspect-ratio')).toBe('4 / 3');
    expect(rule('.fkc-carousel__thumbnails')).toContain('overflow-x: auto;');
  });
});

describe('Carousel — customization contract', () => {
  it('applies showIndicators from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Carousel: { showIndicators: false } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Carousel label="Highlights" slides={slides} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-carousel__indicators')).toBeNull();
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Carousel label="Highlights" slides={slides} showIndicators />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-carousel__indicators')).toBeTruthy();
  });

  it('puts classNames.track and styles.track on the track part', () => {
    const { container } = render(
      <Carousel
        label="Highlights"
        slides={slides}
        classNames={{ track: 'track-class' }}
        styles={{ track: { opacity: 0.5 } }}
      />
    );
    const trackEl = container.querySelector('.fkc-carousel__track') as HTMLElement;
    expect(trackEl.className).toBe('fkc-carousel__track track-class');
    expect(trackEl.style.opacity).toBe('0.5');
  });

  it('unstyled removes the fkc-carousel classes but keeps data attributes and ARIA', () => {
    const { container } = render(
      <Carousel unstyled className="app-carousel" label="Highlights" slides={slides} />
    );
    const root = container.querySelector('section') as HTMLElement;
    expect(root.className).toBe('app-carousel');
    expect(root.getAttribute('aria-roledescription')).toBe('carousel');
    expect(root.getAttribute('aria-label')).toBe('Highlights');
    expect(container.querySelector('.fkc-carousel')).toBeNull();
    expect(container.querySelector('.fkc-carousel__track')).toBeNull();
    expect(container.querySelector('.fkc-carousel__slide')).toBeNull();
  });

  it('puts style on the root and color/background on the component tokens', () => {
    const { container } = render(
      <Carousel
        label="Highlights"
        slides={slides}
        style={{ marginTop: 4 }}
        color="--brand-ink"
        background="#0b5fff"
      />
    );
    const root = container.querySelector('section.fkc-carousel') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-carousel-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-carousel-bg')).toBe('#0b5fff');
  });
});
