'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

type Locale = 'en' | 'pt';

const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({
  locale: 'en',
  setLocale: () => {}
});

/** Holds the active locale; wrap the app once and call `useLocale()` to switch it. */
export function LocaleProvider({ children, initial = 'en' }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocale] = useState<Locale>(initial);
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

/** The texts of the active locale; a missing translation falls back to English. */
export function useTexts<T extends { en: unknown }>(texts: T): T['en'] {
  const { locale } = useLocale();
  return ((texts as Record<string, unknown>)[locale] ?? texts.en) as T['en'];
}
