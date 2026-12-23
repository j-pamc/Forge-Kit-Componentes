/**
 * Component shortcut resolution — the framework-free engine behind
 * `useComponentShortcuts`.
 *
 * A component declares actions with default keys. At runtime the effective keys
 * are resolved in this order: the instance `shortcuts` prop, the provider's
 * `config.shortcuts.overrides`, `config.shortcuts.disabled`, then the defaults.
 * `false` always disables the action. The React hook turns the resolved actions
 * into registrations in the provider's ShortcutEngine; this module owns only the
 * pure resolution and conflict detection so it can be tested without React.
 */

export type ComponentShortcutScope = 'focus' | 'global';

/** A remapping: keys, several alternative chords, or `false` to disable. */
export type ComponentShortcutValue = string | string[] | false;

export interface ComponentShortcutAction {
  /** Default chord(s), for example `Mod+Enter` or `['Mod+A', 'Ctrl+A']`. */
  keys: string | string[];
  /** Runs when the binding matches; receives the key event when driven by the React hook. */
  handler: (event?: any) => void;
  /** `focus` (default) runs only while focus is inside the component; `global` runs anywhere. */
  scope?: ComponentShortcutScope;
  /** Human readable label for help panels. */
  description?: string;
}

/** Per-instance overrides keyed by the action name (without the component prefix). */
export type ComponentShortcutsProp = Record<string, ComponentShortcutValue | undefined>;

export interface ComponentShortcutConfig {
  /** Remaps by full id, for example `{ 'DataTable.selectAll': ['Mod+Shift+A'] }`. */
  overrides?: Record<string, ComponentShortcutValue>;
  /** Disabled full ids, for example `['DataTable.export']`. */
  disabled?: string[];
}

export interface ResolvedComponentShortcut {
  id: string;
  component: string;
  action: string;
  keys: string[];
  scope: ComponentShortcutScope;
  handler: () => void;
  enabled: boolean;
  description?: string;
}

export interface ComponentShortcutConflict {
  type: 'collision';
  ids: string[];
  keys: string[];
  scope: ComponentShortcutScope;
}

/** Ids are always `<Component>.<action>`, both in config and in the engine. */
export function componentShortcutId(component: string, action: string): string {
  return `${component}.${action}`;
}

/** Default chords of every configurable action, kept next to the resolution rules. */
export const DEFAULT_COMPONENT_KEYS: Record<string, Record<string, string>> = {
  DataTable: {
    selectAll: 'Mod+A',
    export: 'Mod+Shift+E',
    focusSearch: 'Mod+Shift+F',
    toggleDensity: 'Mod+Shift+D'
  },
  Kanban: {
    moveCardLeft: 'Mod+Shift+ArrowLeft',
    moveCardRight: 'Mod+Shift+ArrowRight',
    addCard: 'Mod+Alt+N'
  },
  Scheduler: {
    today: 'Mod+Shift+T',
    next: 'Mod+Shift+ArrowDown',
    previous: 'Mod+Shift+ArrowUp',
    viewDay: 'Mod+Alt+1',
    viewWeek: 'Mod+Alt+2',
    viewMonth: 'Mod+Alt+3'
  },
  Gantt: { today: 'Mod+Shift+G', zoomIn: 'Mod+Alt+=', zoomOut: 'Mod+Alt+-' },
  Calendar: { today: 'Mod+Shift+C' },
  Tree: { expandAll: 'Mod+Alt+E', collapseAll: 'Mod+Alt+C' },
  RichTextEditor: {
    bold: 'Mod+B',
    italic: 'Mod+I',
    underline: 'Mod+U',
    link: 'Mod+K',
    save: 'Mod+S',
    source: 'Mod+Shift+S'
  },
  Command: { open: 'Mod+K' }
};

/** Wires the Kanban actions to a board controller without shipping the wiring in every entry. */
export function kanbanShortcuts(api: {
  readOnly: boolean;
  onCreate?: (columnId: string) => void;
  placeOf: (id: string) => { columnId: string } | null;
  move: (key: string, cardId: string, element: HTMLElement) => void;
}): Record<string, ComponentShortcutAction> {
  const focused = (target?: unknown) => {
    const fromEvent =
      typeof Element !== 'undefined' && target instanceof Element
        ? target.closest<HTMLElement>('[data-fkc-card-id]')
        : null;
    return (
      fromEvent ??
      (typeof document !== 'undefined'
        ? document.activeElement?.closest<HTMLElement>('[data-fkc-card-id]') ?? null
        : null)
    );
  };
  return componentActions('Kanban', {
    moveCardLeft: (event) => {
      const element = focused((event as { target?: unknown })?.target);
      if (element?.dataset.fkcCardId) api.move('ArrowLeft', element.dataset.fkcCardId, element);
    },
    moveCardRight: (event) => {
      const element = focused((event as { target?: unknown })?.target);
      if (element?.dataset.fkcCardId) api.move('ArrowRight', element.dataset.fkcCardId, element);
    },
    addCard: (event) => {
      if (api.readOnly || !api.onCreate) return;
      const element = focused((event as { target?: unknown })?.target);
      const id = element?.dataset.fkcCardId;
      const columnId =
        element?.closest('[data-fkc-column-id]')?.getAttribute('data-fkc-column-id') ??
        (id ? api.placeOf(id)?.columnId : undefined);
      if (columnId) api.onCreate(columnId);
    }
  });
}

/** Wires the Gantt actions to a timeline controller. */
const GANTT_SCALES = ['day', 'week', 'month', 'quarter', 'year'];

export function ganttShortcuts<Scale extends string>(api: {
  today: () => void;
  scale: (next: Scale) => void;
  current: Scale;
}): Record<string, ComponentShortcutAction> {
  const scales = GANTT_SCALES as Scale[];
  const zoom = (direction: -1 | 1) => {
    const index = scales.indexOf(api.current);
    const next = scales[Math.min(scales.length - 1, Math.max(0, index + direction))];
    if (next) api.scale(next);
  };
  return componentActions('Gantt', {
    today: api.today,
    zoomIn: () => zoom(1),
    zoomOut: () => zoom(-1)
  });
}

/** Builds action descriptors from handlers, using the defaults above for the keys. */
export function componentActions(
  component: string,
  handlers: Record<string, (event?: unknown) => void>
): Record<string, ComponentShortcutAction> {
  const defaults = DEFAULT_COMPONENT_KEYS[component] ?? {};
  const actions: Record<string, ComponentShortcutAction> = {};
  for (const [action, handler] of Object.entries(handlers)) {
    const keys = defaults[action];
    if (keys) {
      actions[action] = {
        keys,
        handler,
        ...(component === 'Command' ? { scope: 'global' as const } : {})
      };
    }
  }
  return actions;
}

const asKeys = (value: string | string[]): string[] =>
  Array.isArray(value) ? [...value] : [value];

/**
 * Resolves every action of one component instance. Disabled actions are kept in
 * the result (with their effective keys) so help panels can still list them.
 */
export function resolveComponentShortcuts(
  component: string,
  actions: Record<string, ComponentShortcutAction>,
  instance?: ComponentShortcutsProp,
  config?: ComponentShortcutConfig
): ResolvedComponentShortcut[] {
  return Object.entries(actions).map(([action, definition]) => {
    const id = componentShortcutId(component, action);
    let keys = asKeys(definition.keys);
    let enabled = keys.length > 0;
    const fromInstance = instance?.[action];
    const fromConfig = config?.overrides?.[id];

    if (fromInstance !== undefined) {
      if (fromInstance === false) enabled = false;
      else {
        const next = asKeys(fromInstance);
        if (next.length === 0) enabled = false;
        else keys = next;
      }
    } else if (fromConfig !== undefined) {
      if (fromConfig === false) enabled = false;
      else {
        const next = asKeys(fromConfig);
        if (next.length === 0) enabled = false;
        else keys = next;
      }
    } else if (config?.disabled?.includes(id)) {
      enabled = false;
    }

    return {
      id,
      component,
      action,
      keys,
      scope: definition.scope ?? 'focus',
      handler: definition.handler,
      enabled,
      description: definition.description
    };
  });
}

/**
 * Reports actions that share a scope and an identical chord. The provider's
 * engine resolves collisions by registration order, but reporting them lets a
 * help panel (or a test) surface the problem instead of silently shadowing one.
 */
export function findComponentShortcutConflicts(
  resolved: readonly ResolvedComponentShortcut[],
  extra: readonly ResolvedComponentShortcut[] = []
): ComponentShortcutConflict[] {
  const groups = new Map<string, ComponentShortcutConflict>();
  for (const item of [...resolved, ...extra]) {
    if (!item.enabled || item.keys.length === 0) continue;
    const key = `${item.scope}\u0000${item.keys.join('\u0000')}`;
    const existing = groups.get(key);
    if (existing) {
      if (!existing.ids.includes(item.id)) existing.ids.push(item.id);
    } else {
      groups.set(key, {
        type: 'collision',
        ids: [item.id],
        keys: [...item.keys],
        scope: item.scope
      });
    }
  }
  return [...groups.values()].filter((conflict) => conflict.ids.length > 1);
}

/* ------------------------------------------------------------------------- *
 * React adapter factory
 *
 * The provider-side glue is tiny; the registry, resolution and conflict logic
 * stay framework-free. React passes its hooks in, so this package keeps zero
 * UI dependencies while the hook remains a thin wrapper in @forgekc/react.
 * ------------------------------------------------------------------------- */

interface HookBundle {
  useEffect: (effect: () => void | (() => void), deps: unknown[]) => void;
  useMemo: <T>(factory: () => T, deps: unknown[]) => T;
  useRef: <T>(value: T) => { current: T };
  useState: <T>(value: T) => [T, (next: T) => void];
}

export interface ComponentShortcutsEngineLike {
  register(registration: {
    id: string;
    keys: string[];
    scope: 'component' | 'global';
    allowInEditable?: boolean;
    preventDefault?: boolean;
    when?: (event?: { target?: unknown }) => boolean;
    description?: string;
    run: (event: { target?: unknown }) => void;
  }): () => void;
}

interface CatalogEntry {
  info: {
    id: string;
    keys: string[];
    scope: 'component' | 'global';
    profile: 'minimal';
    description?: string;
    component: string;
    action: string;
    enabled: boolean;
  };
  owner: string;
}

const catalog = new Map<string, CatalogEntry>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Root selector of each component: focus scope is the focused element's component subtree. */
const ROOT_SELECTORS: Record<string, string> = {
  DataTable: '.fkc-data-table',
  Kanban: '.fkc-kanban',
  Scheduler: '.fkc-scheduler',
  Gantt: '.fkc-gantt',
  Calendar: '.fkc-calendar',
  Tree: '.fkc-tree',
  RichTextEditor: '.fkc-rich-text-editor',
  FileExplorer: '.fkc-file-explorer'
};

function isInScope(component: string, target: unknown): boolean {
  const element =
    typeof Element !== 'undefined' && target instanceof Element
      ? target
      : typeof document !== 'undefined'
        ? document.activeElement
        : null;
  // A component without a known root has no boundary, so a focus-scoped action never matches.
  const selector = ROOT_SELECTORS[component];
  return selector ? Boolean(element?.closest?.(selector)) : false;
}

/**
 * Builds `useComponentShortcuts` from the React hooks of the calling package.
 * The returned function takes the component name, its actions, the instance
 * prop, the provider engine and the provider config.
 */
export function createComponentShortcutsHook(hooks: HookBundle) {
  const { useEffect, useMemo, useRef, useState } = hooks;
  return function useComponentShortcuts(
    component: string,
    actions: Record<string, ComponentShortcutAction>,
    instance: ComponentShortcutsProp | undefined,
    engine: ComponentShortcutsEngineLike | null,
    config: ComponentShortcutConfig | undefined
  ): { active: boolean; conflicts: ComponentShortcutConflict[]; scopeProps: Record<string, string> } {
    const actionsRef = useRef(actions);
    actionsRef.current = actions;
    const [engineConflicts, setEngineConflicts] = useState<ComponentShortcutConflict[]>([]);
    const actionsKey = JSON.stringify(
      Object.entries(actions).map(([name, action]) => [
        name,
        action.keys,
        action.scope ?? 'focus',
        action.description
      ])
    );
    const instanceKey = JSON.stringify(instance ?? null);
    const configKey = JSON.stringify(config ?? null);
    const resolved = useMemo(
      () => resolveComponentShortcuts(component, actions, instance, config),
      // eslint-disable-next-line react-hooks/exhaustive-deps -- the keys stand for objects that are new on every render
      [component, actionsKey, instanceKey, configKey]
    );
    const conflicts = useMemo(() => {
      const unique = new Map<string, ComponentShortcutConflict>();
      for (const conflict of [...findComponentShortcutConflicts(resolved), ...engineConflicts]) {
        const key = `${conflict.scope}|${conflict.keys.join('\u0000')}`;
        const existing = unique.get(key);
        if (!existing) {
          unique.set(key, { ...conflict, ids: [...conflict.ids] });
          continue;
        }
        for (const id of conflict.ids) {
          if (!existing.ids.includes(id)) existing.ids.push(id);
        }
      }
      return [...unique.values()];
    }, [resolved, engineConflicts]);
    const active = Boolean(engine && resolved.some((item) => item.enabled));

    useEffect(() => {
      if (!engine) return;
      const unregister: Array<() => void> = [];
      const problems: ComponentShortcutConflict[] = [];
      for (const item of resolved) {
        if (!item.enabled) continue;
        try {
          unregister.push(
            engine.register({
              id: item.id,
              keys: item.keys,
              scope: item.scope === 'focus' ? 'component' : 'global',
              allowInEditable: item.scope === 'focus',
              preventDefault: true,
              // Out of scope the binding does not match at all, so the key keeps its normal
              // meaning (Delete in a field elsewhere on the page) instead of being swallowed.
              when:
                item.scope === 'focus'
                  ? (event) => !event || isInScope(component, event.target)
                  : undefined,
              description: item.description,
              run: (event) => actionsRef.current[item.action]?.handler(event)
            })
          );
        } catch {
          problems.push({
            type: 'collision',
            ids: [item.id],
            keys: item.keys,
            scope: item.scope
          });
        }
      }
      setEngineConflicts(problems);
      for (const item of resolved) {
        catalog.set(item.id, {
          owner: component,
          info: {
            id: item.id,
            keys: item.keys,
            scope: item.scope === 'focus' ? 'component' : 'global',
            profile: 'minimal',
            description: item.description,
            component: item.component,
            action: item.action,
            enabled: item.enabled
          }
        });
      }
      notify();
      return () => {
        unregister.forEach((release) => release());
        for (const item of resolved) {
          if (catalog.get(item.id)?.owner === component) catalog.delete(item.id);
        }
        notify();
      };
    }, [engine, resolved, component]);

    return { active, conflicts, scopeProps: {} };
  };
}

/** One import surface for the React adapter, keeping bundled import lists short. */
export function createComponentShortcutsApi(
  hooks: HookBundle & { useContext: (context: any) => any },
  context: unknown
) {
  const register = createComponentShortcutsHook(hooks);
  const useComponentShortcuts = (
    component: string,
    actions: Record<string, ComponentShortcutAction>,
    instance: ComponentShortcutsProp | undefined
  ) => {
    const ctx = hooks.useContext(context) ?? {};
    return register(
      component,
      actions,
      instance,
      ctx.shortcuts as ComponentShortcutsEngineLike | null ?? null,
      ctx.config?.shortcuts
    );
  };
  return {
    useComponentShortcuts,
    componentActions,
    kanbanShortcuts,
    ganttShortcuts,
    useKanbanShortcuts: (api: Parameters<typeof kanbanShortcuts>[0]) =>
      useComponentShortcuts('Kanban', kanbanShortcuts(api), undefined),
    useGanttShortcuts: <Scale extends string>(api: {
      today: () => void;
      scale: (next: Scale) => void;
      current: Scale;
    }) => useComponentShortcuts('Gantt', ganttShortcuts(api), undefined),
    componentShortcutCatalog,
    subscribeComponentShortcuts
  };
}

/** Snapshot used by `useShortcutList`: every action with its effective keys. */
export function componentShortcutCatalog(): ComponentShortcutInfoLike[] {
  return [...catalog.values()].map((entry) => entry.info);
}

/** Subscribes help panels to registration changes. */
export function subscribeComponentShortcuts(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type ComponentShortcutInfoLike = CatalogEntry['info'];
