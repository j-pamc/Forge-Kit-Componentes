/**
 * Spec tests — Logo (spec/components/Logo.md; contract: src/Logo/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup } from '@testing-library/react';
import { Logo } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'logo.css'),
  'utf8'
);

describe('Logo — render and theme images', () => {
  it('span with class fkc-logo and a single lazy light image by default', () => {
    const { container } = render(<Logo src="/logo.svg" alt="ForgeKC" />);
    const root = container.querySelector('.fkc-logo')!;
    expect(root.tagName).toBe('SPAN');
    expect(root.getAttribute('data-fkc-height')).toBe('md');

    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(1);
    expect(images[0]!.getAttribute('src')).toBe('/logo.svg');
    expect(images[0]!.getAttribute('alt')).toBe('ForgeKC');
    expect(images[0]!.getAttribute('loading')).toBe('lazy');
  });

  it('renders both images only when srcDark is given', () => {
    const { container } = render(
      <Logo src="/logo.svg" srcDark="/logo-dark.svg" alt="ForgeKC" />
    );
    const light = container.querySelector('.fkc-logo__light')!;
    const dark = container.querySelector('.fkc-logo__dark')!;
    expect(light.getAttribute('src')).toBe('/logo.svg');
    expect(dark.getAttribute('src')).toBe('/logo-dark.svg');
    expect(container.querySelectorAll('img')).toHaveLength(2);
  });

  it('the theme rules hide the inactive image with display none', () => {
    // Either image is announced only when displayed; both carry the same name.
    expect(css).toMatch(/\.fkc-logo__dark\s*\{\s*display:\s*none;/);
    expect(css).toMatch(/\[data-mode="dark"\]\s+\.fkc-logo__light\s*\{\s*display:\s*none;/);
    expect(css).toMatch(/\[data-mode="dark"\]\s+\.fkc-logo__dark\s*\{\s*display:\s*block;/);
    expect(css).toContain(':root:not([data-mode])');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
  });

  it('only one image is named at a time (both carry the alt for the shown theme)', () => {
    const { container } = render(
      <Logo src="/logo.svg" srcDark="/logo-dark.svg" alt="ForgeKC" />
    );
    const images = container.querySelectorAll('img');
    expect(images[0]!.getAttribute('alt')).toBe('ForgeKC');
    expect(images[1]!.getAttribute('alt')).toBe('ForgeKC');
  });
});

describe('Logo — height, containment and link', () => {
  it('height maps to the size token attribute', () => {
    const { rerender, container } = render(<Logo src="/logo.svg" alt="ForgeKC" height="sm" />);
    let root = container.querySelector('.fkc-logo')!;
    expect(root.getAttribute('data-fkc-height')).toBe('sm');
    rerender(<Logo src="/logo.svg" alt="ForgeKC" height="xl" />);
    root = container.querySelector('.fkc-logo')!;
    expect(root.getAttribute('data-fkc-height')).toBe('xl');
  });

  it('never overflows: capped width and contained image', () => {
    expect(css).toMatch(/\.fkc-logo\s*\{[^}]*max-inline-size:\s*100%/s);
    expect(css).toMatch(/\.fkc-logo__img\s*\{[^}]*max-inline-size:\s*100%/s);
    expect(css).toMatch(/\.fkc-logo__img\s*\{[^}]*object-fit:\s*contain/s);
  });

  it('with href the images sit in an anchor named by the alt', () => {
    render(<Logo src="/logo.svg" srcDark="/logo-dark.svg" alt="ForgeKC" href="/home" />);
    const link = screen.getByRole('link', { name: 'ForgeKC' });
    expect(link.getAttribute('href')).toBe('/home');
    expect(link.className).toContain('fkc-logo__link');
    expect(link.querySelectorAll('img')).toHaveLength(2);
  });

  it('without href there is no link', () => {
    render(<Logo src="/logo.svg" alt="ForgeKC" />);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('keeps the caller class name', () => {
    const { container } = render(<Logo src="/logo.svg" alt="ForgeKC" className="brand" />);
    expect(container.querySelector('.fkc-logo.brand')).not.toBeNull();
  });
});

describe('Logo — deprecated alias', () => {
  it('forwards to the logo mode of Image', () => {
    render(<Logo src="/logo.svg" srcDark="/logo-dark.svg" alt="ForgeKC" height="sm" />);
    const root = document.querySelector('.fkc-logo') as HTMLElement;
    expect(root.getAttribute('data-fkc-variant')).toBe('logo');
    expect(root.getAttribute('data-fkc-height')).toBe('sm');
    expect(root.querySelectorAll('img')).toHaveLength(2);
  });

  it('warns once in development, no matter how many times it renders', async () => {
    vi.resetModules();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { Logo: Deprecated } = await import('../src/Logo');
    const view = render(<Deprecated src="/logo.svg" alt="ForgeKC" />);
    view.rerender(<Deprecated src="/logo.svg" alt="ForgeKC" height="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat().join(' ')).toContain('deprecated');
    expect(warn.mock.calls.flat().join(' ')).toContain('<Image variant="logo">');
    warn.mockRestore();
  });
});

describe('Logo — audit fixes', () => {
  it('css keeps the link focus ring visible in forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'logo.css'), 'utf8');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('.fkc-logo__link:focus-visible');
  });
});
