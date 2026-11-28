/**
 * Spec tests — default shortcut catalogue and reserved keys
 */
import { describe, it, expect } from 'vitest';
import {
  createShortcutEngine,
  MINIMAL_SHORTCUTS,
  POWER_USER_SHORTCUTS,
  RESERVED_KEYS
} from '../src';

const noop = () => {};

const registerAll = (engine: ReturnType<typeof createShortcutEngine>, defaults: typeof MINIMAL_SHORTCUTS) => {
  for (const entry of defaults) {
    engine.register({ id: entry.id, keys: [...entry.keys], scope: entry.scope, profile: entry.profile, run: noop });
  }
};

describe('shortcut catalogue', () => {
  it('uses unique ids across the minimal and power-user tables', () => {
    const ids = [...MINIMAL_SHORTCUTS, ...POWER_USER_SHORTCUTS].map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps the documented minimal bindings', () => {
    const byId = Object.fromEntries(MINIMAL_SHORTCUTS.map((entry) => [entry.id, entry.keys]));
    expect(byId['command.open']).toEqual(['Mod+K']);
    expect(byId['page.search']).toEqual(['/']);
    expect(byId['shortcuts.panel']).toEqual(['?']);
    expect(byId['sidebar.toggle']).toEqual(['Mod+\\']);
    expect(byId['overlay.close']).toEqual(['Escape']);
    expect(byId['toast.focus']).toEqual(['F8']);
  });

  it('passes the minimal shortcuts check against the reserved list', () => {
    const engine = createShortcutEngine({ reservedKeys: [...RESERVED_KEYS] });
    registerAll(engine, MINIMAL_SHORTCUTS);
    expect(engine.check()).toEqual([]);
  });

  it('passes the power-user shortcuts check', () => {
    const engine = createShortcutEngine({ profile: 'power-user', reservedKeys: [...RESERVED_KEYS] });
    registerAll(engine, MINIMAL_SHORTCUTS);
    registerAll(engine, POWER_USER_SHORTCUTS);
    expect(engine.check()).toEqual([]);
  });

  it('reserves the browser and assistive-technology keys from the docs', () => {
    expect(RESERVED_KEYS).toEqual(
      expect.arrayContaining(['Mod+P', 'Mod+F', 'Mod+A', 'Mod+R', 'F5', 'F6', 'Alt+ArrowLeft', 'Alt+1', 'Alt+2'])
    );
  });

  it('does not reserve the documented ForgeKC defaults', () => {
    for (const entry of MINIMAL_SHORTCUTS) {
      for (const key of entry.keys) {
        expect(RESERVED_KEYS).not.toContain(key);
      }
    }
  });
});
