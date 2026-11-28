'use client';

import { useEffect, useMemo } from 'react';
import {
  createShortcutEngine,
  messagesForLocale,
  RESERVED_KEYS,
  type ShortcutEngineOptions
} from '@forgekc/core';
import { ForgeKCContext, type ForgeKCProviderProps } from './context';
import { TooltipLayer } from './shared/tooltip-layer';

function shortcutOptions(config?: Record<string, unknown>): ShortcutEngineOptions {
  const options: ShortcutEngineOptions = { reservedKeys: [...RESERVED_KEYS] };
  const raw = config?.['shortcuts'];
  if (!raw || typeof raw !== 'object') return options;
  const value = raw as Record<string, unknown>;

  if (value['profile'] === 'minimal' || value['profile'] === 'power-user') {
    options.profile = value['profile'];
  }
  if (
    value['conflictStrategy'] === 'error' ||
    value['conflictStrategy'] === 'last-wins' ||
    value['conflictStrategy'] === 'first-wins'
  ) {
    options.conflictStrategy = value['conflictStrategy'];
  }
  if (typeof value['sequenceTimeoutMs'] === 'number') {
    options.sequenceTimeoutMs = value['sequenceTimeoutMs'];
  }
  // Component ids start with an uppercase name; those are resolved by
  // useComponentShortcuts (so an instance prop can win over config).
  const isComponentId = (id: string) => /^[A-Z]/.test(id);
  const disabled = Array.isArray(value['disabled'])
    ? value['disabled'].filter(
        (id): id is string => typeof id === 'string' && !isComponentId(id)
      )
    : [];
  if (disabled.length > 0) options.disabled = disabled;

  const overrides = value['overrides'];
  if (overrides && typeof overrides === 'object') {
    const map: Record<string, string[]> = {};
    for (const [id, keys] of Object.entries(overrides as Record<string, unknown>)) {
      if (isComponentId(id)) continue;
      if (keys === false) {
        // `false` in the overrides map disables the id for the engine as well.
        if (!disabled.includes(id)) disabled.push(id);
        options.disabled = disabled;
      } else if (Array.isArray(keys) && keys.every((key) => typeof key === 'string')) {
        map[id] = keys as string[];
      }
    }
    options.overrides = map;
  }

  return options;
}

/**
 * Root provider: theme (data-mode on the html + fkc-mode cookie, no flash in SPA),
 * config, texts, the shortcut engine and the single delegated TooltipLayer.
 * No navigation — SPA principle (ADR-0004, rule 4).
 */
export function ForgeKCProvider({
  mode = 'system',
  manageTheme = true,
  config,
  locale,
  icons,
  texts,
  children
}: ForgeKCProviderProps) {
  const mergedTexts = useMemo(() => {
    const pack = messagesForLocale(locale);
    return pack || texts ? { ...pack, ...texts } : undefined;
  }, [locale, texts]);
  const shortcuts = useMemo(() => createShortcutEngine(shortcutOptions(config)), [config]);
  const value = useMemo(
    () => ({ mode, config, locale, icons, texts: mergedTexts, shortcuts, manageTheme }),
    [mode, config, locale, icons, mergedTexts, shortcuts, manageTheme]
  );

  useEffect(() => {
    if (!manageTheme) return;
    const query =
      mode === 'system' ? window.matchMedia?.('(prefers-color-scheme: dark)') : undefined;
    const apply = () => {
      const resolved = mode === 'system' ? (query?.matches ? 'dark' : 'light') : mode;
      document.documentElement.setAttribute('data-mode', resolved);
      document.cookie = `fkc-mode=${resolved}; path=/; max-age=31536000; samesite=lax`;
    };
    apply();
    // mode="system" follows the operating system while mounted.
    query?.addEventListener?.('change', apply);
    return () => query?.removeEventListener?.('change', apply);
  }, [mode, manageTheme]);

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
