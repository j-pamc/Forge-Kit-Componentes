/** Label — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Label, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Label — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Label: { size: 'sm' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Label>Field</Label>
      </ForgeKCProvider>
    );
    expect(container.firstElementChild!.getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    const other = render(
      <ForgeKCProvider config={config}>
        <Label size="md">Field</Label>
      </ForgeKCProvider>
    );
    expect(other.container.firstElementChild!.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.root on the root (the only part)', () => {
    const { container } = render(<Label classNames={{ root: 'named-root' }}>Field</Label>);
    expect(container.firstElementChild!.className).toBe('fkc-label named-root');
  });

  it('unstyled removes the base class but keeps the data attribute', () => {
    const { container } = render(<Label unstyled className="app" size="sm">Field</Label>);
    const root = container.firstElementChild!;
    expect(root.className).toBe('app');
    expect(root.className).not.toContain('fkc-label');
    expect(root.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('forwards style to the root', () => {
    const { container } = render(<Label style={{ marginTop: 3 }}>Field</Label>);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('3px');
  });
});
