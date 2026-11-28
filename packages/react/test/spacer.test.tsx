/** Spacer — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Spacer, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Spacer — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Spacer: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Spacer data-testid="root" />
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Spacer data-testid="root" size="sm" />
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<Spacer data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-spacer named-root');
  });

  it('unstyled removes the base class but keeps the data attribute', () => {
    render(<Spacer data-testid="root" unstyled className="app" />);
    const root = screen.getByTestId('root');
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-spacer');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
    expect(root.getAttribute('aria-hidden')).toBe('true');
  });

  it('forwards style to the root', () => {
    render(<Spacer data-testid="root" style={{ marginTop: 4 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.marginTop).toBe('4px');
  });
});
