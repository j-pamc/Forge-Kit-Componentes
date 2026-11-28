'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { SiteChromeContext, type SiteChromeValue } from '@/lib/site-chrome-context';

/** Loads the chrome as its own chunk; the page HTML is still server-rendered. */
const SiteShell = dynamic(() => import('./site-shell').then((module) => module.SiteShell));

export function SiteFrame({
  children,
  messagePack,
  ...chrome
}: SiteChromeValue & { children: ReactNode; messagePack?: Record<string, string> }) {
  return (
    <SiteChromeContext.Provider value={chrome}>
      <SiteShell {...chrome} messagePack={messagePack}>
        {children}
      </SiteShell>
    </SiteChromeContext.Provider>
  );
}
