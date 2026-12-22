'use client';

import { useEffect, type ReactNode } from 'react';
import { SiteChromeContext, type SiteChromeValue } from '@/lib/site-chrome-context';
import { SiteProvider } from './site-provider';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { FrameworkNotice } from './site-controls';
import '../app/site-chrome.css';

/** One client chrome per locale, mounted by the route group layout with that locale's copy. */
export function SiteShell({
  children,
  messagePack,
  ...chrome
}: SiteChromeValue & { children: ReactNode; messagePack?: Record<string, string> }) {
  const { locale, t, base } = chrome;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <SiteChromeContext.Provider value={chrome}>
      <SiteProvider locale={locale} texts={messagePack}>
        <a className="site-skip" href="#main">
          {t.skip}
        </a>
        <SiteHeader locale={locale} />
        <FrameworkNotice locale={locale} statusHref={`${base}/docs/status`} />
        <main id="main" tabIndex={-1} className="site-main">
          {children}
        </main>
        <SiteFooter locale={locale} />
      </SiteProvider>
    </SiteChromeContext.Provider>
  );
}
