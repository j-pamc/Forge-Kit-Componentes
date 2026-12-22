/**
 * Spec tests — Image (spec/components/Image.md; contract: src/Image/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, Image } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'image.css'),
  'utf8'
);

describe('Image — lazy loading, alt and aspect ratio (rule 1)', () => {
  it('renders an img with lazy loading, async decoding, alt and intrinsic size', () => {
    render(<Image src="/photo.jpg" alt="Product" width={800} height={600} />);
    const img = screen.getByRole('img', { name: 'Product' });
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
    expect(img.getAttribute('alt')).toBe('Product');
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('600');
    expect(img.className).toContain('fkc-image__img');
  });

  it('the wrapper keeps the ratio with the CSS aspect-ratio property', () => {
    render(<Image src="/photo.jpg" alt="Product" ratio="16 / 9" />);
    const img = screen.getByRole('img', { name: 'Product' });
    const media = img.closest('.fkc-image__media') as HTMLElement;
    expect(media.style.aspectRatio).toBe('16 / 9');
    const root = img.closest('.fkc-image') as HTMLElement;
    expect(root.hasAttribute('data-fkc-ratio')).toBe(true);
  });

  it('without a ratio the wrapper keeps the intrinsic size', () => {
    render(<Image src="/photo.jpg" alt="Product" />);
    const root = screen.getByRole('img', { name: 'Product' }).closest('.fkc-image')!;
    expect(root.hasAttribute('data-fkc-ratio')).toBe(false);
    const media = root.querySelector('.fkc-image__media') as HTMLElement;
    expect(media.style.aspectRatio).toBe('');
  });
});

describe('Image — fallback on error (rule 2)', () => {
  it('replaces the img with the default fallback and keeps role=img with the alt', () => {
    render(<Image src="/broken.jpg" alt="Product photo" />);
    fireEvent.error(screen.getByRole('img', { name: 'Product photo' }));
    const fallback = screen.getByRole('img', { name: 'Product photo' });
    expect(fallback.tagName).toBe('SPAN');
    expect(fallback.className).toContain('fkc-image__fallback');
    expect(fallback.textContent).toBe('Product photo');
    expect(fallback.querySelector('.fkc-image__placeholder')).toBeTruthy();
    expect(document.querySelector('.fkc-image__img')).toBeNull();
  });

  it('uses a custom fallback node inside the same role=img container', () => {
    render(
      <Image src="/broken.jpg" alt="Chart" fallback={<span>Unavailable</span>} />
    );
    fireEvent.error(screen.getByRole('img', { name: 'Chart' }));
    const fallback = screen.getByRole('img', { name: 'Chart' });
    expect(fallback.className).toContain('fkc-image__fallback');
    expect(fallback.textContent).toBe('Unavailable');
  });

  it('a decorative image exposes no role when it falls back', () => {
    render(<Image src="/broken.jpg" alt="" />);
    fireEvent.error(document.querySelector('.fkc-image__img')!);
    const fallback = document.querySelector('.fkc-image__fallback') as HTMLElement;
    expect(fallback.getAttribute('role')).toBeNull();
    expect(fallback.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Image — never exceeds the container (rule 3)', () => {
  it('maps fit to the data attribute and the object-fit rule', () => {
    const { rerender } = render(<Image src="/photo.jpg" alt="Product" fit="contain" />);
    const root = document.querySelector('.fkc-image') as HTMLElement;
    expect(root.getAttribute('data-fkc-fit')).toBe('contain');
    expect(css).toMatch(/\.fkc-image__img\s*\{[^}]*max-inline-size:\s*100%/s);
    expect(css).toMatch(/\[data-fkc-fit="contain"\][^{]*\{[^}]*object-fit:\s*contain/s);

    rerender(<Image src="/photo.jpg" alt="Product" />);
    expect(root.getAttribute('data-fkc-fit')).toBe('cover');
    expect(css).toMatch(/\[data-fkc-fit="cover"\][^{]*\{[^}]*object-fit:\s*cover/s);
  });

  it('radius maps to the documented token steps', () => {
    const { rerender } = render(<Image src="/photo.jpg" alt="Product" radius="lg" />);
    const root = document.querySelector('.fkc-image') as HTMLElement;
    expect(root.getAttribute('data-fkc-radius')).toBe('lg');
    expect(css).toMatch(/\[data-fkc-radius="lg"\][^{]*\{[^}]*--_radius:\s*var\(--fkc-radius-lg\)/s);
    expect(css).toMatch(/\.fkc-image__media\s*\{[^}]*border-radius:\s*var\(--fkc-image-radius,\s*var\(--_radius\)\)/s);
    rerender(<Image src="/photo.jpg" alt="Product" />);
    expect(root.getAttribute('data-fkc-radius')).toBe('none');
  });
});

describe('Image — zoomable enlarged view (rule 4)', () => {
  it('wraps the image in a named button that opens the lg Dialog with the same image', () => {
    render(<Image src="/photo.jpg" alt="Product" ratio="16 / 9" zoomable />);
    const button = screen.getByRole('button', { name: 'Zoom Product' });
    expect(button.className).toContain('fkc-image__button');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.contains(screen.getByRole('img', { name: 'Product' }))).toBe(true);

    fireEvent.click(button);
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('data-fkc-size')).toBe('lg');
    expect(dialog.getAttribute('aria-label')).toBe('Product');
    const zoomed = dialog.querySelector('.fkc-image__zoom-img') as HTMLImageElement;
    expect(zoomed.getAttribute('src')).toBe('/photo.jpg');
    expect(zoomed.getAttribute('alt')).toBe('Product');
  });

  it('Escape closes the dialog and focus returns to the button', () => {
    render(<Image src="/photo.jpg" alt="Product" zoomable />);
    const button = screen.getByRole('button', { name: 'Zoom Product' });
    fireEvent.click(button);
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.hasAttribute('open')).toBe(true);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('texts.zoom comes from the prop and from the provider', () => {
    const { unmount } = render(
      <Image src="/photo.jpg" alt="Product" zoomable texts={{ zoom: 'Ampliar' }} />
    );
    expect(screen.getByRole('button', { name: 'Ampliar Product' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'image.zoom': 'Enlarge image' }}>
        <Image src="/photo.jpg" alt="Product" zoomable />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Enlarge image Product' })).toBeTruthy();
  });

  it('texts.close names the dialog close button and the zoom keeps width/height', () => {
    render(
      <Image
        src="/photo.jpg"
        alt="Product"
        width={800}
        height={600}
        zoomable
        texts={{ close: 'Fechar' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Zoom Product' }));
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const close = dialog.querySelector('.fkc-dialog__close')!;
    expect(close.getAttribute('aria-label')).toBe('Fechar');
    const zoomed = dialog.querySelector('.fkc-image__zoom-img') as HTMLImageElement;
    expect(zoomed.getAttribute('width')).toBe('800');
    expect(zoomed.getAttribute('height')).toBe('600');
  });

  it('without zoomable there is no button and no dialog', () => {
    render(<Image src="/photo.jpg" alt="Product" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
  });
});

describe('Image — safe src (rule 5)', () => {
  it('renders http(s), relative and data:image URLs', () => {
    const { rerender, container } = render(<Image src="/photo.jpg" alt="Product" />);
    expect(container.querySelector('.fkc-image')).not.toBeNull();
    rerender(<Image src="https://example.com/photo.jpg" alt="Product" />);
    expect(container.querySelector('.fkc-image')).not.toBeNull();
    rerender(<Image src="data:image/png;base64,iVBORw0KGgo=" alt="Product" />);
    expect(container.querySelector('.fkc-image')).not.toBeNull();
  });

  it('does not render javascript: URLs and logs a development error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<Image src="javascript:alert(1)" alt="Unsafe" />);
    expect(container.querySelector('.fkc-image')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    const message = spy.mock.calls.flat().join(' ');
    expect(message).toContain('[ForgeKC]');
    expect(message).toContain('<Image>');
    expect(message).toContain('invalid src');
  });

  it('rejects non-image data URLs and other schemes', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container, rerender } = render(<Image src="data:text/html,<b>x</b>" alt="Unsafe" />);
    expect(container.querySelector('.fkc-image')).toBeNull();
    rerender(<Image src="file:///etc/passwd" alt="Unsafe" />);
    expect(container.querySelector('.fkc-image')).toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('Image — icon and logo modes (absorbed components)', () => {
  it('icon mode renders what ImageIcon rendered', () => {
    render(
      <Image variant="icon" src="/icons/rocket.svg" alt="" label="Launch" size="lg" color="#0b5fff" />
    );
    const icon = screen.getByRole('img', { name: 'Launch' });
    expect(icon.tagName).toBe('SPAN');
    expect(icon.className).toContain('fkc-image-icon');
    expect(icon.getAttribute('data-fkc-size')).toBe('lg');
    expect(icon.getAttribute('data-fkc-variant')).toBe('icon');
    expect((icon as HTMLElement).style.getPropertyValue('--fkc-image-icon-src')).toBe(
      'url("/icons/rocket.svg")'
    );
    expect((icon as HTMLElement).style.getPropertyValue('--fkc-image-icon-color')).toBe('#0b5fff');
    expect(icon.querySelector('.fkc-image-icon__probe')).not.toBeNull();
  });

  it('logo mode renders what Logo rendered, including the dark source and link', () => {
    render(
      <Image
        variant="logo"
        src="/logo.svg"
        srcDark="/logo-dark.svg"
        alt="ForgeKC"
        height="lg"
        href="/home"
      />
    );
    const link = screen.getByRole('link', { name: 'ForgeKC' });
    expect(link.getAttribute('href')).toBe('/home');
    expect(link.className).toContain('fkc-logo__link');
    const root = link.closest('.fkc-logo') as HTMLElement;
    expect(root.getAttribute('data-fkc-height')).toBe('lg');
    expect(root.getAttribute('data-fkc-variant')).toBe('logo');
    const images = link.querySelectorAll('img');
    expect(images).toHaveLength(2);
    expect(images[0]!.getAttribute('src')).toBe('/logo.svg');
    expect(images[1]!.getAttribute('src')).toBe('/logo-dark.svg');
    expect(images[0]!.getAttribute('loading')).toBe('lazy');
  });

  it('logo mode drops an unsafe href instead of linking it', () => {
    render(
      <Image variant="logo" src="/logo.svg" alt="ForgeKC" href="javascript:alert(1)" />
    );
    expect(screen.queryByRole('link')).toBeNull();
    expect(document.querySelector('.fkc-logo img')).toBeTruthy();
  });

  it('icon mode falls back to initials on error, or to the supplied fallback', () => {
    const view = render(<Image variant="icon" src="/broken.svg" alt="Ada Lovelace" />);
    const icon = view.container.querySelector('.fkc-image-icon') as HTMLElement;
    fireEvent.error(icon.querySelector('.fkc-image-icon__probe')!);
    expect(icon.getAttribute('data-fkc-failed')).toBe('');
    expect(screen.getByRole('img', { name: 'Ada Lovelace' }).textContent).toBe('AL');
    view.unmount();

    const custom = render(
      <Image variant="icon" src="/broken.svg" alt="Ada" fallback={<span>?</span>} />
    );
    fireEvent.error(custom.container.querySelector('.fkc-image-icon__probe')!);
    expect(custom.container.querySelector('.fkc-image-icon__fallback')!.textContent).toBe('?');
  });

  it('logo mode falls back on error with the shared accessible fallback', () => {
    render(
      <Image
        variant="logo"
        src="/broken.svg"
        alt="ForgeKC"
        fallback={<span>Unavailable</span>}
      />
    );
    fireEvent.error(document.querySelector('.fkc-logo__light')!);
    const fallback = screen.getByRole('img', { name: 'ForgeKC' });
    expect(fallback.tagName).toBe('SPAN');
    expect(fallback.className).toContain('fkc-image__fallback');
    expect(fallback.textContent).toBe('Unavailable');
  });

  it('ratio, fit and radius are shared by every mode', () => {
    const view = render(
      <Image variant="logo" src="/logo.svg" alt="ForgeKC" ratio="4 / 1" fit="contain" radius="md" />
    );
    const root = view.container.querySelector('.fkc-logo') as HTMLElement;
    expect(root.style.aspectRatio).toBe('4 / 1');
    expect(root.getAttribute('data-fkc-fit')).toBe('contain');
    expect(root.getAttribute('data-fkc-radius')).toBe('md');
    expect(root.hasAttribute('data-fkc-ratio')).toBe(true);
    view.unmount();

    const icon = render(
      <Image variant="icon" src="/icons/rocket.svg" alt="" label="Launch" fit="contain" radius="lg" />
    );
    const iconRoot = icon.container.querySelector('.fkc-image-icon') as HTMLElement;
    expect(iconRoot.getAttribute('data-fkc-fit')).toBe('contain');
    expect(iconRoot.getAttribute('data-fkc-radius')).toBe('lg');
  });
});

describe('Image — audit fixes', () => {
  it('turning zoomable off closes the enlarged view, and turning it on again does not reopen it', () => {
    const { rerender, container } = render(<Image src="/photo.jpg" alt="Product" zoomable />);
    fireEvent.click(screen.getByRole('button', { name: /product/i }));
    expect(container.ownerDocument.querySelector('dialog[open]')).toBeTruthy();
    rerender(<Image src="/photo.jpg" alt="Product" />);
    rerender(<Image src="/photo.jpg" alt="Product" zoomable />);
    expect(container.ownerDocument.querySelector('dialog[open]')).toBeNull();
  });
});

describe('Image — customization contract', () => {
  it('applies fit from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Image: { fit: 'contain' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Image src="/photo.jpg" alt="Product" />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-image')!.getAttribute('data-fkc-fit')).toBe('contain');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Image src="/photo.jpg" alt="Product" fit="cover" />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-image')!.getAttribute('data-fkc-fit')).toBe('cover');
  });

  it('puts classNames.img on the img part', () => {
    const { container } = render(
      <Image src="/photo.jpg" alt="Product" classNames={{ img: 'my-img' }} />
    );
    expect(container.querySelector('.fkc-image__img')!.className).toContain('my-img');
  });

  it('unstyled removes the fkc classes but keeps data attributes and consumer classes', () => {
    const { container } = render(
      <Image
        unstyled
        className="app-image"
        src="/photo.jpg"
        alt="Product"
        data-testid="image"
      />
    );
    const root = container.querySelector('[data-fkc-variant]') as HTMLElement;
    expect(root.tagName.toLowerCase()).toBe('span');
    expect(root.className).toBe('app-image');
    expect(root.getAttribute('data-fkc-variant')).toBe('image');
    expect(root.getAttribute('data-testid')).toBe('image');
    expect(container.querySelector('.fkc-image')).toBeNull();
    expect(container.querySelector('.fkc-image__img')).toBeNull();
  });

  it('puts style on the root wrapper span', () => {
    const { container } = render(
      <Image src="/photo.jpg" alt="Product" style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('[data-fkc-variant]') as HTMLElement;
    expect(root.tagName.toLowerCase()).toBe('span');
    expect(root.style.marginTop).toBe('4px');
  });
});
