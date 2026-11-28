'use client';

import {
  Component,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode
} from 'react';
import { ForgeKCContext, Skeleton } from '@forgekc/react';
import type { PreviewProps } from './previews/shell';
import type { ExampleArgs } from '@/lib/example-code';
import { apiLoaders } from '@/lib/api-loaders.generated';

/** A failed preview must leave the neutral placeholder in place. */
class PreviewBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** A preview that renders nothing is treated like a failed one: keep the skeleton. */
function WatchedPreview({ children, onEmpty }: { children: ReactNode; onEmpty: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.childNodes.length === 0) onEmpty();
  }, [onEmpty]);
  return (
    <div ref={ref} className="site-component-thumb__preview">
      {children}
    </div>
  );
}

/** Components that need a wide canvas: they lay out larger and are scaled further down. */
const WIDE = new Set([
  'AppShell', 'Charts', 'Command', 'DataTable', 'FileExplorer', 'FilterBar', 'Flow', 'Gantt', 'Grid',
  'Hierarchy', 'Kanban', 'Menubar', 'Navbar', 'Pipeline', 'Resizable', 'RichTextEditor', 'Scheduler',
  'Sidebar', 'Timeline', 'TransferList', 'Tree', 'Carousel', 'ScrollArea', 'Toolbar', 'Tabs', 'Stepper'
]);

/**
 * A quiet, non-interactive live example for one card of /docs/components.
 * The preview module (and its per-component chunk) is imported only once the
 * card comes near the viewport, so the index page's First Load JS stays small.
 */
export function ComponentThumb({ name }: { name: string }) {
  // The thumbnail is inert, so its example must not register global keyboard shortcuts: they
  // would collide with the page's own (Mod+\ of the site sidebar) and make the example throw.
  const parent = useContext(ForgeKCContext);
  const quiet = useMemo(() => ({ ...parent, shortcuts: undefined }), [parent]);
  const hostRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [Preview, setPreview] = useState<ComponentType<PreviewProps> | null>(null);
  const [fallback, setFallback] = useState<ExampleArgs | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport || failed || Preview) return;
    let cancelled = false;
    // The first story example gives the preview the same arguments the component page uses.
    const loadApi = apiLoaders[name]?.() ?? Promise.resolve(undefined);
    Promise.all([import('./component-preview'), loadApi.catch(() => undefined)])
      .then(([{ ComponentPreview }, api]) => {
        if (cancelled) return;
        type Slice = { examples?: { args?: ExampleArgs }[] };
        const mod = api as (Slice & { default?: Slice }) | undefined;
        setFallback((mod?.default ?? mod)?.examples?.[0]?.args);
        setPreview(() => ComponentPreview as ComponentType<PreviewProps>);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [nearViewport, failed, Preview, name]);

  return (
    <div
      className="site-component-thumb"
      ref={hostRef}
      aria-hidden="true"
      inert
      data-wide={WIDE.has(name) ? '' : undefined}
    >
      {!nearViewport || failed || !Preview ? (
        <div className="site-component-thumb__placeholder">
          <Skeleton preset="rect" width="100%" height="100%" />
        </div>
      ) : (
        <ForgeKCContext.Provider value={quiet}>
          <PreviewBoundary onError={fail}>
            <WatchedPreview onEmpty={fail}>
              <Preview name={name} fallback={fallback} />
            </WatchedPreview>
          </PreviewBoundary>
        </ForgeKCContext.Provider>
      )}
    </div>
  );
}
