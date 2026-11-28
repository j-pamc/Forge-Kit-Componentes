/**
 * ShortcutEngine — primitive P12 (spec/primitives/shortcut-engine.md)
 * Framework-free registry and matcher: scopes, profiles, collisions and remapping.
 */

export type ShortcutScope = 'component' | 'page' | 'global';
export type ShortcutProfile = 'minimal' | 'power-user';
export type ShortcutConflictStrategy = 'error' | 'last-wins' | 'first-wins';

export interface ShortcutKeyEvent {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: EventTarget | null;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

export interface ShortcutRegistration {
  id: string;
  keys: string | string[];
  run: (event: ShortcutKeyEvent) => void;
  scope?: ShortcutScope;
  profile?: ShortcutProfile;
  /** Extra condition; receives the key event while matching (undefined when listing). */
  when?: (event?: ShortcutKeyEvent) => boolean;
  allowInEditable?: boolean;
  preventDefault?: boolean;
  description?: string;
}

export interface ShortcutInfo {
  id: string;
  keys: string[];
  scope: ShortcutScope;
  profile: ShortcutProfile;
  description?: string;
}

export interface ShortcutProblem {
  type: 'collision' | 'reserved' | 'single-character';
  keys: string[];
  scope: ShortcutScope;
  ids: string[];
}

export interface ShortcutEventTarget {
  addEventListener(
    type: string,
    listener: (event: KeyboardEvent) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
  removeEventListener(
    type: string,
    listener: (event: KeyboardEvent) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
}

export interface ShortcutEngineOptions {
  profile?: ShortcutProfile;
  overrides?: Record<string, string[]>;
  disabled?: string[];
  conflictStrategy?: ShortcutConflictStrategy;
  sequenceTimeoutMs?: number;
  platform?: 'mac' | 'other';
  reservedKeys?: string[];
  isEditableTarget?: (target: EventTarget | null) => boolean;
  onConflict?: (problem: ShortcutProblem) => void;
}

export interface ShortcutEngine {
  register(registration: ShortcutRegistration): () => void;
  unregister(id: string): void;
  handleKey(event: ShortcutKeyEvent): boolean;
  attach(target: ShortcutEventTarget): void;
  detach(): void;
  list(): ShortcutInfo[];
  check(): ShortcutProblem[];
  setProfile(profile: ShortcutProfile): void;
  setOverrides(overrides: Record<string, string[]>): void;
  clearSequence(): void;
  pendingSequence(): string[];
}

interface StoredRegistration extends ShortcutRegistration {
  scope: ShortcutScope;
  profile: ShortcutProfile;
  order: number;
}

interface Chord {
  display: string;
  keyMatch: string;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
  explicitShift: boolean;
  isLetter: boolean;
  isAlnumSingle: boolean;
}

interface Binding {
  scope: ShortcutScope;
  chords: Chord[];
  canonical: string[];
  seqKey: string;
}

interface Match {
  reg: StoredRegistration;
  binding: Binding;
}

const SCOPE_PRIORITY: Record<ShortcutScope, number> = {
  component: 3,
  page: 2,
  global: 1
};

const MODIFIER_ALIASES: Record<string, 'mod' | 'ctrl' | 'alt' | 'shift' | 'meta'> = {
  mod: 'mod',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  shift: 'shift',
  meta: 'meta',
  cmd: 'meta',
  command: 'meta',
  win: 'meta',
  super: 'meta'
};

const NAMED_KEYS: Record<string, string> = {
  enter: 'Enter',
  esc: 'Escape',
  escape: 'Escape',
  tab: 'Tab',
  space: 'Space',
  backspace: 'Backspace',
  delete: 'Delete',
  del: 'Delete',
  insert: 'Insert',
  ins: 'Insert',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pagedown: 'PageDown',
  arrowup: 'ArrowUp',
  arrowdown: 'ArrowDown',
  arrowleft: 'ArrowLeft',
  arrowright: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  contextmenu: 'ContextMenu',
  capslock: 'CapsLock',
  numlock: 'NumLock',
  scrolllock: 'ScrollLock',
  pause: 'Pause',
  printscreen: 'PrintScreen'
};

const DEFAULT_SEQUENCE_TIMEOUT_MS = 1000;

function canonicalKey(raw: string): string {
  if (raw === ' ') return 'Space';
  if (raw.length === 1) return /[a-z]/i.test(raw) ? raw.toUpperCase() : raw;
  const lower = raw.toLowerCase();
  if (/^f([1-9]|1[0-9]|2[0-4])$/.test(lower)) return lower.toUpperCase();
  return NAMED_KEYS[lower] ?? raw;
}

function keyMatcher(display: string): string {
  if (display === 'Space') return ' ';
  return display.length === 1 ? (/[A-Za-z]/.test(display) ? display.toLowerCase() : display) : display.toLowerCase();
}

function parseChord(token: string, platform: 'mac' | 'other', binding: string): Chord {
  const parts = token === '+' ? ['+'] : token.split('+');
  if (parts.length === 0 || parts.some((part) => part === '')) {
    throw new Error(`[ForgeKC] Invalid shortcut binding "${binding}" (empty part in "${token}")`);
  }
  const rawKey = parts.pop()!;
  if (!rawKey) {
    throw new Error(`[ForgeKC] Invalid shortcut binding "${binding}" (missing key in "${token}")`);
  }

  const modifiers = new Set<'mod' | 'ctrl' | 'alt' | 'shift' | 'meta'>();
  for (const part of parts) {
    const modifier = MODIFIER_ALIASES[part.toLowerCase()];
    if (!modifier) {
      throw new Error(`[ForgeKC] Invalid shortcut binding "${binding}" (unknown modifier "${part}")`);
    }
    modifiers.add(modifier);
  }

  const displayKey = canonicalKey(rawKey);
  const displayParts: string[] = [];
  if (modifiers.has('mod')) displayParts.push('Mod');
  if (modifiers.has('ctrl')) displayParts.push('Ctrl');
  if (modifiers.has('alt')) displayParts.push('Alt');
  if (modifiers.has('shift')) displayParts.push('Shift');
  if (modifiers.has('meta')) displayParts.push('Meta');
  displayParts.push(displayKey);

  const explicitShift = modifiers.has('shift');
  return {
    display: displayParts.join('+'),
    keyMatch: keyMatcher(displayKey),
    ctrl: modifiers.has('ctrl') || (modifiers.has('mod') && platform !== 'mac'),
    meta: modifiers.has('meta') || (modifiers.has('mod') && platform === 'mac'),
    alt: modifiers.has('alt'),
    shift: explicitShift,
    explicitShift,
    isLetter: /^[A-Za-z]$/.test(displayKey),
    isAlnumSingle: /^[A-Za-z0-9]$/.test(displayKey)
  };
}

function parseBinding(binding: string, platform: 'mac' | 'other'): Chord[] {
  const tokens = binding.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    throw new Error(`[ForgeKC] Invalid shortcut binding "${binding}" (empty binding)`);
  }
  return tokens.map((token) => parseChord(token, platform, binding));
}

function normalizeEventKey(key: string): string {
  if (key === ' ') return ' ';
  if (key.length === 1) return /[A-Za-z]/.test(key) ? key.toLowerCase() : key;
  return key.toLowerCase();
}

function chordMatches(chord: Chord, event: ShortcutKeyEvent): boolean {
  if (!!event.ctrlKey !== chord.ctrl) return false;
  if (!!event.metaKey !== chord.meta) return false;
  if (!!event.altKey !== chord.alt) return false;
  if (normalizeEventKey(event.key) !== chord.keyMatch) return false;
  if (chord.explicitShift && !event.shiftKey) return false;
  if (!chord.explicitShift && chord.isLetter && event.shiftKey) return false;
  return true;
}

function defaultEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const element = target as { closest?: (selector: string) => unknown };
  if (typeof element.closest !== 'function') return false;
  return !!element.closest('input, textarea, select, [contenteditable="true"]');
}

function detectPlatform(): 'mac' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const platform = navigator.platform ?? '';
  return /mac|iphone|ipad|ipod/i.test(platform) ? 'mac' : 'other';
}

export function createShortcutEngine(options: ShortcutEngineOptions = {}): ShortcutEngine {
  const platform = options.platform ?? detectPlatform();
  const conflictStrategy = options.conflictStrategy ?? 'error';
  const sequenceTimeoutMs = options.sequenceTimeoutMs ?? DEFAULT_SEQUENCE_TIMEOUT_MS;
  const isEditableTarget = options.isEditableTarget ?? defaultEditableTarget;

  let profile: ShortcutProfile = options.profile ?? 'minimal';
  let overrides: Record<string, string[]> = { ...(options.overrides ?? {}) };
  const disabled = new Set(options.disabled ?? []);

  const registrations = new Map<string, StoredRegistration>();
  let orderCounter = 0;
  let pending: string[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let attachedTarget: ShortcutEventTarget | null = null;
  let attachedListener: ((event: KeyboardEvent) => void) | null = null;
  let attached = false;

  const isActive = (reg: StoredRegistration, event?: ShortcutKeyEvent): boolean => {
    if (disabled.has(reg.id)) return false;
    if (reg.profile === 'power-user' && profile !== 'power-user') return false;
    if (reg.when && !reg.when(event)) return false;
    return true;
  };

  const bindingStrings = (reg: ShortcutRegistration): string[] => {
    const override = overrides[reg.id];
    if (override) return override;
    return Array.isArray(reg.keys) ? reg.keys : [reg.keys];
  };

  const bindingsOf = (reg: StoredRegistration): Binding[] => {
    return bindingStrings(reg).map((keys) => {
      const chords = parseBinding(keys, platform);
      const canonical = chords.map((chord) => chord.display);
      return { scope: reg.scope, chords, canonical, seqKey: canonical.join(' ') };
    });
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const resetSequence = () => {
    clearTimer();
    pending = [];
  };

  const restartTimer = () => {
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      pending = [];
    }, sequenceTimeoutMs);
  };

  const pick = (matches: Match[]): Match => {
    let bestPriority = -1;
    for (const match of matches) {
      const priority = SCOPE_PRIORITY[match.binding.scope];
      if (priority > bestPriority) bestPriority = priority;
    }
    const pool = matches.filter((match) => SCOPE_PRIORITY[match.binding.scope] === bestPriority);
    const first = pool[0]!;
    if (pool.length === 1) return first;
    if (conflictStrategy === 'first-wins') {
      return pool.reduce((best, match) => (match.reg.order < best.reg.order ? match : best), first);
    }
    return pool.reduce((best, match) => (match.reg.order > best.reg.order ? match : best), first);
  };

  const runMatch = (match: Match, event: ShortcutKeyEvent): boolean => {
    if (match.reg.preventDefault !== false) event.preventDefault?.();
    match.reg.run(event);
    return true;
  };

  const collectMatches = (event: ShortcutKeyEvent): Match[] => {
    const editable = isEditableTarget(event.target ?? null);
    const matches: Match[] = [];
    for (const reg of registrations.values()) {
      if (!isActive(reg, event)) continue;
      if (editable && reg.allowInEditable !== true) continue;
      for (const binding of bindingsOf(reg)) {
        matches.push({ reg, binding });
      }
    }
    return matches;
  };

  const conflictsWith = (candidate: Binding): StoredRegistration[] => {
    const found: StoredRegistration[] = [];
    for (const other of registrations.values()) {
      if (!isActive(other)) continue;
      for (const binding of bindingsOf(other)) {
        if (binding.scope === candidate.scope && binding.seqKey === candidate.seqKey) {
          found.push(other);
          break;
        }
      }
    }
    return found;
  };

  const handleKey = (event: ShortcutKeyEvent): boolean => {
    const matches = collectMatches(event);

    if (pending.length > 0) {
      const continuation = matches.filter(
        (match) =>
          match.binding.chords.length > pending.length &&
          match.binding.canonical.slice(0, pending.length).join(' ') === pending.join(' ') &&
          chordMatches(match.binding.chords[pending.length]!, event)
      );
      if (continuation.length > 0) {
        const ready = continuation.filter(
          (match) => match.binding.chords.length === pending.length + 1
        );
        if (ready.length > 0) {
          const chosen = pick(ready);
          resetSequence();
          return runMatch(chosen, event);
        }
        pending = [...pending, continuation[0]!.binding.chords[pending.length]!.display];
        restartTimer();
        event.preventDefault?.();
        return true;
      }
      resetSequence();
    }

    const singleMatches = matches.filter(
      (match) => match.binding.chords.length === 1 && chordMatches(match.binding.chords[0]!, event)
    );
    if (singleMatches.length > 0) {
      return runMatch(pick(singleMatches), event);
    }

    const sequenceStarts = matches.filter(
      (match) => match.binding.chords.length > 1 && chordMatches(match.binding.chords[0]!, event)
    );
    if (sequenceStarts.length > 0) {
      pending = [sequenceStarts[0]!.binding.chords[0]!.display];
      restartTimer();
      event.preventDefault?.();
      return true;
    }

    return false;
  };

  const register = (registration: ShortcutRegistration): (() => void) => {
    const stored: StoredRegistration = {
      ...registration,
      scope: registration.scope ?? 'global',
      profile: registration.profile ?? 'minimal',
      order: ++orderCounter
    };

    const candidateBindings = bindingsOf(stored);
    for (const candidate of candidateBindings) {
      const colliding = conflictsWith(candidate);
      if (colliding.length === 0) continue;
      const problem: ShortcutProblem = {
        type: 'collision',
        keys: candidate.canonical,
        scope: candidate.scope,
        ids: [colliding[0]!.id, stored.id]
      };
      options.onConflict?.(problem);
      if (conflictStrategy === 'error') {
        throw new Error(
          `[ForgeKC] Shortcut "${candidate.seqKey}" collides with "${colliding[0]!.id}" in ${candidate.scope} scope`
        );
      }
    }

    registrations.set(stored.id, stored);
    return () => {
      if (registrations.get(stored.id) === stored) registrations.delete(stored.id);
    };
  };

  const unregister = (id: string) => {
    registrations.delete(id);
  };

  const list = (): ShortcutInfo[] => {
    const out: ShortcutInfo[] = [];
    for (const reg of [...registrations.values()].sort((a, b) => a.order - b.order)) {
      if (!isActive(reg)) continue;
      const info: ShortcutInfo = {
        id: reg.id,
        keys: bindingsOf(reg).map((binding) => binding.seqKey),
        scope: reg.scope,
        profile: reg.profile
      };
      if (reg.description !== undefined) info.description = reg.description;
      out.push(info);
    }
    return out;
  };

  const check = (): ShortcutProblem[] => {
    const problems: ShortcutProblem[] = [];
    const seen = new Set<string>();
    const push = (problem: ShortcutProblem) => {
      const key = `${problem.type}|${problem.scope}|${problem.keys.join(' ')}|${problem.ids.join(',')}`;
      if (seen.has(key)) return;
      seen.add(key);
      problems.push(problem);
    };

    const reserved = new Set<string>();
    for (const reservedBinding of options.reservedKeys ?? []) {
      try {
        reserved.add(parseBinding(reservedBinding, platform).map((chord) => chord.display).join(' '));
      } catch {
        // an invalid reserved entry cannot collide with anything
      }
    }

    const groups = new Map<string, { scope: ShortcutScope; keys: string[]; ids: Set<string> }>();
    for (const reg of registrations.values()) {
      if (!isActive(reg)) continue;
      for (const binding of bindingsOf(reg)) {
        if (reserved.has(binding.seqKey)) {
          push({ type: 'reserved', keys: binding.canonical, scope: binding.scope, ids: [reg.id] });
        }
        const chord = binding.chords[0]!;
        if (
          binding.chords.length === 1 &&
          chord.isAlnumSingle &&
          !chord.ctrl &&
          !chord.meta &&
          !chord.alt &&
          !chord.explicitShift &&
          binding.scope !== 'component' &&
          profile !== 'power-user'
        ) {
          push({ type: 'single-character', keys: binding.canonical, scope: binding.scope, ids: [reg.id] });
        }

        const groupKey = `${binding.scope}|${binding.seqKey}`;
        const group = groups.get(groupKey);
        if (group) {
          group.ids.add(reg.id);
        } else {
          groups.set(groupKey, { scope: binding.scope, keys: binding.canonical, ids: new Set([reg.id]) });
        }
      }
    }

    for (const group of groups.values()) {
      if (group.ids.size < 2) continue;
      const problem: ShortcutProblem = {
        type: 'collision',
        keys: group.keys,
        scope: group.scope,
        ids: [...group.ids].sort()
      };
      push(problem);
      options.onConflict?.(problem);
    }

    return problems;
  };

  const attach = (target: ShortcutEventTarget) => {
    detach();
    attached = true;
    attachedTarget = target;
    attachedListener = (event: KeyboardEvent) => {
      if (!attached) return;
      try {
        handleKey(event);
      } catch {
        // an action must never break the event dispatch
      }
    };
    target.addEventListener('keydown', attachedListener);
  };

  const detach = () => {
    attached = false;
    if (attachedTarget && attachedListener) {
      attachedTarget.removeEventListener('keydown', attachedListener);
    }
    attachedTarget = null;
    attachedListener = null;
  };

  const setProfile = (next: ShortcutProfile) => {
    profile = next;
  };

  const setOverrides = (next: Record<string, string[]>) => {
    const copy: Record<string, string[]> = {};
    for (const [id, keys] of Object.entries(next)) {
      for (const key of keys) parseBinding(key, platform);
      copy[id] = [...keys];
    }
    overrides = copy;
  };

  return {
    register,
    unregister,
    handleKey,
    attach,
    detach,
    list,
    check,
    setProfile,
    setOverrides,
    clearSequence: resetSequence,
    pendingSequence: () => [...pending]
  };
}
