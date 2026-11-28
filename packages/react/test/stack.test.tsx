/** Stack — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Stack, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Stack — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Stack: { direction: 'row', gap: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Stack data-testid="root" />
      </ForgeKCProvider>
    );
    let root = screen.getByTestId('root');
    expect(root.getAttribute('data-fkc-direction')).toBe('row');
    expect(root.getAttribute('data-fkc-gap')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Stack data-testid="root" direction="column" />
      </ForgeKCProvider>
    );
    root = screen.getByTestId('root');
    expect(root.getAttribute('data-fkc-direction')).toBe('column');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<Stack data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-stack named-root');
  });

  it('unstyled removes the base class but keeps data attributes', () => {
    render(<Stack data-testid="root" unstyled className="app" gap="sm" />);
    const root = screen.getByTestId('root');
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-stack');
    expect(root.getAttribute('data-fkc-gap')).toBe('sm');
  });

  it('forwards style to the root', () => {
    render(<Stack data-testid="root" style={{ order: 1 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.order).toBe('1');
  });
});
