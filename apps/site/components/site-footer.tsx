'use client';

import Link from 'next/link';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

export function SiteFooter({ locale }: { locale: Locale }) {
  const { t, base } = useSiteChrome();
  const docs = `${base}/docs`;

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div>
          <p className="site-footer__brand">ForgeKC</p>
          <p>{t.footer}</p>
        </div>
        <nav className="site-footer__nav" aria-label={t.nav.footerLabel}>
          <Link href={base || '/'}>{t.nav.home}</Link>
          <Link href={docs}>{t.nav.docs}</Link>
          <Link href={`${docs}/components`}>{t.nav.components}</Link>
          <a href="https://github.com/j-pamc/Forge-Kit-Componentes" rel="noreferrer">
            GitHub
          </a>
          <a href="https://www.npmjs.com/package/@forgekc/react" rel="noreferrer">
            npm
          </a>
        </nav>
      </div>
    </footer>
  );
}
