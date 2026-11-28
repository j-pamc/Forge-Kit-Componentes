/**
 * Server-only builder for the documentation navigation.
 *
 * The browser receives the resulting plain tree (labels, hrefs and counts)
 * as props from the route layouts. Client components no longer import the
 * docs content index or the catalogue to rebuild it during hydration.
 */

import {
  componentCount,
  componentGroups,
  componentSlug,
  pageLabel,
  pagesOfGroup
} from '@/lib/catalog';
import type { CatalogGroup } from '@/lib/component-list';
import { docsNav } from '@/lib/docs';

/** Flat, label-and-slug-only navigation for breadcrumbs and previous/next links. */
export interface DocsNavItem {
  slug: string;
  label: string;
  kind?: 'components';
}

export const docsNavItems: DocsNavItem[] = docsNav.map(({ slug, label, kind }) => ({
  slug,
  label,
  ...(kind ? { kind } : {})
}));

export interface DocsEntryItem {
  id: string;
  label: string;
  href: string;
}

export interface DocsEntryGroup {
  id: string;
  label?: string;
  items: DocsEntryItem[];
  type?: 'section';
  showCount?: boolean;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

/** The minimal tree the sidebar and the mobile drawer need. */
export function docsEntries(docs: string): DocsEntryGroup[] {
  const entries: DocsEntryGroup[] = [];
  let section = '';
  let pages: DocsEntryItem[] = [];

  const flushPages = () => {
    if (pages.length === 0) return;
    entries.push({ id: `pages:${section}`, items: pages });
    pages = [];
  };

  const groupItems = (group: CatalogGroup): DocsEntryItem[] =>
    pagesOfGroup(group).map((name) => ({
      id: name,
      label: pageLabel(name),
      href: `${docs}/components/${componentSlug(name)}`
    }));

  for (const item of docsNav) {
    if (item.section && item.section !== section) {
      flushPages();
      entries.push({ type: 'section', id: `section:${item.section}`, label: item.section, items: [] });
      section = item.section;
    }

    if (item.kind === 'components') {
      flushPages();
      // The section header already reads "Components": the groups sit right under it instead of
      // inside a second "Components" group with the same name.
      entries.push({
        id: 'components',
        items: [{ id: 'all-components', label: 'All components', href: `${docs}/components` }]
      });
      for (const group of componentGroups) {
        entries.push({
          id: group.id,
          label: group.title,
          items: groupItems(group),
          showCount: true,
          collapsible: true,
          defaultOpen: false
        });
      }
    } else {
      pages.push({ id: item.slug, label: item.label, href: `${docs}/${item.slug}` });
    }
  }
  flushPages();
  return entries;
}

/** Footer note data: the count is computed on the server, not in the browser. */
export const footerComponentCount = componentCount;
