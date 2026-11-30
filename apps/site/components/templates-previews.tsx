'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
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

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>{children}</ConfirmProvider>
    </ToastProvider>
  );
}

/** Every preview runs with the providers a real app would have. `viewport` narrows the frame to a tablet or phone width. */
export function Preview({ id, tall, viewport = 'desktop' }: { id: string; tall?: boolean; viewport?: PreviewViewport }): ReactNode {
  const Screen = id === 'admin' ? AdminPreview : PREVIEWS[id];
  if (!Screen) return null;
  return (
    <div className="site-templates__stage" data-viewport={viewport}>
      <div className={tall ? 'site-templates__frame site-templates__frame--tall' : 'site-templates__frame'}>
        <Providers>
          <Screen />
        </Providers>
      </div>
    </div>
  );
}

/** Width the thumbnail screen is laid out at before it is scaled down to the card. */
const THUMB_WIDTH = 1024;

/**
 * A still, scaled-down picture of a screen for the gallery: laid out at desktop width, shrunk to the
 * card, hidden from assistive tech and inert. It mounts only when it comes near the viewport.
 */
export function Thumbnail({ id }: { id: string }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [scale, setScale] = useState(0.3);
  const Screen = PREVIEWS[id];

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const resize = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / THUMB_WIDTH);
    });
    resize.observe(node);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          seen.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    seen.observe(node);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, []);

  if (!Screen) return null;
  return (
    <div ref={ref} className="site-templates__thumb" aria-hidden="true" inert>
      {visible ? (
        <div className="site-templates__thumb-canvas" style={{ inlineSize: THUMB_WIDTH, transform: `scale(${scale})` }}>
          <Providers>
            <Screen />
          </Providers>
        </div>
      ) : null}
    </div>
  );
}
