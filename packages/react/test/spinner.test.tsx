/**
 * Spec tests — Spinner (spec/components/Spinner.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Spinner } from '../src';

afterEach(cleanup);

describe('Spinner (spec sections 3-4)', () => {
  it('renders role=status with the default spinner.label name and hidden circle', () => {
    const { container } = render(<Spinner />);
    const root = screen.getByRole('status');
    expect(root.className).toContain('fkc-spinner');
    expect(root.getAttribute('aria-label')).toBe('Loading…');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
    const circle = container.querySelector('.fkc-spinner__circle');
    expect(circle!.getAttribute('aria-hidden')).toBe('true');
  });

  it('label prop beats context, context beats default (precedence)', () => {
    const { unmount } = render(
      <ForgeKCProvider texts={{ 'spinner.label': 'Working…' }}>
        <Spinner />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Working…');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'spinner.label': 'Working…' }}>
        <Spinner label="Custom" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Custom');
  });

  it('size maps to the attribute', () => {
    const { container, unmount } = render(<Spinner size="sm" />);
    expect(container.querySelector('.fkc-spinner')!.getAttribute('data-fkc-size')).toBe('sm');
    unmount();
    render(<Spinner size="lg" />);
    expect(screen.getByRole('status').getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Spinner — audit fixes', () => {
  it('declares itself busy and stops spinning under reduced motion', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    render(<Spinner />);
    expect(screen.getByRole('status').getAttribute('aria-busy')).toBe('true');
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'spinner.css'), 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).not.toMatch(/\b2px\b/);
  });
});

describe('Spinner — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Spinner: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Spinner />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Spinner size="sm" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.circle on the circle part', () => {
    const { container } = render(<Spinner classNames={{ circle: 'part-class' }} />);
    const circle = container.querySelector('.fkc-spinner__circle')!;
    expect(circle.className).toContain('part-class');
  });

  it('unstyled removes the base class but keeps ARIA', () => {
    render(<Spinner unstyled className="app" />);
    const root = screen.getByRole('status');
    expect(root.className).not.toContain('fkc-spinner');
    expect(root.className).toContain('app');
    expect(root.getAttribute('aria-busy')).toBe('true');
  });

  it('forwards style to the root', () => {
    render(<Spinner style={{ marginTop: 5 }} />);
    expect((screen.getByRole('status') as HTMLElement).style.marginTop).toBe('5px');
  });

  it('feeds a colour to --fkc-spinner-fg', () => {
    render(<Spinner color="--brand-ink" />);
    expect(screen.getByRole('status').style.getPropertyValue('--fkc-spinner-fg')).toBe(
      'var(--brand-ink)'
    );
  });
});
