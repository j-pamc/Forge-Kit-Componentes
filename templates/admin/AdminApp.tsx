'use client';

import type { AnchorHTMLAttributes, ReactElement } from 'react';
import { Fragment } from 'react';
import { AppShell, Avatar, Button, Icon, Navbar, Sidebar } from '@forgekc/react';
import { useTexts } from '../i18n';
import { texts } from './texts';
import Dashboard from '../screens/dashboard/Screen';
import CrudList from '../screens/crud-list/Screen';
import RecordDetail from '../screens/record-detail/Screen';
import Profile from '../screens/profile/Screen';
import Settings from '../screens/settings/Screen';
import ErrorScreen from '../screens/error/Screen';
import Login from '../screens/login/Screen';
import Register from '../screens/register/Screen';
import ForgotPassword from '../screens/forgot-password/Screen';
import Maintenance from '../screens/maintenance/Screen';
import Kanban from '../screens/kanban/Screen';
import Agenda from '../screens/agenda/Screen';
import Inbox from '../screens/inbox/Screen';
import FileManager from '../screens/file-manager/Screen';

export interface AdminAppProps {
  /** Current location, for example `/projects`. Keep it in your router or in state. */
  path: string;
  /** Called with the destination when a link or a screen asks to move. */
  navigate: (path: string) => void;
}

/** Pages that live outside the admin shell: no sidebar, no header. */
const BARE = ['/login', '/register', '/forgot-password', '/maintenance'];

/** A link that moves through `navigate`, so it works with any router or none. */
function makeLink(navigate: (path: string) => void) {
  return function AdminLink({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
    return (
      <a
        {...rest}
        href={href}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0 || !href) return;
          event.preventDefault();
          navigate(href);
        }}
      />
    );
  };
}

export default function AdminApp({ path, navigate }: AdminAppProps) {
  const t = useTexts(texts);
  const Link = makeLink(navigate);
  const clean = path.replace(/\/+$/, '') || '/';

  const bare: Record<string, ReactElement> = {
    '/login': <Login onSuccess={() => navigate('/')} />,
    '/register': <Register onSuccess={() => navigate('/')} onSignIn={() => navigate('/login')} />,
    '/forgot-password': <ForgotPassword onBack={() => navigate('/login')} />,
    '/maintenance': <Maintenance onRetry={() => navigate('/')} />
  };
  if (BARE.includes(clean)) {
    return (
      <AppShell>
        <div style={{ minBlockSize: '100dvh' }}>{bare[clean]}</div>
      </AppShell>
    );
  }

  const pages: Record<string, ReactElement> = {
    '/': <Dashboard />,
    '/projects': <CrudList />,
    '/board': <Kanban />,
    '/calendar': <Agenda />,
    '/inbox': <Inbox />,
    '/files': <FileManager />,
    '/orders': <RecordDetail onBack={() => navigate('/')} />,
    '/profile': <Profile onEdit={() => navigate('/settings')} />,
    '/settings': <Settings />
  };
  const page = pages[clean] ?? <ErrorScreen kind="not-found" onHome={() => navigate('/')} />;

  const item = (id: string, label: string, href: string, icon: 'home' | 'folder' | 'list' | 'user' | 'settings' | 'columns' | 'calendar' | 'envelope' | 'file') => ({
    id,
    label,
    href,
    icon: <Icon name={icon} size="sm" />,
    current: clean === href
  });

  return (
    <AppShell
      stickyHeader
      header={
        <Navbar
          brand={t.brand}
          brandHref="/"
          linkComponent={Link}
          actions={
            <Fragment>
              <Button variant="ghost" asChild>
                <Link href="/profile" aria-label={t.userMenu}>
                  <Avatar name="Ada Lovelace" size="sm" />
                </Link>
              </Button>
              <Button variant="ghost" onClick={() => navigate('/login')} icon={<Icon name="log-out" size="sm" />}>
                {t.signOut}
              </Button>
            </Fragment>
          }
        />
      }
      sidebar={
        <Sidebar
          title={t.brand}
          linkComponent={Link}
          footer={t.footer}
          groups={[
            {
              id: 'workspace',
              label: t.workspace,
              items: [item('dashboard', t.dashboard, '/', 'home'), item('projects', t.projects, '/projects', 'folder'), item('board', t.board, '/board', 'columns'), item('calendar', t.calendar, '/calendar', 'calendar'), item('inbox', t.inbox, '/inbox', 'envelope'), item('files', t.files, '/files', 'file'), item('orders', t.orders, '/orders', 'list')]
            },
            { id: 'account', label: t.account, items: [item('profile', t.profile, '/profile', 'user'), item('settings', t.settings, '/settings', 'settings')] }
          ]}
        />
      }
    >
      {page}
    </AppShell>
  );
}
