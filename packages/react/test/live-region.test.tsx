/** Spec tests — LiveRegion customization contract. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { ForgeKCProvider, LiveRegion } from '../src';

afterEach(cleanup);

describe('LiveRegion — customization contract', () => {
  it('fills politeness from components.defaults.LiveRegion', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { LiveRegion: { politeness: 'assertive' } } } }}>
        <LiveRegion message="Updated" />
      </ForgeKCProvider>
    );
    const region = screen.getByRole('alert');
    expect(region.getAttribute('aria-live')).toBe('assertive');
  });

  it('puts classNames.root on the root', () => {
    const { container } = render(<LiveRegion classNames={{ root: 'app-live' }}>Hello</LiveRegion>);
    expect((container.firstElementChild as HTMLElement).className).toBe('fkc-live-region app-live');
  });

  it('unstyled removes the base class but keeps role and ARIA', () => {
    const { container } = render(<LiveRegion unstyled className="app-live">Hello</LiveRegion>);
    const region = container.firstElementChild as HTMLElement;
    expect(region.className).toBe('app-live');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.getAttribute('role')).toBe('status');
  });

  it('puts style on the root', () => {
    const { container } = render(<LiveRegion style={{ marginTop: 4 }}>Hello</LiveRegion>);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('4px');
  });
});
