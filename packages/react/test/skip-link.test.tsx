/** Spec tests — SkipLink customization contract. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { ForgeKCProvider, SkipLink } from '../src';

afterEach(cleanup);

describe('SkipLink — customization contract', () => {
  it('fills href from components.defaults.SkipLink', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { SkipLink: { href: '#content' } } } }}>
        <SkipLink />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href')).toBe('#content');
  });

  it('puts classNames.root on the root', () => {
    render(<SkipLink classNames={{ root: 'app-skip' }} />);
    expect(screen.getByRole('link').className).toBe('fkc-skip-link app-skip');
  });

  it('unstyled removes the base class but keeps the destination', () => {
    render(<SkipLink unstyled className="app-skip" />);
    const link = screen.getByRole('link');
    expect(link.className).toBe('app-skip');
    expect(link.getAttribute('href')).toBe('#main');
  });

  it('puts style on the root', () => {
    render(<SkipLink style={{ marginTop: 4 }} />);
    expect((screen.getByRole('link') as HTMLElement).style.marginTop).toBe('4px');
  });
});
