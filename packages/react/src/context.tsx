'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode
} from 'react';
import type {
  IconDefinition,
  ShortcutEngine,
  ShortcutRegistration
} from '@forgekc/core';
import type { IconComponent } from './Icon';

export type Mode = 'light' | 'dark' | 'system';

/** Config validated by the schema — full type in T3.1 (config.schema.json). */
export interface ForgeKCConfig extends Record<string, unknown> {
  /** Per-component defaults, applied by `useDefaults`. */
  components?: {
    /** `components.defaults.<Name>` holds the props every instance starts from. */
    defaults?: Record<string, Record<string, unknown>>;
  };
  /** Global keyboard-shortcut settings; component actions use the same overrides and disabled ids. */
  shortcuts?: {
    /** Validated by the provider; unknown values fall back to the defaults. */
    profile?: string;
    conflictStrategy?: string;
    disabled?: string[];
    /** Full ids (`<Component>.<action>`) to chords; `false` disables the action. */
    overrides?: Record<string, string[] | false>;
    sequenceTimeoutMs?: number;
  };
}

export interface ForgeKCProviderProps {
  /** Theme mode; 'system' follows prefers-color-scheme (file 02, section 4). */
  mode?: Mode;
  /** Config validated by the schema — full type in T3.1 (config.schema.json). */
  config?: ForgeKCConfig;
  /** When false the provider leaves `data-mode` and the `fkc-mode` cookie alone (the app owns the theme). Default true. */
  manageTheme?: boolean;
  /** Language tag (`pt-AO`, `fr`, `es`, …). Selects the bundled message pack; English when absent or unknown. */
  locale?: string;
  /** Extra icons by name: SVG path data for a 24x24 box (`{ rocket: { d: 'M…' } }`) or a component (`{ x: X }` from lucide-react). They are looked up before the core set. */
  icons?: Record<string, IconDefinition | IconComponent>;
  /** Texts by key (namespace.key). They override the language pack, which overrides the English defaults. */
  texts?: Record<string, string>;
  children?: ReactNode;
}

export interface ForgeKCContextValue extends Omit<ForgeKCProviderProps, 'children'> {
  /** Application shortcut registry (P12) bound to the document, when a provider exists. */
  shortcuts?: ShortcutEngine;
}

export const ForgeKCContext = createContext<ForgeKCContextValue>({});

export function useForgeKC(): ForgeKCContextValue {
  return useContext(ForgeKCContext);
}

export function useShortcutEngine(): ShortcutEngine | null {
  return useContext(ForgeKCContext).shortcuts ?? null;
}

export function useShortcut(registration: ShortcutRegistration, enabled = true): void {
  const engine = useShortcutEngine();
  const latest = useRef(registration);
  latest.current = registration;
  const keys = Array.isArray(registration.keys) ? registration.keys.join('\u0000') : registration.keys;
  const hasWhen = registration.when !== undefined;

  useEffect(() => {
    if (!engine || !enabled) return;
    return engine.register({
      ...latest.current,
      run: (event) => latest.current.run(event),
      when: hasWhen ? () => latest.current.when?.() ?? false : undefined
    });
  }, [
    engine,
    enabled,
    registration.id,
    keys,
    registration.scope,
    registration.profile,
    registration.allowInEditable,
    registration.preventDefault,
    hasWhen
  ]);
}
