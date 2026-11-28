/**
 * Spec tests — Container (spec/components/Container.md)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup } from '@testing-library/react';
import { Container, ForgeKCProvider } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'container.css'),
  'utf8'
);

const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
};

describe('Container (spec sections 2-4)', () => {
  it('keeps the size and padding props over passed-through data attributes', () => {
    render(
      <Container
        as="main"
        aria-label="Page"
        size="sm"
        padding="sm"
        {...{ 'data-fkc-size': 'xl', 'data-fkc-padding': 'lg' }}
      />
    );
    const container = screen.getByRole('main', { name: 'Page' });
    expect(container.getAttribute('data-fkc-size')).toBe('sm');
    expect(container.getAttribute('data-fkc-padding')).toBe('sm');
  });

  it('shrinks inside a narrow parent and wraps long unbroken content', () => {
    const base = rule('.fkc-container');
    expect(base).toContain('min-inline-size: 0');
    expect(base).toContain('overflow-wrap: anywhere');
  });

  it('owns the default cap and gutter in one place', () => {
    const base = rule('.fkc-container');
    expect(base).not.toContain('max-inline-size:');
    expect(base).not.toContain('padding-inline:');
  });

  it('resets padding to a hard zero for padding="none"', () => {
    expect(rule('.fkc-container[data-fkc-padding="none"]')).toContain('padding-inline: 0;');
  });

  it('shows a focus ring when the container is focusable', () => {
    const focus = rule('.fkc-container:focus-visible');
    expect(focus).toContain('box-shadow: var(--fkc-focus-ring)');

    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight');
  });
});

describe('Container — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Container: { size: 'sm', padding: 'none' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Container data-testid="root" />
      </ForgeKCProvider>
    );
    let el = screen.getByTestId('root');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    expect(el.getAttribute('data-fkc-padding')).toBe('none');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Container data-testid="root" size="xl" />
      </ForgeKCProvider>
    );
    el = screen.getByTestId('root');
    expect(el.getAttribute('data-fkc-size')).toBe('xl');
  });

  it('puts classNames.root on the root', () => {
    render(<Container data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-container named-root');
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    render(<Container data-testid="root" unstyled className="app" />);
    const el = screen.getByTestId('root');
    expect(el.className).toBe('app');
    expect(el.className).not.toContain('fkc-container');
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
  });

  it('forwards style to the root', () => {
    render(<Container data-testid="root" style={{ marginTop: 4 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.marginTop).toBe('4px');
  });
});
