/** One URL rule for every component that renders a link from data (shared/sanitize.ts). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { forwardRef, type AnchorHTMLAttributes, type ReactElement } from 'react';
import { Breadcrumb, Link, ListGroup, Nav, Navbar, NotificationCenter, Sidebar } from '../src';
import { Gantt } from '../src/Gantt';
import { Kanban } from '../src/Kanban';
import { Scheduler } from '../src/Scheduler';
import { isAbsoluteLinkUrl, isSafeLinkUrl, safeHref } from '../src/shared/sanitize';

/** Like a router link: it throws without an href. */
const RouterLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  function RouterLink(props, ref) {
    if (props.href === undefined) throw new Error('href is required');
    return <a {...props} ref={ref} data-router="" />;
  }
);

const COMPONENTS: Record<string, (href: string) => ReactElement> = {
  Link: (href) => <Link href={href}>Target</Link>,
  Nav: (href) => <Nav items={[{ id: 'a', label: 'Target', href }]} />,
  'Nav with a router link': (href) => (
    <Nav items={[{ id: 'a', label: 'Target', href }]} linkComponent={RouterLink} />
  ),
  Navbar: (href) => <Navbar items={[{ id: 'a', label: 'Target', href }]} />,
  'Navbar brand': (href) => <Navbar brand="Target" brandHref={href} items={[]} />,
  Sidebar: (href) => <Sidebar items={[{ id: 'a', label: 'Target', href }]} />,
  ListGroup: (href) => <ListGroup items={[{ id: 'a', title: 'Target', href }]} />,
  Breadcrumb: (href) => <Breadcrumb items={[{ label: 'Target', href }, { label: 'Here' }]} />,
  'Breadcrumb with a router link': (href) => (
    <Breadcrumb items={[{ label: 'Target', href }, { label: 'Here' }]} linkComponent={RouterLink} />
  ),
  Kanban: (href) => (
    <Kanban
      columns={[{ id: 'todo', title: 'To do' }]}
      items={[{ id: 'a', columnId: 'todo', title: 'Target', href }]}
    />
  ),
  NotificationCenter: (href) => (
    <NotificationCenter items={[{ id: 'a', title: 'Target', href }]} />
  )
};

const linkIn = () =>
  Array.from(document.querySelectorAll('a')).find((a) => a.textContent?.includes('Target'));

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('links from data', () => {
  for (const [name, view] of Object.entries(COMPONENTS)) {
    it(`${name} drops a script URL and keeps the label`, () => {
      for (const href of ['javascript:alert(1)', ' java\nscript:alert(1)', 'data:text/html,x']) {
        render(view(href));
        expect(linkIn(), href).toBeTruthy();
        expect(linkIn()!.hasAttribute('href'), href).toBe(false);
        cleanup();
      }
    });

    it(`${name} keeps phone, relative and web URLs`, () => {
      for (const href of ['tel:+244900000000', 'sms:+244900000000', '/tasks', '#top', 'https://example.com/a']) {
        render(view(href));
        expect(linkIn()?.getAttribute('href')).toBe(href);
        cleanup();
      }
    });
  }

  it('Scheduler does not navigate to a script URL', () => {
    render(
      <Scheduler
        view="agenda"
        defaultDate="2026-11-12"
        items={[
          { id: 'a', title: 'Target', start: '2026-11-12T09:00', end: '2026-11-12T10:00', href: 'javascript:alert(1)' }
        ]}
      />
    );
    fireEvent.click(document.querySelector('[data-fkc-event="a"]')!);
    expect(vi.mocked(console.error).mock.calls.flat().join(' ')).toContain('dropped an unsafe href');
  });

  it('Gantt drops a script URL in the task details', () => {
    render(
      <Gantt
        items={[{ id: 'a', name: 'Target', start: '2026-11-12', end: '2026-11-14', href: 'javascript:alert(1)' }]}
        defaultSelected="a"
      />
    );
    expect(document.querySelector('a[href^="javascript"]')).toBeNull();
  });
});

describe('URL rules', () => {
  it('keeps phone links out of rendered content', () => {
    expect(safeHref('tel:+244900000000')).toBe('tel:+244900000000');
    expect(isSafeLinkUrl('tel:+244900000000')).toBe(false);
    expect(isSafeLinkUrl('/docs')).toBe(true);
  });

  it('asks the link dialog for a full URL', () => {
    expect(isAbsoluteLinkUrl('https://example.com')).toBe(true);
    expect(isAbsoluteLinkUrl('/docs')).toBe(false);
    expect(isAbsoluteLinkUrl('javascript:alert(1)')).toBe(false);
  });
});
