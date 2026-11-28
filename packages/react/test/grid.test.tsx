/** Grid — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Grid, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Grid — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Grid: { columns: 6 } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Grid data-testid="root" />
      </ForgeKCProvider>
    );
    expect((screen.getByTestId('root') as HTMLElement).style.getPropertyValue('--fkc-grid-columns')).toBe('6');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Grid data-testid="root" columns={4} />
      </ForgeKCProvider>
    );
    expect((screen.getByTestId('root') as HTMLElement).style.getPropertyValue('--fkc-grid-columns')).toBe('4');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<Grid data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-grid named-root');
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    render(<Grid data-testid="root" unstyled className="app" gap="sm" />);
    const root = screen.getByTestId('root');
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-grid');
    expect(root.getAttribute('data-fkc-gap')).toBe('sm');
  });

  it('forwards style to the root', () => {
    render(<Grid data-testid="root" style={{ order: 2 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.order).toBe('2');
  });
});
