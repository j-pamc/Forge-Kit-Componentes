import { describe, expect, it, vi } from 'vitest';
import {
  componentShortcutId,
  findComponentShortcutConflicts,
  resolveComponentShortcuts,
  type ComponentShortcutAction
} from '../src/shortcut';

const actions: Record<string, ComponentShortcutAction> = {
  selectAll: { keys: 'Mod+A', handler: () => undefined, description: 'Select all' },
  export: { keys: ['Mod+Shift+E'], handler: () => undefined, scope: 'global' }
};

describe('component shortcut resolution', () => {
  it('uses the defaults and defaults to the focus scope', () => {
    const resolved = resolveComponentShortcuts('DataTable', actions);
    expect(resolved.map((item) => item.id)).toEqual([
      'DataTable.selectAll',
      'DataTable.export'
    ]);
    expect(resolved[0]!.keys).toEqual(['Mod+A']);
    expect(resolved[0]!.scope).toBe('focus');
    expect(resolved[0]!.enabled).toBe(true);
    expect(resolved[1]!.scope).toBe('global');
    expect(componentShortcutId('DataTable', 'selectAll')).toBe('DataTable.selectAll');
  });

  it('applies config overrides by full id', () => {
    const resolved = resolveComponentShortcuts('DataTable', actions, undefined, {
      overrides: { 'DataTable.selectAll': ['Mod+Shift+A'] }
    });
    expect(resolved[0]!.keys).toEqual(['Mod+Shift+A']);
    expect(resolved[1]!.keys).toEqual(['Mod+Shift+E']);
  });

  it('gives the instance prop precedence over config overrides', () => {
    const resolved = resolveComponentShortcuts(
      'DataTable',
      actions,
      { selectAll: 'Mod+Enter' },
      { overrides: { 'DataTable.selectAll': ['Mod+Shift+A'] } }
    );
    expect(resolved[0]!.keys).toEqual(['Mod+Enter']);
  });

  it('disables with false on the instance and with config.disabled', () => {
    const instance = resolveComponentShortcuts('DataTable', actions, {
      selectAll: false
    });
    expect(instance[0]!.enabled).toBe(false);
    expect(instance[0]!.keys).toEqual(['Mod+A']);

    const configured = resolveComponentShortcuts('DataTable', actions, undefined, {
      disabled: ['DataTable.export']
    });
    expect(configured[0]!.enabled).toBe(true);
    expect(configured[1]!.enabled).toBe(false);
    expect(configured[1]!.keys).toEqual(['Mod+Shift+E']);
  });

  it('accepts a false config override as a disable', () => {
    const resolved = resolveComponentShortcuts('DataTable', actions, undefined, {
      overrides: { 'DataTable.export': false }
    });
    expect(resolved[1]!.enabled).toBe(false);
  });

  it('reports two enabled actions that share a scope and keys', () => {
    const handler = vi.fn();
    const resolved = resolveComponentShortcuts(
      'Calendar',
      {
        today: { keys: 'Mod+Shift+T', handler, scope: 'global' },
        other: { keys: ['Mod+Shift+T'], handler, scope: 'global' }
      },
      { other: 'Mod+Shift+T' }
    );
    const conflicts = findComponentShortcutConflicts(resolved);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      type: 'collision',
      scope: 'global',
      keys: ['Mod+Shift+T'],
      ids: ['Calendar.today', 'Calendar.other']
    });
  });

  it('does not report disabled actions or different scopes', () => {
    const handler = vi.fn();
    const resolved = resolveComponentShortcuts('Tree', {
      expandAll: { keys: 'Mod+E', handler },
      other: { keys: 'Mod+E', handler, scope: 'global' },
      disabled: { keys: 'Mod+E', handler }
    }, { disabled: false });
    expect(findComponentShortcutConflicts(resolved)).toEqual([]);
  });

  it('reports conflicts against registrations from another component', () => {
    const handler = vi.fn();
    const first = resolveComponentShortcuts('Gantt', { today: { keys: 'Mod+G', handler } });
    const second = resolveComponentShortcuts('Scheduler', { today: { keys: 'Mod+G', handler } });
    expect(findComponentShortcutConflicts(first, second)[0]!.ids).toEqual([
      'Gantt.today',
      'Scheduler.today'
    ]);
  });
});
