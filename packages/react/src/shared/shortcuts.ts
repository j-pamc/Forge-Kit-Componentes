'use client';

/**
 * Component shortcuts (KB1): `useComponentShortcuts` registers the configurable
 * actions of one component instance in the provider's ShortcutEngine, and
 * `useShortcutList` exposes the registered actions with their effective keys.
 *
 * Resolution, conflict detection and the registry live in the framework-free
 * engine at `@forgekc/behaviors/shortcut-component`; this file is the React glue.
 */

import * as React from 'react';
import { useMemo } from 'react';
import { type ShortcutInfo, type ShortcutKeyEvent } from '@forgekc/core';
import { createComponentShortcutsApi } from '@forgekc/behaviors';
import { ForgeKCContext, useShortcutEngine } from '../context';

export type ComponentShortcutScope = 'focus' | 'global';
export type ComponentShortcutValue = string | string[] | false;

export interface ComponentShortcutAction {
  /** Default chord(s) of the action. */
  keys: string | string[];
  /** Called when the binding matches; receives the key event. */
  handler: (event?: ShortcutKeyEvent) => void;
  /** `focus` (default) = only while focus is inside the component; `global` = anywhere. */
  scope?: ComponentShortcutScope;
  description?: string;
}

/** Per-instance prop: action name → keys or `false`. */
export type ComponentShortcutsProp = Record<string, ComponentShortcutValue | undefined>;

export interface ComponentShortcutConfig {
  overrides?: Record<string, ComponentShortcutValue>;
  disabled?: string[];
}

export interface ComponentShortcutConflict {
  type: 'collision';
  ids: string[];
  keys: string[];
  scope: ComponentShortcutScope;
}

export interface ComponentShortcutInfo extends ShortcutInfo {
  component: string;
  action: string;
  enabled: boolean;
}

export interface UseComponentShortcutsResult {
  /** True when the provider engine is present and at least one action is enabled. */
  active: boolean;
  /** Conflicts found while resolving or registering this instance's actions. */
  conflicts: ComponentShortcutConflict[];
  /** Spread on the component root: gives focus-scoped actions their instance boundary. */
  scopeProps: { 'data-fkc-shortcuts': string };
}

const shortcutsApi = createComponentShortcutsApi(React, ForgeKCContext);
const { useGanttShortcuts, useKanbanShortcuts } = shortcutsApi;

export { useGanttShortcuts, useKanbanShortcuts };
export const useComponentShortcuts = (...args: Parameters<typeof shortcutsApi.useComponentShortcuts>) =>
  shortcutsApi.useComponentShortcuts(...args);

/** Every known action (including disabled ones) with its effective keys. */
export function useShortcutList(): ComponentShortcutInfo[] {
  const engine = useShortcutEngine();
  const [version, bump] = React.useReducer((value: number) => value + 1, 0);

  React.useEffect(() => {
    const unsubscribe = shortcutsApi.subscribeComponentShortcuts(bump);
    bump(); // sibling effects may already have registered actions
    return unsubscribe;
  }, []);

  return useMemo(() => {
    const all = new Map<string, ComponentShortcutInfo>();
    for (const info of shortcutsApi.componentShortcutCatalog() as ComponentShortcutInfo[]) {
      all.set(info.id, info);
    }
    for (const info of engine?.list() ?? []) {
      const parts = info.id.split('.');
      all.set(info.id, {
        ...info,
        component: parts[0] ?? info.id,
        action: parts.slice(1).join('.') || info.id,
        enabled: true
      });
    }
    return [...all.values()].sort((a, b) => a.id.localeCompare(b.id));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- version says that the catalogue outside React changed
  }, [engine, version]);
}
