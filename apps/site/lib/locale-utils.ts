/**
 * Locale helpers safe to import from client components.
 *
 * The translated copy lives in `lib/locales.ts` and reaches the browser only
 * through the server-rendered site chrome props — importing that module here
 * would ship both locales in every First Load JS bundle.
 */

export const locales = ['en', 'pt-AO'] as const;
export type Locale = (typeof locales)[number];

/** Locales that live under a path prefix (English stays at the root). */
export const localizedLocales = ['pt-AO'] as const;

export const localeLabels: Record<Locale, string> = {
  en: 'English',
  'pt-AO': 'Português (Angola)'
};

export const defaultLocale: Locale = 'en';

/** Mirrors the core registry size (en + pt-AO + fr + es) without bundling the packs. */
export const messagePackCount = 3;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** '' for English, '/pt-AO' otherwise. */
export function basePath(locale: Locale): string {
  return locale === 'en' ? '' : `/${locale}`;
}

/** Removes a known locale prefix from a pathname ('/pt-AO/docs' -> '/docs'). */
export function stripLocale(pathname: string): string {
  const match = /^\/(pt-AO)(?=\/|$)/.exec(pathname);
  if (!match) return pathname || '/';
  const rest = pathname.slice(match[0].length);
  return rest === '' ? '/' : rest;
}

/** Same page in another locale ('/pt-AO/docs' + 'en' -> '/docs'). */
export function localePath(locale: Locale, pathname: string): string {
  const rest = stripLocale(pathname);
  return `${basePath(locale)}${rest === '/' ? '' : rest}` || '/';
}

/** hreflang alternates for a logical path ('' for the landing, '/docs'...). */
export function languageAlternates(path = ''): Record<Locale, string> {
  return {
    en: path || '/',
    'pt-AO': `/pt-AO${path}`
  };
}
