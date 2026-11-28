'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { Drawer } from './Drawer';
import { useMediaQuery } from './Nav/use-container-width';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export interface AppShellSkipLink {
  href: string;
  label: string;
}

export type AppShellLayout = 'scroll' | 'default' | 'fixed';

/** Real parts of the component, from the `fkc-app-shell__*` classes it renders. */
export type AppShellPart =
  | 'skip'
  | 'header'
  | 'body'
  | 'sidebar'
  | 'main'
  | 'aside'
  | 'footer'
  | 'toggle'
  | 'drawer';
type AppShellPartsProps = PartsProps<AppShellPart>;

export interface AppShellProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className'>,
    AppShellPartsProps {
  /** Top navigation (a Navbar). It supplies the banner landmark, so the shell never nests it in a header. */
  navbar?: ReactNode;
  /** Header content after the navbar, or its own `<header>` landmark when there is no navbar. */
  header?: ReactNode;
  sidebar?: ReactNode;
  /** Complementary column after the main content (below it on narrow screens). */
  aside?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  mainId?: string;
  skipLinks?: AppShellSkipLink[];
  stickyHeader?: boolean;
  /** `scroll` (default) keeps normal document scrolling; `fixed` is the framed, 100dvh shell. */
  layout?: AppShellLayout;
  /** Text color, feeding `--fkc-app-shell-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-app-shell-bg`. */
  background?: string;
  /** Per-part class names: root, skip, header, body, sidebar, main, aside, footer, toggle and drawer. */
  classNames?: Partial<Record<AppShellPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<AppShellPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('appShell');
/** The shell is the page frame, so viewport breakpoints are the correct signal here. */
const MOBILE_QUERY = '(max-width: 47.99rem)';

/** The full-viewport page frame with landmarks and skip links. */
export function AppShell(inputProps: AppShellProps) {
  const props = useDefaults('AppShell', inputProps);
  const part = useParts<AppShellPart>('app-shell', props);
  const {
    navbar,
    header,
    sidebar,
    aside,
    footer,
    children,
    mainId = 'main',
    skipLinks,
    stickyHeader = false,
    layout = 'scroll',
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('AppShell', rootRef, color, background);
  const mobile = useMediaQuery(MOBILE_QUERY) === true;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerId = useId();
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const positions = useRef(new Map<string, number>());
  const lastPath = useRef<string>('');

  const links =
    skipLinks ??
    [
      {
        href: `#${mainId}`,
        label: texts?.['appShell.skipToContent'] ?? DEFAULT_TEXTS.skipToContent
      }
    ];
  const sidebarLabel = texts?.['appShell.sidebarLabel'] ?? DEFAULT_TEXTS.sidebarLabel;
  const asideLabel = texts?.['appShell.asideLabel'] ?? DEFAULT_TEXTS.asideLabel;
  const toggleLabel = texts?.['appShell.toggleSidebar'] ?? DEFAULT_TEXTS.toggleSidebar;
  const drawerSidebar = Boolean(sidebar) && mobile;

  // The drawer owns focus while open; returning it here keeps the toggle the single
  // keyboard entry point even when the exit transition unmounts the dialog first.
  useEffect(() => {
    if (drawerOpen) {
      wasOpen.current = true;
      return;
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      toggleRef.current?.focus();
    }
  }, [drawerOpen]);

  // Save the main scroll offset per route and restore it when the route changes (including
  // back/forward). A route without a saved offset starts at the top.
  const pathOf = () =>
    typeof window === 'undefined' ? '' : `${window.location.pathname}${window.location.search}`;

  useEffect(() => {
    lastPath.current = pathOf();
    const main = mainRef.current;
    if (!main) return;

    const save = () => positions.current.set(lastPath.current, main.scrollTop);
    const restore = () => {
      const path = pathOf();
      const top = positions.current.get(path) ?? 0;
      main.scrollTop = top;
      if (typeof window.scrollTo === 'function') window.scrollTo(0, top);
      lastPath.current = path;
    };
    main.addEventListener('scroll', save, { passive: true });
    window.addEventListener('popstate', restore);
    return () => {
      main.removeEventListener('scroll', save);
      window.removeEventListener('popstate', restore);
    };
  }, []);

  // Children changing is the signal a host router rendered a new page.
  useEffect(() => {
    const path = pathOf();
    if (path === lastPath.current) return;
    const top = positions.current.get(path) ?? 0;
    if (mainRef.current) mainRef.current.scrollTop = top;
    lastPath.current = path;
  });

  return withTooltip(
    <div
      {...rest}
      {...part('root', { style: colorStyle('app-shell', color, background) })}
      ref={rootRef}
      data-fkc-sidebar={sidebar ? '' : undefined}
      data-fkc-aside={aside ? '' : undefined}
      data-fkc-sticky={stickyHeader ? '' : undefined}
      data-fkc-layout={layout}
      data-fkc-drawer={drawerSidebar ? '' : undefined}
    >
      {links.map((link) => (
        <a key={`${link.href}-${link.label}`} {...part('skip')} href={link.href}>
          {link.label}
        </a>
      ))}
      {navbar || header || drawerSidebar ? (
        <div {...part('header')}>
          {drawerSidebar ? (
            <button
              ref={toggleRef}
              type="button"
              {...part('toggle')}
              aria-label={toggleLabel}
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerOpen((open) => !open)}
            >
              <span className={unstyled ? undefined : 'fkc-app-shell__toggle-icon'} aria-hidden="true">
                ☰
              </span>
            </button>
          ) : null}
          {navbar}
          {header ? (
            <header className={unstyled ? undefined : 'fkc-app-shell__banner'}>{header}</header>
          ) : null}
        </div>
      ) : null}
      <div {...part('body')}>
        {sidebar && !drawerSidebar ? (
          <aside {...part('sidebar')} aria-label={sidebarLabel}>
            {sidebar}
          </aside>
        ) : null}
        <main id={mainId} ref={mainRef} {...part('main')} tabIndex={-1}>
          {children}
        </main>
        {aside ? (
          <aside {...part('aside')} aria-label={asideLabel}>
            {aside}
          </aside>
        ) : null}
      </div>
      {drawerSidebar ? (
        <div id={drawerId} className={unstyled ? undefined : 'fkc-app-shell__drawer-host'}>
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            title={sidebarLabel}
            side="start"
            size="md"
            returnFocus={toggleRef}
            className={part('drawer').className}
          >
            <div className={unstyled ? undefined : 'fkc-app-shell__drawer-content'}>{sidebar}</div>
          </Drawer>
        </div>
      ) : null}
      {footer ? <footer {...part('footer')}>{footer}</footer> : null}
    </div>,
    tooltip
  );
}

AppShell.displayName = 'AppShell';
