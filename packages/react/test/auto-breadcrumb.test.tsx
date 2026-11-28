import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { AnchorHTMLAttributes } from 'react';
import { AutoBreadcrumb } from '../src';

afterEach(cleanup);

const routes = [
  { path: '/docs', label: 'Documentation' },
  { path: '/docs/components', label: 'Components', href: '/library' }
];

describe('T8.5 — AutoBreadcrumb', () => {
  it('renders only the root on the home path', () => {
    render(<AutoBreadcrumb pathname="/" />);
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const home = screen.getByText('Home').closest('.fkc-breadcrumb__text')!;
    expect(nav.contains(home)).toBe(true);
    expect(home.tagName).toBe('SPAN');
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link', { name: 'Home' })).toBeNull();
  });

  it('builds cumulative links, route labels and humanised unknown segments', () => {
    render(
      <AutoBreadcrumb pathname="/docs/components/release_notes?tab=1#top" routes={routes} />
    );
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Documentation' }).getAttribute('href')).toBe(
      '/docs'
    );
    expect(screen.getByRole('link', { name: 'Components' }).getAttribute('href')).toBe(
      '/library'
    );
    const current = screen.getByText('Release Notes').closest('.fkc-breadcrumb__text')!;
    expect(current.tagName).toBe('SPAN');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link', { name: 'Release Notes' })).toBeNull();
  });

  it('accepts a root override and a root route', () => {
    const { unmount } = render(
      <AutoBreadcrumb pathname="/docs" routes={routes} root={{ label: 'Start', href: '/start' }} />
    );
    expect(screen.getByRole('link', { name: 'Start' }).getAttribute('href')).toBe('/start');
    unmount();

    render(
      <AutoBreadcrumb
        pathname="/docs"
        routes={[{ path: '/', label: 'Portal', href: '/portal' }, ...routes]}
      />
    );
    expect(screen.getByRole('link', { name: 'Portal' }).getAttribute('href')).toBe('/portal');
  });

  it('repairs invalid percent-encoding instead of rendering it verbatim', () => {
    render(<AutoBreadcrumb pathname="/bad%zz" />);
    const current = screen.getByText('Bad Zz').closest('.fkc-breadcrumb__text')!;
    expect(current.textContent).toBe('Bad Zz');
    expect(screen.getByRole('navigation').textContent).not.toContain('%');
  });

  it('capitalises first letters outside ASCII', () => {
    render(<AutoBreadcrumb pathname="/über/straße" />);
    expect(screen.getByRole('link', { name: 'Über' }).getAttribute('href')).toBe('/über');
    expect(
      screen.getByText('Straße').closest('.fkc-breadcrumb__text')!.getAttribute('aria-current')
    ).toBe('page');
  });

  it('forwards maxItems and the router link component', () => {
    const RouterLink = ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a data-router="1" href={href} {...rest}>
        {children}
      </a>
    );
    render(
      <AutoBreadcrumb
        pathname="/a/b/c"
        routes={[
          { path: '/a', label: 'A' },
          { path: '/a/b', label: 'B' }
        ]}
        maxItems={2}
        linkComponent={RouterLink}
      />
    );
    expect(screen.getByRole('button', { name: /Show path/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('data-router')).toBe('1');
    expect(screen.getByRole('link', { name: 'B' }).getAttribute('data-router')).toBe('1');
    expect(
      screen.getByText('C').closest('.fkc-breadcrumb__text')!.getAttribute('aria-current')
    ).toBe('page');
    expect(screen.queryByRole('link', { name: 'C' })).toBeNull();
  });
});
