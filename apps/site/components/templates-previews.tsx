'use client';

import dynamic from 'next/dynamic';
import { useState, type ComponentType, type ReactNode } from 'react';
import { ConfirmProvider, ToastProvider } from '@forgekc/react';

const Skeleton = () => <div className="site-templates__loading" />;

const load = (importer: () => Promise<{ default: ComponentType }>) => dynamic(importer, { ssr: false, loading: Skeleton });

/** One lazy chunk per screen: a preview costs nothing until it is on the page. */
export const PREVIEWS: Record<string, ComponentType> = {
  agenda: load(() => import('@templates/screens/agenda/Screen')),
  'file-manager': load(() => import('@templates/screens/file-manager/Screen')),
  inbox: load(() => import('@templates/screens/inbox/Screen')),
  kanban: load(() => import('@templates/screens/kanban/Screen')),
  wizard: load(() => import('@templates/screens/wizard/Screen')),
  'crud-list': load(() => import('@templates/screens/crud-list/Screen')),
  dashboard: load(() => import('@templates/screens/dashboard/Screen')),
  error: load(() => import('@templates/screens/error/Screen')),
  'forgot-password': load(() => import('@templates/screens/forgot-password/Screen')),
  login: load(() => import('@templates/screens/login/Screen')),
  maintenance: load(() => import('@templates/screens/maintenance/Screen')),
  profile: load(() => import('@templates/screens/profile/Screen')),
  'record-detail': load(() => import('@templates/screens/record-detail/Screen')),
  register: load(() => import('@templates/screens/register/Screen')),
  settings: load(() => import('@templates/screens/settings/Screen'))
};

const AdminApp = dynamic(() => import('@templates/admin/AdminApp'), { ssr: false, loading: Skeleton });

/** The admin starter with its location kept in state, so the links work inside the preview. */
function AdminPreview() {
  const [path, setPath] = useState('/');
  return <AdminApp path={path} navigate={setPath} />;
}

/** Every preview runs with the providers a real app would have. */
export function Preview({ id, tall }: { id: string; tall?: boolean }): ReactNode {
  const Screen = id === 'admin' ? AdminPreview : PREVIEWS[id];
  if (!Screen) return null;
  return (
    <div className={tall ? 'site-templates__frame site-templates__frame--tall' : 'site-templates__frame'}>
      <ToastProvider>
        <ConfirmProvider>
          <Screen />
        </ConfirmProvider>
      </ToastProvider>
    </div>
  );
}
