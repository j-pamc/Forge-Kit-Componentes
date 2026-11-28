/** Heading — customization contract */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Heading, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('Heading — customization contract', () => {
  it('applies the provider default and lets a prop win', () => {
    const config = { components: { defaults: { Heading: { size: 'xl' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Heading level={2}>Title</Heading>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('heading', { level: 2 }).getAttribute('data-fkc-size')).toBe('xl');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Heading level={2} size="sm">Title</Heading>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('heading', { level: 2 }).getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.root on the root (the only part)', () => {
    render(<Heading level={1} classNames={{ root: 'named-root' }}>Title</Heading>);
    expect(screen.getByRole('heading', { level: 1 }).className).toBe('fkc-heading named-root');
  });

  it('unstyled removes the base class but keeps the data attribute', () => {
    render(<Heading level={3} unstyled className="app" size="lg">Title</Heading>);
    const heading = screen.getByRole('heading', { level: 3 });
    expect(heading.className).toBe('app');
    expect(heading.className).not.toContain('fkc-heading');
    expect(heading.getAttribute('data-fkc-size')).toBe('lg');
  });

  it('forwards style to the root', () => {
    render(<Heading level={1} style={{ marginTop: 4 }}>Title</Heading>);
    expect((screen.getByRole('heading', { level: 1 }) as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds a colour to --fkc-heading-fg', () => {
    render(<Heading level={1} color="#123456">Title</Heading>);
    expect((screen.getByRole('heading', { level: 1 }) as HTMLElement).style.getPropertyValue('--fkc-heading-fg')).toBe('#123456');
  });
});
