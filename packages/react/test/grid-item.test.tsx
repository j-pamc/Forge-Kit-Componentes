/** GridItem — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { GridItem, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('GridItem — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { GridItem: { span: 3 } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <GridItem data-testid="root" />
      </ForgeKCProvider>
    );
    expect((screen.getByTestId('root') as HTMLElement).style.getPropertyValue('--fkc-grid-span')).toBe('3');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <GridItem data-testid="root" span={5} />
      </ForgeKCProvider>
    );
    expect((screen.getByTestId('root') as HTMLElement).style.getPropertyValue('--fkc-grid-span')).toBe('5');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<GridItem data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-grid-item named-root');
  });

  it('unstyled removes the base class but keeps the span custom property', () => {
    render(<GridItem data-testid="root" unstyled className="app" span={2} />);
    const root = screen.getByTestId('root') as HTMLElement;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-grid-item');
    expect(root.style.getPropertyValue('--fkc-grid-span')).toBe('2');
  });

  it('forwards style to the root', () => {
    render(<GridItem data-testid="root" style={{ order: 3 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.order).toBe('3');
  });
});
