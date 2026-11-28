/**
 * Spec tests — ShortcutEngine (spec/primitives/shortcut-engine.md; P12)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createShortcutEngine } from '../src';

type Mods = {
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: EventTarget | null;
};

const makeKey = (key: string, mods: Mods = {}) => {
  const event = {
    key,
    ctrlKey: mods.ctrlKey ?? false,
    metaKey: mods.metaKey ?? false,
    altKey: mods.altKey ?? false,
    shiftKey: mods.shiftKey ?? false,
    target: mods.target ?? null,
    preventDefault: vi.fn()
  };
  return event;
};

const noop = () => {};

describe('ShortcutEngine (P12) — parsing', () => {
  it('canonicalizes modifier and key names', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    engine.register({ id: 'save', keys: 'mod+shift+i', run: noop });
    expect(engine.list()).toEqual([
      { id: 'save', keys: ['Mod+Shift+I'], scope: 'global', profile: 'minimal' }
    ]);
  });

  it('throws on an unknown modifier naming the binding', () => {
    const engine = createShortcutEngine();
    expect(() =>
      engine.register({ id: 'bad', keys: 'Hyper+K', run: noop })
    ).toThrow(/Hyper\+K/);
  });

  it('throws on a chord without a key', () => {
    const engine = createShortcutEngine();
    expect(() => engine.register({ id: 'bad', keys: 'Mod+', run: noop })).toThrow(/Mod\+/);
  });
});

describe('ShortcutEngine (P12) — matching', () => {
  it('runs Mod+K on a non-mac platform', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    const event = makeKey('k', { ctrlKey: true });
    expect(engine.handleKey(event)).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('maps Mod to Meta on macOS', () => {
    const engine = createShortcutEngine({ platform: 'mac' });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(false);
    expect(engine.handleKey(makeKey('k', { metaKey: true }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('requires exactly the declared modifiers', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const run = vi.fn();
    engine.register({ id: 'save', keys: 'Mod+Shift+I', run });
    expect(engine.handleKey(makeKey('I', { ctrlKey: true }))).toBe(false);
    expect(engine.handleKey(makeKey('I', { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('distinguishes a letter from its shifted form', () => {
    const engine = createShortcutEngine();
    const run = vi.fn();
    engine.register({ id: 'next', keys: 'g', scope: 'component', run });
    expect(engine.handleKey(makeKey('G', { shiftKey: true }))).toBe(false);
    expect(engine.handleKey(makeKey('g'))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('ignores Shift for punctuation whose character already encodes it', () => {
    const engine = createShortcutEngine();
    const run = vi.fn();
    engine.register({ id: 'panel', keys: '?', run });
    expect(engine.handleKey(makeKey('?', { shiftKey: true }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('matches named keys case-insensitively', () => {
    const engine = createShortcutEngine();
    const run = vi.fn();
    engine.register({ id: 'toast', keys: 'f8', run });
    expect(engine.handleKey(makeKey('F8'))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('does not run when nothing matches', () => {
    const engine = createShortcutEngine();
    const event = makeKey('x');
    expect(engine.handleKey(event)).toBe(false);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it('honors preventDefault: false', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    engine.register({ id: 'typing', keys: 'Mod+K', run: noop, preventDefault: false });
    const event = makeKey('k', { ctrlKey: true });
    expect(engine.handleKey(event)).toBe(true);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});

describe('ShortcutEngine (P12) — scopes and profiles', () => {
  it('lets the innermost scope win', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const globalRun = vi.fn();
    const pageRun = vi.fn();
    const componentRun = vi.fn();
    engine.register({ id: 'g', keys: 'Mod+K', scope: 'global', run: globalRun });
    engine.register({ id: 'p', keys: 'Mod+K', scope: 'page', run: pageRun });
    engine.register({ id: 'c', keys: 'Mod+K', scope: 'component', run: componentRun });
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(true);
    expect(componentRun).toHaveBeenCalledTimes(1);
    expect(pageRun).not.toHaveBeenCalled();
    expect(globalRun).not.toHaveBeenCalled();
  });

  it('skips an inactive when() predicate', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const componentRun = vi.fn();
    const globalRun = vi.fn();
    engine.register({
      id: 'c',
      keys: 'Mod+K',
      scope: 'component',
      when: () => false,
      run: componentRun
    });
    engine.register({ id: 'g', keys: 'Mod+K', run: globalRun });
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(true);
    expect(componentRun).not.toHaveBeenCalled();
    expect(globalRun).toHaveBeenCalledTimes(1);
  });

  it('keeps power-user shortcuts inert under the minimal profile', () => {
    const engine = createShortcutEngine();
    const run = vi.fn();
    engine.register({ id: 'new', keys: 'n', profile: 'power-user', run });
    expect(engine.handleKey(makeKey('n'))).toBe(false);
    engine.setProfile('power-user');
    expect(engine.handleKey(makeKey('n'))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('ShortcutEngine (P12) — editable fields', () => {
  it('blocks shortcuts from editable targets unless allowed', () => {
    const editable = { editable: true } as unknown as EventTarget;
    const engine = createShortcutEngine({
      platform: 'other',
      isEditableTarget: (target) => target === editable
    });
    const run = vi.fn();
    engine.register({ id: 'sidebar', keys: 'Mod+\\', run });
    expect(engine.handleKey(makeKey('\\', { ctrlKey: true, target: editable }))).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('runs in an editable target when allowInEditable is set', () => {
    const editable = { editable: true } as unknown as EventTarget;
    const engine = createShortcutEngine({
      platform: 'other',
      isEditableTarget: (target) => target === editable
    });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run, allowInEditable: true });
    expect(engine.handleKey(makeKey('k', { ctrlKey: true, target: editable }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe('ShortcutEngine (P12) — registration, overrides and profiles', () => {
  it('replaces a registration with the same id', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const first = vi.fn();
    const second = vi.fn();
    engine.register({ id: 'save', keys: 'Mod+S', run: first });
    engine.register({ id: 'save', keys: 'Mod+K', run: second });
    engine.handleKey(makeKey('k', { ctrlKey: true }));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('unregisters idempotently', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const run = vi.fn();
    engine.register({ id: 'save', keys: 'Mod+S', run });
    engine.unregister('save');
    engine.unregister('save');
    engine.unregister('missing');
    expect(engine.handleKey(makeKey('s', { ctrlKey: true }))).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('applies overrides to matching and list()', () => {
    const engine = createShortcutEngine({
      platform: 'other',
      overrides: { 'command.open': ['Mod+Shift+K'] }
    });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    expect(engine.list()[0]!.keys).toEqual(['Mod+Shift+K']);
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(false);
    expect(engine.handleKey(makeKey('K', { ctrlKey: true, shiftKey: true }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('setOverrides takes effect immediately', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    engine.setOverrides({ 'command.open': ['Mod+P'] });
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(false);
    expect(engine.handleKey(makeKey('p', { ctrlKey: true }))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('omits disabled ids from list() and never runs them', () => {
    const engine = createShortcutEngine({ platform: 'other', disabled: ['command.open'] });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    expect(engine.list()).toEqual([]);
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });
});

describe('ShortcutEngine (P12) — conflicts', () => {
  it('throws on a collision in the same scope by default', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    engine.register({ id: 'a', keys: 'Mod+K', run: noop });
    expect(() => engine.register({ id: 'b', keys: 'Mod+K', run: noop })).toThrow(
      /collides/
    );
  });

  it('keeps the newest with last-wins', () => {
    const engine = createShortcutEngine({ platform: 'other', conflictStrategy: 'last-wins' });
    const first = vi.fn();
    const second = vi.fn();
    engine.register({ id: 'a', keys: 'Mod+K', run: first });
    engine.register({ id: 'b', keys: 'Mod+K', run: second });
    engine.handleKey(makeKey('k', { ctrlKey: true }));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('keeps the oldest with first-wins', () => {
    const engine = createShortcutEngine({ platform: 'other', conflictStrategy: 'first-wins' });
    const first = vi.fn();
    const second = vi.fn();
    engine.register({ id: 'a', keys: 'Mod+K', run: first });
    engine.register({ id: 'b', keys: 'Mod+K', run: second });
    engine.handleKey(makeKey('k', { ctrlKey: true }));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('reports collisions, reserved keys and single-character violations', () => {
    const engine = createShortcutEngine({
      platform: 'other',
      conflictStrategy: 'last-wins',
      reservedKeys: ['Mod+C']
    });
    engine.register({ id: 'a', keys: 'Mod+K', run: noop });
    engine.register({ id: 'b', keys: 'Mod+K', run: noop });
    engine.register({ id: 'copy', keys: 'Mod+C', run: noop });
    engine.register({ id: 'new', keys: 'n', run: noop });
    const problems = engine.check();
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'collision', keys: ['Mod+K'], scope: 'global' }),
        expect.objectContaining({ type: 'reserved', keys: ['Mod+C'], scope: 'global' }),
        expect.objectContaining({ type: 'single-character', keys: ['N'], scope: 'global' })
      ])
    );
  });

  it('accepts a punctuation single character globally and a letter in component scope', () => {
    const engine = createShortcutEngine();
    engine.register({ id: 'search', keys: '/', run: noop });
    engine.register({ id: 'next', keys: 'n', scope: 'component', run: noop });
    expect(engine.check()).toEqual([]);
  });

  it('accepts a single-character global shortcut in the power-user profile', () => {
    const engine = createShortcutEngine({ profile: 'power-user' });
    engine.register({ id: 'new', keys: 'n', run: noop });
    const problems = engine.check();
    expect(problems.filter((p) => p.type === 'single-character')).toEqual([]);
  });
});

describe('ShortcutEngine (P12) — sequences', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('captures the first chord and completes the sequence', () => {
    const engine = createShortcutEngine({ profile: 'power-user' });
    const run = vi.fn();
    engine.register({ id: 'go.dashboard', keys: 'g d', run });
    const first = makeKey('g');
    expect(engine.handleKey(first)).toBe(true);
    expect(first.preventDefault).toHaveBeenCalledTimes(1);
    expect(engine.pendingSequence()).toEqual(['G']);
    expect(run).not.toHaveBeenCalled();
    expect(engine.handleKey(makeKey('d'))).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
    expect(engine.pendingSequence()).toEqual([]);
  });

  it('clears the sequence on timeout', () => {
    const engine = createShortcutEngine({ profile: 'power-user', sequenceTimeoutMs: 500 });
    const run = vi.fn();
    engine.register({ id: 'go.dashboard', keys: 'g d', run });
    engine.handleKey(makeKey('g'));
    expect(engine.pendingSequence()).toEqual(['G']);
    vi.advanceTimersByTime(499);
    expect(engine.pendingSequence()).toEqual(['G']);
    vi.advanceTimersByTime(1);
    expect(engine.pendingSequence()).toEqual([]);
    expect(run).not.toHaveBeenCalled();
  });

  it('a non-matching chord clears the sequence and is matched on its own', () => {
    const engine = createShortcutEngine({ platform: 'other', profile: 'power-user' });
    const run = vi.fn();
    const solo = vi.fn();
    engine.register({ id: 'go.dashboard', keys: 'g d', run });
    engine.register({ id: 'open', keys: 'Mod+K', run: solo });
    engine.handleKey(makeKey('g'));
    expect(engine.handleKey(makeKey('k', { ctrlKey: true }))).toBe(true);
    expect(engine.pendingSequence()).toEqual([]);
    expect(solo).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
  });

  it('can be cleared explicitly', () => {
    const engine = createShortcutEngine({ profile: 'power-user' });
    engine.register({ id: 'go.dashboard', keys: 'g d', run: noop });
    engine.handleKey(makeKey('g'));
    engine.clearSequence();
    expect(engine.pendingSequence()).toEqual([]);
  });
});

describe('ShortcutEngine (P12) — listener', () => {
  it('attaches exactly one listener and detaches idempotently', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    const run = vi.fn();
    engine.register({ id: 'command.open', keys: 'Mod+K', run });
    const target = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };
    engine.attach(target as unknown as Window);
    expect(target.addEventListener).toHaveBeenCalledTimes(1);
    expect(target.addEventListener.mock.calls[0]![0]).toBe('keydown');
    engine.attach(target as unknown as Window);
    expect(target.addEventListener).toHaveBeenCalledTimes(2);
    engine.detach();
    engine.detach();
    expect(target.removeEventListener).toHaveBeenCalled();
    const listener = target.addEventListener.mock.calls.at(-1)![1] as (e: unknown) => void;
    listener(makeKey('k', { ctrlKey: true }));
    expect(run).not.toHaveBeenCalled();
  });

  it('does not throw out of the listener', () => {
    const engine = createShortcutEngine({ platform: 'other' });
    engine.register({
      id: 'boom',
      keys: 'Mod+K',
      run: () => {
        throw new Error('boom');
      }
    });
    const target = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
    engine.attach(target as unknown as Window);
    const listener = target.addEventListener.mock.calls[0]![1] as (e: unknown) => void;
    expect(() => listener(makeKey('k', { ctrlKey: true }))).not.toThrow();
  });
});
