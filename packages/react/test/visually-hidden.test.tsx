/** VisuallyHidden — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { VisuallyHidden, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('VisuallyHidden — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { VisuallyHidden: { as: 'div' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <VisuallyHidden data-testid="root">Hidden</VisuallyHidden>
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').tagName).toBe('DIV');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <VisuallyHidden data-testid="root" as="span">Hidden</VisuallyHidden>
      </ForgeKCProvider>
    );
    expect(screen.getByTestId('root').tagName).toBe('SPAN');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<VisuallyHidden data-testid="root" classNames={{ root: 'named-root' }} />);
    expect(screen.getByTestId('root').className).toBe('fkc-visually-hidden named-root');
  });

  it('unstyled removes the base class but keeps rest props', () => {
    render(<VisuallyHidden data-testid="root" unstyled className="app" aria-hidden="true" />);
    const root = screen.getByTestId('root');
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-visually-hidden');
    expect(root.getAttribute('aria-hidden')).toBe('true');
  });

  it('forwards style to the root', () => {
    render(<VisuallyHidden data-testid="root" style={{ order: 1 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.order).toBe('1');
  });
});
