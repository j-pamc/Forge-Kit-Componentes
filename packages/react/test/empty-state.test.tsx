/**
 * Spec tests — EmptyState (spec/components/EmptyState.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, screen } from '@testing-library/react';
import { ForgeKCProvider, EmptyState } from '../src';

afterEach(cleanup);

describe('EmptyState (spec sections 2-4)', () => {
  it('defaults the title per variant from the context texts and the icon set', () => {
    const { container } = render(<EmptyState variant="no-results" />);
    const root = container.querySelector('.fkc-empty-state')!;
    expect(root.getAttribute('data-fkc-variant')).toBe('no-results');
    expect(container.querySelector('.fkc-empty-state__title')!.textContent).toBe('No results');
    // default illustration: own icon, decorative
    const illustration = container.querySelector('.fkc-empty-state__illustration')!;
    expect(illustration.getAttribute('aria-hidden')).toBe('true');
    expect(illustration.querySelector('path')!.getAttribute('d')).toBe(
      'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0zM21 21l-4.2-4.2'
    ); // search
  });

  it('maps every variant to its default title (i18n) and default icon', () => {
    const cases: Array<[string, string, string]> = [
      ['no-data', 'Nothing here yet', 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'],
      ['error', 'Something went wrong', 'M12 4L2.5 20.5h19zM12 10v5M12 17.5h.01'],
      ['offline', 'You are offline', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01']
    ];
    for (const [variant, title, d] of cases) {
      const { container, unmount } = render(
        <EmptyState variant={variant as 'error'} />
      );
      expect(container.querySelector('.fkc-empty-state__title')!.textContent).toBe(title);
      expect(container.querySelector('.fkc-empty-state__illustration path')!.getAttribute('d')).toBe(d);
      unmount();
    }
  });

  it('texts come from the provider (i18n)', () => {
    render(
      <ForgeKCProvider texts={{ 'empty.noResults': 'Sem resultados' }}>
        <EmptyState variant="no-results" />
      </ForgeKCProvider>
    );
    expect(screen.getByText('Sem resultados')).toBeTruthy();
  });

  it('explicit title/description win; custom without title renders none', () => {
    const { container, rerender } = render(
      <EmptyState variant="error" title="Upload failed" description="Try again." />
    );
    expect(container.querySelector('.fkc-empty-state__title')!.textContent).toBe('Upload failed');
    expect(container.querySelector('.fkc-empty-state__description')!.textContent).toBe(
      'Try again.'
    );
    rerender(<EmptyState variant="custom" />);
    expect(container.querySelector('.fkc-empty-state__title')).toBeNull();
    expect(container.querySelector('.fkc-empty-state__illustration')).toBeNull();
  });

  it('illustration override and action slots render as consumer content', () => {
    const { container } = render(
      <EmptyState
        variant="no-data"
        illustration={<span data-testid="art">ART</span>}
        action={<button type="button">Create</button>}
        secondaryAction={<button type="button">Import</button>}
      />
    );
    expect(screen.getByTestId('art').closest('.fkc-empty-state__illustration')).toBeTruthy();
    const actions = container.querySelector('.fkc-empty-state__actions')!;
    expect(actions.querySelector('.fkc-empty-state__action')!.textContent).toBe('Create');
    expect(actions.querySelector('.fkc-empty-state__secondary')!.textContent).toBe('Import');
  });
});

describe('EmptyState — audit fixes', () => {
  it('hides only the built-in icon; a custom illustration keeps its own accessibility', () => {
    const { container, rerender } = render(<EmptyState variant="no-data" />);
    expect(container.querySelector('.fkc-empty-state__illustration')!.getAttribute('aria-hidden')).toBe('true');
    rerender(<EmptyState variant="no-data" illustration={<img alt="No orders yet" src="x.png" />} />);
    const wrapper = container.querySelector('.fkc-empty-state__illustration')!;
    expect(wrapper.getAttribute('aria-hidden')).toBeNull();
    expect(screen.getByRole('img', { name: 'No orders yet' })).toBeTruthy();
  });

  it('css: long words wrap, the box can shrink, forced colors keep the icon', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'empty-state.css'), 'utf8');
    expect(css.match(/overflow-wrap: anywhere/g)!.length).toBeGreaterThanOrEqual(2);
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('@media (forced-colors: active)');
  });

  it('forwards ref, style and rest to the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <EmptyState
        ref={ref}
        data-testid="empty-root"
        style={{ marginTop: 6 }}
        className="app-empty"
      />
    );
    const root = screen.getByTestId('empty-root');
    expect(root).toBe(ref.current);
    expect(root.className).toContain('app-empty');
    expect(root.style.marginTop).toBe('6px');
  });

  it('texts override the variant title, with title as a generic fallback', () => {
    const { unmount } = render(<EmptyState variant="offline" texts={{ offline: 'Sem rede' }} />);
    expect(screen.getByText('Sem rede')).toBeTruthy();
    unmount();
    render(<EmptyState variant="no-results" texts={{ title: 'Nada encontrado' }} />);
    expect(screen.getByText('Nada encontrado')).toBeTruthy();
  });
});

describe('EmptyState — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { EmptyState: { variant: 'error' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <EmptyState data-testid="root" />
      </ForgeKCProvider>
    );
    let el = screen.getByTestId('root');
    expect(el.getAttribute('data-fkc-variant')).toBe('error');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <EmptyState data-testid="root" variant="offline" />
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').getAttribute('data-fkc-variant')).toBe('offline');
  });

  it('puts classNames.title on the title part', () => {
    const { container } = render(<EmptyState classNames={{ title: 'part-class' }} />);
    expect(container.querySelector('.fkc-empty-state__title')!.className).toBe(
      'fkc-empty-state__title part-class'
    );
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    const { container } = render(<EmptyState unstyled className="app" />);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-empty-state');
    expect(root.getAttribute('data-fkc-variant')).toBe('no-data');
  });

  it('forwards style to the root', () => {
    render(<EmptyState data-testid="root" style={{ marginTop: 6 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.marginTop).toBe('6px');
  });

  it('color feeds --fkc-empty-state-fg', () => {
    render(<EmptyState data-testid="root" color="--brand-ink" />);
    expect(screen.getByTestId('root').style.getPropertyValue('--fkc-empty-state-fg')).toBe(
      'var(--brand-ink)'
    );
  });
});
