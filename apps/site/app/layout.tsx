import type { CSSProperties, ReactNode } from 'react';
import { Instrument_Sans } from 'next/font/google';
import '@forgekc/styles';
import './globals.css';
import { ThemeScript } from '@forgekc/react';
import { localizedLocales } from '@/lib/locale-utils';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-instrument'
});

/** Brand stack: the next/font variable comes first and the token value is the fallback. */
const siteFontSans =
  "var(--font-instrument), 'Instrument Sans', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Sets <html lang> from the URL before hydration; the static HTML keeps the default locale. */
const langInitScript = `(function(){var l=${JSON.stringify(localizedLocales)},s=location.pathname.split('/')[1];if(l.indexOf(s)>-1)document.documentElement.lang=s})();`;

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://forgekc.dev'),
  title: { default: 'ForgeKC', template: '%s — ForgeKC' },
  description: 'One design system, one look, three frameworks — zero runtime dependencies.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={instrumentSans.variable}
      style={{ '--fkc-font-sans': siteFontSans } as CSSProperties}
    >
      <head>
        <ThemeScript />
        <script dangerouslySetInnerHTML={{ __html: langInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
