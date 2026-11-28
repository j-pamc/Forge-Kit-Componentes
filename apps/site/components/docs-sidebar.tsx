'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sidebar, type SidebarProps } from '@forgekc/react';
import type { DocsEntryGroup } from '@/lib/docs-tree';
import { basePath, type Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

export interface DocsSidebarProps {
  locale: Locale;
  /** Overrides the slug derived from the pathname: `overview`, `css`, `components/<slug>`. */
  active?: string;
  /** The copy inside the header drawer: no sticky box or nested mobile drawer there. */
  drawer?: boolean;
}

type DocsEntry = NonNullable<SidebarProps['groups']>[number];

const menuLabel: Record<Locale, string> = {
  en: 'Documentation menu',
  'pt-AO': 'Menu da documentação'
};

const filterLabel: Record<Locale, string> = {
  en: 'Filter',
  'pt-AO': 'Filtrar'
};

const noResults: Record<Locale, string> = {
  en: 'No results',
  'pt-AO': 'Sem resultados'
};

/** The href of the current page, used by the library to mark and reveal the active item. */
export function docsHref(active: string, docs: string): string | undefined {
  if (!active) return undefined;
  if (active.startsWith('components/')) return `${docs}/components/${active.slice('components/'.length)}`;
  if (active === 'components') return `${docs}/components`;
  return `${docs}/${active}`;
}

/** Docs slug from the pathname: `overview`, `css`, `components/<slug>`, or '' outside the docs. */
export function docsSlug(pathname: string, locale: Locale): string {
  const prefix = basePath(locale);
  const rest = prefix && pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname;
  if (rest === '/docs' || rest === '/docs/') return 'overview';
  if (!rest.startsWith('/docs/')) return '';
  return rest.slice('/docs/'.length).replace(/\/+$/, '');
}

/**
 * The tree is built by `lib/docs-tree` on the server from the docsNav index
 * and the componentGroups catalogue. It arrives as plain entries: section
 * labels (`type: 'section'`), item labels, hrefs and `showCount: true` flags —
 * never the docs bodies, mode snippets or redirect aliases. componentCount is passed too.
 */
function asSidebarGroups(groups: DocsEntryGroup[]): DocsEntry[] {
  return groups as unknown as DocsEntry[];
}

/** The library sidebar renders the whole docs tree; the mobile drawer reuses the same data. */
export function DocsSidebar({ locale, active, drawer = false }: DocsSidebarProps) {
  const { groups, componentCount } = useSiteChrome();
  const pathname = usePathname() ?? '/';
  const docs = `${basePath(locale)}/docs`;

  return (
    <Sidebar
      className="site-docs-sidebar"
      groups={asSidebarGroups(groups)}
      navLabel={menuLabel[locale]}
      linkComponent={Link}
      filter
      filterLabel={filterLabel[locale]}
      filterPlaceholder={filterLabel[locale]}
      noResultsLabel={noResults[locale]}
      activeHref={docsHref(active ?? docsSlug(pathname, locale), docs)}
      defaultGroupOpen={false}
      showCount={false}
      shortcut={false}
      persist={drawer ? undefined : `docs:${locale}`}
      sticky={!drawer}
      drawerBelow={drawer ? undefined : 768}
      footer={<p className="site-docs-sidebar-note">React stable · {componentCount} components</p>}
    />
  );
}

/**
 * Shared frame of every docs route: the sidebar is rendered once by the docs layout,
 * so moving between pages keeps its scroll position and open groups.
 */
export function DocsFrame({ locale, children }: { locale: Locale; children: ReactNode }) {
  const slug = docsSlug(usePathname() ?? '/', locale);
  // Pages without an "On this page" index use the two-column grid, so no empty column is left.
  const variant = slug === 'components' || slug === 'icons' ? 'site-docs-layout--two' : 'site-docs-layout--toc';
  return (
    <div className={`site-docs-layout ${variant}`}>
      <DocsSidebar locale={locale} />
      {children}
    </div>
  );
}

/** Filter plus the full documentation tree, reused by the mobile menu drawer in the header. */
export { DocsSidebar as DocsTree };
