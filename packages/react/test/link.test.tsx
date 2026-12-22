/** Link — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Link, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Link — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Link: { external: true } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Link href="https://example.com" data-testid="root">Docs</Link>
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').hasAttribute('data-fkc-external')).toBe(true);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Link href="/docs" data-testid="root" external={false}>Docs</Link>
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').hasAttribute('data-fkc-external')).toBe(false);
  });

  it('puts classNames.external on the external icon part', () => {
    const { container } = render(
      <Link href="https://example.com" external classNames={{ external: 'part-class' }}>
        Site
      </Link>
    );
    const icon = container.querySelector('.fkc-link__external')!;
    expect(icon.getAttribute('class')).toContain('part-class');
  });

  it('unstyled removes the base class but keeps the href', () => {
    render(<Link href="/docs" data-testid="root" unstyled className="app">Docs</Link>);
    const root = screen.getByTestId('root');
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-link');
    expect(root.getAttribute('href')).toBe('/docs');
  });

  it('forwards style to the root', () => {
    render(<Link href="/docs" data-testid="root" style={{ marginTop: 2 }}>Docs</Link>);
    expect((screen.getByTestId('root') as HTMLElement).style.marginTop).toBe('2px');
  });

  it('feeds a colour to --fkc-link-fg', () => {
    render(<Link href="/docs" data-testid="root" color="--brand-ink">Docs</Link>);
    expect(screen.getByTestId('root').style.getPropertyValue('--fkc-link-fg')).toBe('var(--brand-ink)');
  });

  it('drops unsafe schemes and keeps safe ones', () => {
    const { unmount } = render(<Link href="javascript:alert(1)">Unsafe</Link>);
    expect(screen.getByText('Unsafe').closest('a')?.hasAttribute('href')).toBe(false);
    unmount();

    render(<Link href="/docs">Safe</Link>);
    expect(screen.getByText('Safe').closest('a')?.getAttribute('href')).toBe('/docs');
  });
});
