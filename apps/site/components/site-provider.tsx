'use client';

import { useEffect, useMemo, type ReactNode } from 'react';
import { createShortcutEngine, RESERVED_KEYS, type ShortcutEngineOptions } from '@forgekc/core';
// The public building blocks for a custom provider: unlike ForgeKCProvider they do not pull every
// locale pack, so only the active pack (passed in by the route layout) reaches First Load JS.
import { ForgeKCContext, TooltipLayer } from '@forgekc/react';

function shortcutOptions(): ShortcutEngineOptions {
  return { reservedKeys: [...RESERVED_KEYS] };
}

/**
 * Same value shape as the library provider (theme is owned by ThemeScript in
 * the root layout), but the translation pack arrives as a server prop instead
 * of being resolved from the bundled registry at runtime.
 */
export function SiteProvider({
  locale,
  texts,
  children
}: {
  locale: string;
  texts?: Record<string, string>;
  children: ReactNode;
}) {
  const shortcuts = useMemo(() => createShortcutEngine(shortcutOptions()), []);
  const value = useMemo(
    () => ({ mode: 'system' as const, manageTheme: false, locale, texts, shortcuts }),
    [locale, texts, shortcuts]
  );

  useEffect(() => {
    shortcuts.attach(window);
    return () => shortcuts.detach();
  }, [shortcuts]);

  return (
    <ForgeKCContext.Provider value={value}>
      {children}
      <TooltipLayer />
    </ForgeKCContext.Provider>
  );
}
