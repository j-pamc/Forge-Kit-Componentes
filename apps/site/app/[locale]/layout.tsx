import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { SiteFrame as SiteShell } from '@/components/site-frame';
import { docsEntries, docsNavItems, footerComponentCount } from '@/lib/docs-tree';
import { texts } from '@/lib/locales';
import { basePath, isLocale, localizedLocales, type Locale } from '@/lib/locale-utils';
// Only this locale's pack is serialized into the page; the registry index is
// never imported on the client (it would bundle fr, es and pt-AO together).
import { ptAO } from '@forgekc/core/locales/pt-AO';

type LocaleParams = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

/** One localized chrome per prefix; switching language remounts the shell with the new copy. */
export default async function LocaleLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  const active: Locale = locale;
  const base = basePath(active);
  return (
    <SiteShell
      locale={active}
      t={texts[active]}
      messagePack={ptAO as Record<string, string>}
      base={base}
      nav={docsNavItems}
      groups={docsEntries(`${base}/docs`)}
      componentCount={footerComponentCount}
    >
      {children}
    </SiteShell>
  );
}
