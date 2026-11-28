'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  Icon,
  Navbar,
  ThemeSwitcher,
  type MenuItem,
  type NavbarItem
} from '@forgekc/react';
import { DocsTree } from './docs-sidebar';
import { SiteSearch } from './site-search';
import { SystemControl, VersionControl } from './site-controls';
import { localeLabels, localePath, locales, stripLocale, type Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';
import { SiteLogo } from './site-logo';

/** Both site locales spell it the same way; kept here because the shared copy has no menu entry. */
const menuLabel: Record<Locale, string> = {
  en: 'Menu',
  'pt-AO': 'Menu'
};

const searchText: Record<Locale, {
  label: string;
  placeholder: string;
  empty: string;
  pages: string;
}> = {
  en: {
    label: 'Search the site',
    placeholder: 'Search pages and components…',
    empty: 'No results',
    pages: 'Pages'
  },
  'pt-AO': {
    label: 'Pesquisar o site',
    placeholder: 'Pesquisar páginas e componentes…',
    empty: 'Sem resultados',
    pages: 'Páginas'
  }
};

/** Docs slug (`components/button`) for the sidebar tree, or '' outside the docs. */
function docsActive(pathname: string): string {
  const rest = stripLocale(pathname);
  if (rest === '/docs' || rest === '/docs/') return 'overview';
  if (!rest.startsWith('/docs/')) return '';
  return rest.slice('/docs/'.length).replace(/\/+$/, '');
}

/**
 * Site chrome: the library Navbar, with the docs tree and controls in its mobile drawer.
 * The Command palette is now owned by SiteSearch and is loaded only when search opens;
 * this file composes the Navbar and the ThemeSwitcher around that lazy dialog.
 */
export function SiteHeader({ locale }: { locale: Locale }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { t } = useSiteChrome();
  const copy = searchText[locale];
  const home = locale === 'en' ? '/' : `/${locale}`;
  const docs = `${home === '/' ? '' : home}/docs`;
  const onComponents = pathname.startsWith(`${docs}/components`);
  const onDocs = pathname.startsWith(docs) && !onComponents;
  const onHome = pathname === home || (locale === 'en' && pathname === '/');
  const active = docsActive(pathname);
  const [narrow, setNarrow] = useState(false);

  // The library menu button and drawer belong to the same 48rem breakpoint. Mirror it here so
  // the docs tree and the controls travel with the menu instead of staying in the desktop bar.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 47.99rem)');
    const sync = () => setNarrow(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const languageItems: MenuItem[] = locales.map((candidate) => ({
    id: candidate,
    label: localeLabels[candidate],
    onSelect: () => {
      document.cookie = `fkc-locale=${candidate}; path=/; max-age=31536000; samesite=lax`;
      router.push(localePath(candidate, pathname));
    }
  }));

  const languageControl = (
    <DropdownMenu
      items={languageItems}
      trigger={
        <Button
          variant="ghost"
          size="sm"
          icon={<Icon name="globe" size="sm" />}
          iconEnd={<Icon name="chevron-down" size="sm" />}
        >
          {localeLabels[locale]}
        </Button>
      }
    />
  );

  const sections: NavbarItem[] = [
    { id: 'home', label: t.nav.home, href: home, current: onHome },
    { id: 'docs', label: t.nav.docs, href: docs, current: onDocs },
    { id: 'components', label: t.nav.components, href: `${docs}/components`, current: onComponents }
  ];

  const actions = (
    <>
      <SiteSearch locale={locale} copy={copy} />
      <div className="site-header__controls">
        <SystemControl locale={locale} />
        <VersionControl locale={locale} />
        {languageControl}
        <ThemeSwitcher variant="menu" size="sm" label={t.theme.label} />
      </div>
      {narrow ? null : (
        <Button asChild size="sm">
          <Link href={docs}>{t.landing.primaryCta}</Link>
        </Button>
      )}
      {narrow ? (
        <div className="site-header__tree">
          <DocsTree locale={locale} active={active} drawer />
        </div>
      ) : null}
    </>
  );

  return (
    /* A route change remounts the bar, which also closes the library's mobile drawer. */
    <Navbar
      key={pathname}
      className="site-header"
      sticky
      brand={<SiteLogo />}
      brandHref={home}
      navLabel={t.nav.label}
      menuLabel={menuLabel[locale]}
      moreLabel={menuLabel[locale]}
      linkComponent={Link}
      items={sections}
      actions={actions}
    />
  );
}
