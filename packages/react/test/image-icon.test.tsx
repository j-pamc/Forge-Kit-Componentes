/**
 * Spec tests — ImageIcon (spec/components/ImageIcon.md; contract: src/ImageIcon/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup } from '@testing-library/react';
import { ImageIcon } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'image-icon.css'),
  'utf8'
);

describe('ImageIcon — render and accessible name', () => {
  it('span with class fkc-image-icon, size md and no role when decorative', () => {
    const { container } = render(<ImageIcon src="/icons/rocket.svg" />);
    const el = container.querySelector('.fkc-image-icon')!;
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('label gives role=img and the accessible name, without aria-hidden', () => {
    render(<ImageIcon src="/icons/rocket.svg" label="Launch" />);
    const el = screen.getByRole('img', { name: 'Launch' });
    expect(el.className).toContain('fkc-image-icon');
    expect(el.getAttribute('aria-hidden')).toBeNull();
  });

  it('src feeds the inline --fkc-image-icon-src custom property with url()', () => {
    const { container } = render(<ImageIcon src="/icons/rocket.svg" />);
    const el = container.querySelector('.fkc-image-icon') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-image-icon-src')).toBe('url("/icons/rocket.svg")');
  });

  it('keeps the caller class name and extra attributes', () => {
    const { container } = render(
      <ImageIcon src="/icons/rocket.svg" className="brand" data-testid="mark" />
    );
    const el = container.querySelector('.fkc-image-icon.brand')!;
    expect(el.getAttribute('data-testid')).toBe('mark');
  });
});

describe('ImageIcon — size and mask', () => {
  it('sm, md and lg map to the size attribute and the Icon size steps', () => {
    const { rerender, container } = render(<ImageIcon src="/icons/rocket.svg" size="sm" />);
    let el = container.querySelector('.fkc-image-icon')!;
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    rerender(<ImageIcon src="/icons/rocket.svg" size="lg" />);
    el = container.querySelector('.fkc-image-icon')!;
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
    rerender(<ImageIcon src="/icons/rocket.svg" />);
    el = container.querySelector('.fkc-image-icon')!;
    expect(el.getAttribute('data-fkc-size')).toBe('md');

    expect(css).toContain('--_sm: var(--fkc-icon-sm');
    expect(css).toContain('--_md: var(--fkc-icon-md');
    expect(css).toContain('--_lg: var(--fkc-icon-lg');
  });

  it('uses inline-size and block-size from the chosen size token', () => {
    expect(css).toMatch(/\.fkc-image-icon\s*\{[^}]*inline-size:\s*var\(--fkc-image-icon-size,\s*var\(--_size\)\)/s);
    expect(css).toMatch(/\.fkc-image-icon\s*\{[^}]*block-size:\s*var\(--fkc-image-icon-size,\s*var\(--_size\)\)/s);
  });

  it('mask is no-repeat, centered and contained for both prefixes', () => {
    expect(css).toContain('-webkit-mask-image: var(--fkc-image-icon-src)');
    expect(css).toContain('mask-image: var(--fkc-image-icon-src)');
    expect(css).toContain('mask-repeat: no-repeat');
    expect(css).toContain('-webkit-mask-repeat: no-repeat');
    expect(css).toContain('mask-position: center');
    expect(css).toContain('-webkit-mask-position: center');
    expect(css).toContain('mask-size: contain');
    expect(css).toContain('-webkit-mask-size: contain');
  });
});

describe('ImageIcon — color and forced colors', () => {
  it('color feeds --fkc-image-icon-color with CSS values and token names', () => {
    const { rerender, container } = render(
      <ImageIcon src="/icons/rocket.svg" color="#0b5fff" />
    );
    let el = container.querySelector('.fkc-image-icon') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-image-icon-color')).toBe('#0b5fff');

    rerender(<ImageIcon src="/icons/rocket.svg" color="--brand-ink" />);
    el = container.querySelector('.fkc-image-icon') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-image-icon-color')).toBe('var(--brand-ink)');
  });

  it('without color the inline token is absent and CSS falls back to currentColor', () => {
    const { container } = render(<ImageIcon src="/icons/rocket.svg" />);
    const el = container.querySelector('.fkc-image-icon') as HTMLElement;
    expect(el.style.getPropertyValue('--fkc-image-icon-color')).toBe('');
    expect(css).toContain('--_color: currentColor');
    expect(css).toContain('background-color: var(--fkc-image-icon-color, var(--_color))');
  });

  it('forced colors use CanvasText and never opt out', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('background-color: CanvasText');
    expect(css).not.toContain('forced-color-adjust: none');
  });
});

describe('ImageIcon — safe src (no javascript: URLs)', () => {
  it('accepts http(s), relative and data:image URLs', () => {
    const { rerender, container } = render(
      <ImageIcon src="https://example.com/rocket.svg" />
    );
    expect(container.querySelector('.fkc-image-icon')).not.toBeNull();

    rerender(<ImageIcon src="./icons/rocket.svg" />);
    expect(container.querySelector('.fkc-image-icon')).not.toBeNull();

    rerender(<ImageIcon src="data:image/png;base64,iVBORw0KGgo=" />);
    expect(container.querySelector('.fkc-image-icon')).not.toBeNull();
  });

  it('ignores javascript: URLs and logs a development error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<ImageIcon src="javascript:alert(1)" />);
    expect(container.querySelector('.fkc-image-icon')).toBeNull();
    expect(spy.mock.calls.flat().join(' ')).toContain('[ForgeKC]');
    expect(spy.mock.calls.flat().join(' ')).toContain('ImageIcon');
  });

  it('ignores non-image data URLs and other schemes', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container, rerender } = render(<ImageIcon src="data:text/html,<b>x</b>" />);
    expect(container.querySelector('.fkc-image-icon')).toBeNull();

    rerender(<ImageIcon src="file:///etc/passwd" />);
    expect(container.querySelector('.fkc-image-icon')).toBeNull();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('ImageIcon — deprecated alias', () => {
  it('forwards to the icon mode of Image', () => {
    render(<ImageIcon src="/icons/rocket.svg" label="Launch" size="sm" />);
    const icon = screen.getByRole('img', { name: 'Launch' });
    expect(icon.className).toContain('fkc-image-icon');
    expect(icon.getAttribute('data-fkc-variant')).toBe('icon');
    expect(icon.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('warns once in development, no matter how many times it renders', async () => {
    vi.resetModules();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { ImageIcon: Deprecated } = await import('../src/ImageIcon');
    const view = render(<Deprecated src="/icons/rocket.svg" />);
    view.rerender(<Deprecated src="/icons/rocket.svg" size="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(' ')).toContain('deprecated');
    expect(warn.mock.calls.flat().join(' ')).toContain('<Image variant="icon">');
    warn.mockRestore();
  });
});

describe('ImageIcon — audit fixes', () => {
  it('reports an invalid src once per source, not on every render', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = render(<ImageIcon src="javascript:audit-once" />);
    view.rerender(<ImageIcon src="javascript:audit-once" />);
    view.rerender(<ImageIcon src="javascript:audit-once" size="lg" />);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
