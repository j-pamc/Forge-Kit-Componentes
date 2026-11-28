import type { ReactNode } from 'react';
import { SiteFrame as SiteShell } from '@/components/site-frame';
import { docsEntries, docsNavItems, footerComponentCount } from '@/lib/docs-tree';
import { texts } from '@/lib/locales';

/**
 * English lives at the root. The only thing that reaches the browser from
 * `texts` is this locale's copy, handed to the client shell as plain props.
 */
export default function EnglishLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell
      locale="en"
      t={texts.en}
      messagePack={undefined}
      base=""
      nav={docsNavItems}
      groups={docsEntries('/docs')}
      componentCount={footerComponentCount}
    >
      {children}
    </SiteShell>
  );
}
