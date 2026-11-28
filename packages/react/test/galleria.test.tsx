/**
 * Spec tests — Galleria (spec/components/Galleria.md; contract: src/Galleria/component.json)
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Galleria } from '../src';

const images = [
  { id: 'a', src: '/logo.svg', alt: 'Logo light', caption: 'Light logo', thumbnail: '/light.svg' },
  { id: 'b', src: '/logo-dark.svg', alt: 'Logo dark', caption: 'Dark logo', thumbnail: '/dark.svg' },
  { id: 'c', src: '/logo.svg', alt: 'Logo mark', caption: 'Logo mark', thumbnail: '/mark.svg' }
];

const originalScrollIntoView = Element.prototype.scrollIntoView;
const originalMatchMedia = window.matchMedia;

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

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  Element.prototype.scrollIntoView = originalScrollIntoView;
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

describe('Galleria — render and parts', () => {
  it('section region with the image, caption, controls and named thumbnails', () => {
    render(<Galleria label="Photos" images={images} />);
    const region = screen.getByRole('region', { name: 'Photos' });
    expect(region.tagName).toBe('SECTION');
    expect(region.className).toContain('fkc-galleria');
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
    expect(screen.getByText('Light logo')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
  });

  it('thumbnail buttons use the alt as the name and aria-current marks the current one', () => {
    render(<Galleria label="Photos" images={images} />);
    const current = screen.getByRole('button', { name: 'Logo light' });
    expect(current.className).toContain('fkc-carousel__thumbnail');
    expect(current.getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('button', { name: 'Logo dark' }).getAttribute('aria-current')).toBeNull();
    expect(current.closest('.fkc-carousel__thumb')).toBeTruthy();
  });

  it('defaults the region name from the message registry', () => {
    render(<Galleria images={images} />);
    expect(screen.getByRole('region', { name: 'Gallery' })).toBeTruthy();
  });

  it('texts overrides come from the prop and the provider context', () => {
    const { unmount } = render(
      <Galleria label="Photos" images={images} texts={{ previous: 'Back', next: 'Forward' }} />
    );
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Forward' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'galleria.previous': 'From provider' }}>
        <Galleria label="Photos" images={images} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
  });
});

describe('Galleria — keyboard navigation and live region', () => {
  it('ArrowRight and ArrowLeft change the image in ltr', () => {
    const onChange = vi.fn();
    render(<Galleria label="Photos" images={images} onChange={onChange} />);
    const region = screen.getByRole('region', { name: 'Photos' });

    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('img', { name: 'Logo dark' })).toBeTruthy();
    expect(screen.getByText('Dark logo')).toBeTruthy();

    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
  });

  it('Home and End go to the first and last image', () => {
    const onChange = vi.fn();
    render(<Galleria label="Photos" images={images} onChange={onChange} />);
    const region = screen.getByRole('region', { name: 'Photos' });

    fireEvent.keyDown(region, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(screen.getByRole('img', { name: 'Logo mark' })).toBeTruthy();

    fireEvent.keyDown(region, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
  });

  it('ArrowLeft and ArrowRight are mirrored under dir=rtl', () => {
    const onChange = vi.fn();
    render(
      <div dir="rtl">
        <Galleria label="Photos" images={images} onChange={onChange} />
      </div>
    );
    const region = screen.getByRole('region', { name: 'Photos' });

    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('announces Image N of M in a polite live region', () => {
    render(<Galleria label="Photos" images={images} />);
    const live = document.querySelector('.fkc-carousel__live')!;
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.getAttribute('aria-atomic')).toBe('true');
    expect(live.textContent).toBe('Image 1 of 3');

    fireEvent.keyDown(screen.getByRole('region', { name: 'Photos' }), { key: 'ArrowRight' });
    expect(live.textContent).toBe('Image 2 of 3');
  });

  it('texts.image overrides the announcement template', () => {
    render(<Galleria label="Photos" images={images} texts={{ image: 'Foto {current} de {total}' }} />);
    expect(screen.getByText('Foto 1 de 3')).toBeTruthy();
  });
});

describe('Galleria — thumbnails and containment', () => {
  it('marks the active thumbnail and only reveals it on a thumbnail or key action', () => {
    render(<Galleria label="Photos" images={images} defaultIndex={1} />);
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Logo dark' }).getAttribute('aria-current')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Logo mark' }));
    expect(screen.getByRole('button', { name: 'Logo mark' }).getAttribute('aria-current')).toBe('true');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest'
    });

    fireEvent.keyDown(screen.getByRole('region', { name: 'Photos' }), { key: 'ArrowLeft' });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it('showThumbnails false removes the strip', () => {
    render(<Galleria label="Photos" images={images} showThumbnails={false} />);
    expect(document.querySelector('.fkc-carousel__thumbnails')).toBeNull();
  });

  it('css keeps the thumbnails scrollable and the root inside its container', () => {
    const css = readFileSync(
      path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'galleria.css'),
      'utf8'
    );
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('overflow-x: auto');
    expect(css).toMatch(/\.fkc-galleria\s*\{[\s\S]*max-inline-size: 100%/);
  });
});

describe('Galleria — loading and controlled mode', () => {
  it('loads the current and next image eagerly, the rest lazily, without mutating them', () => {
    render(<Galleria label="Photos" images={images} />);
    const thumbs = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.fkc-carousel__thumbnail img'));
    expect(thumbs()).toHaveLength(3);
    // Current thumb and next thumb are eager; the last thumb is lazy.
    expect(thumbs().map((img) => img.getAttribute('loading'))).toEqual([
      'eager',
      'eager',
      'lazy'
    ]);

    fireEvent.keyDown(screen.getByRole('region', { name: 'Photos' }), { key: 'ArrowRight' });
    expect(thumbs().map((img) => img.getAttribute('loading'))).toEqual([
      'lazy',
      'eager',
      'eager'
    ]);
  });

  it('index controls the current image and onChange receives the new index', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Galleria label="Photos" images={images} index={2} onChange={onChange} />
    );
    expect(screen.getByRole('img', { name: 'Logo mark' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole('img', { name: 'Logo mark' })).toBeTruthy();

    rerender(<Galleria label="Photos" images={images} index={0} onChange={onChange} />);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
  });
});

describe('Galleria — audit fixes', () => {
  it('follows a shrinking list and does not jump back to a stale position when it grows again', () => {
    const { rerender } = render(<Galleria images={images} defaultIndex={2} aria-label="Gallery" />);
    rerender(<Galleria images={images.slice(0, 1)} defaultIndex={2} aria-label="Gallery" />);
    rerender(<Galleria images={images} defaultIndex={2} aria-label="Gallery" />);
    expect(screen.getAllByRole('img').some((img) => img.getAttribute('alt') === 'Logo light')).toBe(true);
  });

  it('an empty gallery is not a tab stop', () => {
    const { container } = render(<Galleria images={[]} aria-label="Gallery" />);
    expect(container.querySelector('section')!.hasAttribute('tabindex')).toBe(false);
  });

  it('css keeps the active thumbnail visible in forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'galleria.css'), 'utf8');
    expect(css).toContain('@media (forced-colors: active)');
  });
});

describe('Galleria — redesigned stage (T712)', () => {
  const css = () =>
    readFileSync(
      path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'galleria.css'),
      'utf8'
    );

  it('fills its container and defaults to a 4 / 3 stage with contain fit', () => {
    const { container, rerender } = render(<Galleria images={images} />);
    const root = container.querySelector<HTMLElement>('section.fkc-galleria')!;
    expect(root.style.getPropertyValue('--fkc-galleria-aspect-ratio')).toBe('4 / 3');
    const stage = container.querySelector<HTMLElement>('.fkc-carousel__viewport')!;
    expect(stage.getAttribute('data-fkc-fit')).toBe('contain');
    expect(css()).toMatch(/\.fkc-galleria\s*\{[^}]*inline-size:\s*100%/);
    expect(css()).toContain('aspect-ratio: var(--fkc-galleria-aspect-ratio, 4 / 3);');
    expect(css()).toContain('background: var(--fkc-color-surface-sunken);');
    expect(css()).toContain('border-radius: var(--fkc-radius-lg);');
    expect(css()).toContain('object-fit: contain;');

    rerender(<Galleria images={images} aspectRatio="16 / 9" fit="cover" />);
    expect(root.style.getPropertyValue('--fkc-galleria-aspect-ratio')).toBe('16 / 9');
    expect(container.querySelector('.fkc-carousel__viewport')!.getAttribute('data-fkc-fit')).toBe(
      'cover'
    );

    rerender(<Galleria images={images} aspectRatio="url(evil)" />);
    expect(root.style.getPropertyValue('--fkc-galleria-aspect-ratio')).toBe('4 / 3');
  });

  it('overlays 40px translucent arrows with chevrons on the stage', () => {
    const { container } = render(<Galleria images={images} />);
    const stage = container.querySelector('.fkc-carousel__viewport')!;
    expect(stage.querySelector('.fkc-carousel__controls .fkc-carousel__previous')).toBeTruthy();
    expect(stage.querySelector('.fkc-carousel__controls .fkc-carousel__next')).toBeTruthy();
    expect(
      container.querySelectorAll('.fkc-carousel__previous .fkc-icon, .fkc-carousel__next .fkc-icon')
    ).toHaveLength(2);
    expect(css()).toContain('--_control-size: var(--fkc-size-40);');
    expect(css()).toContain(
      '--_control-bg: color-mix(in srgb, var(--fkc-color-surface) 85%, transparent);'
    );
    expect(css()).toContain('.fkc-galleria__controls {');
    expect(css()).toMatch(/\.fkc-galleria__controls\s*\{[^}]*position: absolute;/);
    expect(css()).toContain('@media (hover: hover) and (pointer: fine)');
    expect(css()).toContain('@media (hover: none)');
  });

  it('shows a caption title and a muted "2 / 3" counter under the stage', () => {
    render(<Galleria images={images} defaultIndex={1} />);
    expect(screen.getByText('Dark logo')).toBeTruthy();
    expect(document.querySelector('.fkc-carousel__counter')!.textContent).toBe('2 / 3');
    expect(css()).toMatch(/\.fkc-galleria__caption\s*\{[^}]*font-weight: var\(--fkc-weight-medium\)/);
    expect(css()).toMatch(/\.fkc-galleria__counter\s*\{[^}]*color: var\(--fkc-color-text-muted\)/);
  });

  it('gives the active thumbnail the 64px primary ring and full opacity', () => {
    render(<Galleria images={images} />);
    const active = screen.getByRole('button', { name: 'Logo light' });
    expect(active.getAttribute('aria-current')).toBe('true');
    expect(active.closest('.fkc-carousel__thumb')).toBeTruthy();
    const styles = css();
    expect(styles).toContain('--_thumb-size: var(--fkc-size-64);');
    expect(styles).toContain('--_thumb-gap: var(--fkc-stroke-2);');
    expect(styles).toContain('--_thumb-active-border: var(--fkc-color-primary);');
    expect(styles).toContain(
      'outline: var(--fkc-stroke-2) solid var(--fkc-galleria-thumb-active-border, var(--_thumb-active-border));'
    );
    expect(styles).toContain('object-fit: cover;');
    expect(styles).toContain('overflow-x: auto;');
  });
});

describe('Galleria — fullscreen dialog', () => {
  it('opens a fullscreen Dialog with the same navigation and closes on Escape', () => {
    render(<Galleria label="Photos" images={images} texts={{ close: 'Fechar' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-fkc-size')).toBe('fullscreen');
    expect(within(dialog).getByRole('img', { name: 'Logo light' })).toBeTruthy();
    // texts.close is applied to the library Dialog's close button.
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(within(dialog).getByRole('img', { name: 'Logo dark' })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(dialog.hasAttribute('open')).toBe(false);
  });
});

describe('Galleria — swipe and auto-play (T1271)', () => {
  const swipe = (element: HTMLElement, fromX: number, toX: number, fromY = 0, toY = 0) => {
    fireEvent.pointerDown(element, { pointerId: 1, pointerType: 'touch', clientX: fromX, clientY: fromY });
    fireEvent.pointerMove(element, { pointerId: 1, pointerType: 'touch', clientX: toX, clientY: toY });
    fireEvent.pointerUp(element, { pointerId: 1, pointerType: 'touch', clientX: toX, clientY: toY });
  };
  const stage = () => document.querySelector<HTMLElement>('.fkc-carousel__track')!;

  it('changes the image after a horizontal swipe past 15% of the stage', () => {
    render(<Galleria label="Photos" images={images} />);
    stage().getBoundingClientRect = () => ({ width: 200 } as DOMRect);
    swipe(stage(), 150, 110);
    expect(screen.getByRole('img', { name: 'Logo dark' })).toBeTruthy();
    swipe(stage(), 150, 190);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
    expect(readFileSync(
      path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'galleria.css'),
      'utf8'
    )).toMatch(/\.fkc-galleria__stage\s*\{[^}]*touch-action: pan-y;/);
  });

  it('ignores a short drag and a vertical gesture', () => {
    render(<Galleria label="Photos" images={images} />);
    stage().getBoundingClientRect = () => ({ width: 200 } as DOMRect);
    swipe(stage(), 100, 95);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
    swipe(stage(), 100, 60, 0, 80);
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
  });

  it('auto-plays, pauses on hover and focus, and exposes a pause/play button', () => {
    stubMatchMedia(false);
    vi.useFakeTimers();
    render(<Galleria label="Photos" images={images} autoPlay interval={1000} />);
    const region = screen.getByRole('region', { name: 'Photos' });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('img', { name: 'Logo dark' })).toBeTruthy();

    fireEvent.mouseEnter(region);
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole('img', { name: 'Logo dark' })).toBeTruthy();
    fireEvent.mouseLeave(region);

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('img', { name: 'Logo mark' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('never auto-plays under prefers-reduced-motion', () => {
    stubMatchMedia(true);
    vi.useFakeTimers();
    render(<Galleria label="Photos" images={images} autoPlay interval={1000} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('img', { name: 'Logo light' })).toBeTruthy();
  });

  it('never mutates loading in an effect', () => {
    // Galleria maps to Carousel, so the render-time loading rule lives in the surviving component.
    const source = readFileSync(path.join(__dirname, '..', 'src', 'Carousel.tsx'), 'utf8');
    expect(source).not.toMatch(/img\.loading\s*=/);
    expect(source).not.toMatch(/setAttribute\(['"]loading['"]/);
    expect(source).toContain("loading={position === current || position === current + 1 ? 'eager' : 'lazy'}");
    expect(source).toContain('decoding="async"');
  });
});

describe('Galleria — customization contract', () => {
  it('applies showThumbnails from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Galleria: { showThumbnails: false } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Galleria label="Photos" images={images} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-carousel__thumbnails')).toBeNull();
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Galleria label="Photos" images={images} showThumbnails />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-carousel__thumbnails')).toBeTruthy();
  });

  it('puts classNames.caption on the caption part', () => {
    const { container } = render(
      <Galleria label="Photos" images={images} classNames={{ caption: 'my-caption' }} />
    );
    expect(container.querySelector('.fkc-carousel__caption')!.className).toContain('my-caption');
  });

  it('unstyled removes the fkc classes but keeps data attributes, ARIA and consumer classes', () => {
    const { container } = render(
      <Galleria
        unstyled
        className="app-galleria"
        label="Photos"
        images={images}
        data-testid="gallery"
      />
    );
    const root = container.querySelector('section') as HTMLElement;
    expect(root.className).toBe('app-galleria');
    expect(root.getAttribute('aria-label')).toBe('Photos');
    expect(root.getAttribute('data-testid')).toBe('gallery');
    expect(container.querySelector('.fkc-galleria')).toBeNull();
    expect(container.querySelector('.fkc-carousel')).toBeNull();
    expect(container.querySelector('.fkc-galleria__caption')).toBeNull();
    expect(container.querySelector('.fkc-carousel__caption')).toBeNull();
  });

  it('puts style on the root and color/background on the component tokens', () => {
    const { container } = render(
      <Galleria
        label="Photos"
        images={images}
        style={{ marginTop: 4 }}
        color="--brand-ink"
        background="#0b5fff"
      />
    );
    const root = container.querySelector('section') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-galleria-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-galleria-bg')).toBe('#0b5fff');
  });
});
