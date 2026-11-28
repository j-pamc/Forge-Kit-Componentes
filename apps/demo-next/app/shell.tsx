'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell, AutoBreadcrumb, Icon, Sidebar } from '@forgekc/react';
import { DemoNavbar } from './navbar';
import { WORKSPACE_ROUTES } from './workspace/sections';

const SIDEBAR_GROUPS = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      {
        id: 'overview',
        label: 'Overview',
        href: '/workspace',
        icon: <Icon name="home" size="sm" />
      },
      {
        id: 'tasks',
        label: 'Tasks',
        href: '/workspace/tasks',
        icon: <Icon name="check" size="sm" />
      },
      { id: 'team', label: 'Team', href: '/workspace/team', icon: <Icon name="user" size="sm" /> }
    ]
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        href: '/workspace/settings',
        icon: <Icon name="info" size="sm" />
      }
    ]
  }
];

export function DemoShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const inWorkspace = pathname.startsWith('/workspace');

  if (pathname === '/login') {
    return (
      <AppShell>
        <div className="demo-main demo-main--centered">{children}</div>
      </AppShell>
    );
  }

  const sidebar = (
    <Sidebar
      title="Apollo"
      linkComponent={Link}
      groups={SIDEBAR_GROUPS.map((group) => ({
        ...group,
        items: group.items.map((item) => ({ ...item, current: pathname === item.href }))
      }))}
      footer="Apollo workspace"
    />
  );

  return (
    <AppShell
      stickyHeader
      header={<DemoNavbar />}
      sidebar={inWorkspace ? sidebar : undefined}
      className={pathname.startsWith('/workspace/tasks') ? 'demo-shell--fill' : undefined}
    >
      <div className="demo-main">
        {inWorkspace ? (
          <AutoBreadcrumb pathname={pathname} routes={WORKSPACE_ROUTES} linkComponent={Link} />
        ) : null}
        {children}
      </div>
    </AppShell>
  );
}
