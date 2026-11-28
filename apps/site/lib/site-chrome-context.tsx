'use client';

import { createContext, useContext } from 'react';
import type { DocsEntryGroup, DocsNavItem } from '@/lib/docs-tree';
import type { SiteTexts } from '@/lib/locales';
import type { Locale } from '@/lib/locale-utils';

/**
 * The server-rendered site chrome props: one locale's copy and the minimal
 * navigation tree. Everything under SiteShell reads this instead of importing
 * `lib/locales` or `lib/catalog`, so the other locale and the data-heavy
 * indexes never enter a First Load JS chunk.
 */
export interface SiteChromeValue {
  locale: Locale;
  t: SiteTexts;
  /** '' for English, '/pt-AO' otherwise. */
  base: string;
  /** Flat docs navigation for breadcrumbs and previous/next links. */
  nav: DocsNavItem[];
  /** Labels, hrefs and counts for the docs sidebar and mobile drawer. */
  groups: DocsEntryGroup[];
  /** Total component count for the sidebar footer. */
  componentCount: number;
}

export const SiteChromeContext = createContext<SiteChromeValue | null>(null);

export function useSiteChrome(): SiteChromeValue {
  const value = useContext(SiteChromeContext);
  if (!value) throw new Error('Site chrome props are missing: render inside SiteShell.');
  return value;
}
