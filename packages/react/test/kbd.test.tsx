/** Kbd — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Kbd, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Kbd — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Kbd: { platform: 'mac' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Kbd keys={['Mod', 'K']} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-kbd')!.textContent).toBe('⌘K');
    unmount();

    const other = render(
      <ForgeKCProvider config={config}>
        <Kbd keys={['Mod', 'K']} platform="other" />
      </ForgeKCProvider>
    );
    expect(other.container.querySelector('.fkc-kbd')!.textContent).toBe('Ctrl+K');
  });

  it('puts classNames.root on the root (the only part)', () => {
    const { container } = render(<Kbd keys={['K']} classNames={{ root: 'named-root' }} />);
    expect(container.querySelector('.fkc-kbd')!.className).toBe('fkc-kbd named-root');
  });

  it('unstyled removes the base class but keeps the text', () => {
    const { container } = render(<Kbd keys={['K']} unstyled className="app" />);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-kbd');
    expect(root.textContent).toBe('K');
  });

  it('forwards style to the root', () => {
    render(<Kbd keys={['K']} data-testid="root" style={{ opacity: 0.5 }} />);
    expect((screen.getByTestId('root') as HTMLElement).style.opacity).toBe('0.5');
  });

  it('feeds colour and surface to their tokens', () => {
    render(<Kbd keys={['K']} data-testid="root" color="#123456" background="#abcdef" />);
    const root = screen.getByTestId('root') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-kbd-fg')).toBe('#123456');
    expect(root.style.getPropertyValue('--fkc-kbd-bg')).toBe('#abcdef');
  });
});
