# Spec: ShortcutEngine (primitive P12)

- Primitive: P12 (file 01, section 2) · Package: `@forgekc/core` (L3)
- Spec source: WCAG 2.1 SC 2.1.4 (Character Key Shortcuts, including the remap/turn-off requirement); WHATWG UI Events — `KeyboardEvent.key` and `KeyboardEvent.code`
- Status: approved for implementation (2026-11-11)
- Consumers: ForgeKCProvider (global defaults), Sidebar (`Mod+\`), Toast (`F8`), future Command palette (B26 ShortcutPanel), Angular/Blazor adapters

## 1. Purpose

One deterministic keyboard-shortcut registry and matcher: register actions with a scope, a profile and one or more key bindings; resolve the innermost scope; apply user overrides, disabled ids and profiles; report collisions. It is framework-free and DOM-independent at its core — the single `keydown` listener is opt-in through `attach()`.

Everything the user can trigger by a character key must be discoverable and remappable, and must never fire while typing in a field (WCAG 2.1.4).

## 2. API

```ts
type ShortcutScope = 'component' | 'page' | 'global';
type ShortcutProfile = 'minimal' | 'power-user';
type ShortcutConflictStrategy = 'error' | 'last-wins' | 'first-wins';

interface ShortcutRegistration {
  id: string;
  keys: string | string[];          // e.g. 'Mod+K', ['/'], 'g d'
  run: (event: ShortcutKeyEvent) => void;
  scope?: ShortcutScope;            // default 'global'
  profile?: ShortcutProfile;        // default 'minimal'
  when?: () => boolean;             // active predicate (e.g. component focused)
  allowInEditable?: boolean;        // default false
  preventDefault?: boolean;         // default true
  description?: string;
}

interface ShortcutKeyEvent {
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

interface ShortcutEngineOptions {
  profile?: ShortcutProfile;                 // default 'minimal'
  overrides?: Record<string, string[]>;      // id -> replacement keys
  disabled?: string[];
  conflictStrategy?: ShortcutConflictStrategy; // default 'error'
  sequenceTimeoutMs?: number;                // default 1000
  platform?: 'mac' | 'other';                // default: detected from navigator
  reservedKeys?: string[];                   // supplied by T3.12
  isEditableTarget?: (target: EventTarget | null) => boolean;
  onConflict?: (problem: ShortcutProblem) => void;
}

interface ShortcutProblem {
  type: 'collision' | 'reserved' | 'single-character';
  keys: string[];                            // normalized binding that caused it
  scope: ShortcutScope;
  ids: string[];
}

interface ShortcutEngine {
  register(registration: ShortcutRegistration): () => void;
  unregister(id: string): void;
  handleKey(event: ShortcutKeyEvent): boolean;
  attach(target: Window | Document | HTMLElement): void;
  detach(): void;
  list(): ShortcutInfo[];
  check(): ShortcutProblem[];
  setProfile(profile: ShortcutProfile): void;
  setOverrides(overrides: Record<string, string[]>): void;
  clearSequence(): void;
  pendingSequence(): string[];
}

createShortcutEngine(options?: ShortcutEngineOptions): ShortcutEngine;
```

`ShortcutInfo` is `{ id, keys, scope, profile, description? }`.

## 3. Behaviour (testable rules)

1. **Parsing.** A binding is one or more chords separated by whitespace (`'g d'`). Each chord is `[Modifier+…]+Key`. Modifier names are case-insensitive: `mod`, `ctrl`/`control`, `alt`/`option`, `shift`, `meta`/`cmd`/`command`. `Mod` is `Meta` on macOS and `Ctrl` elsewhere. A chord without a key, an unknown modifier, or an empty binding throws an `Error` naming the binding.
2. **Normalization.** Chords are canonicalized (`mod+shift+i` → `Mod+Shift+I`) so `list()`/`check()` compare deterministically and the displayed keys are stable. Key names are case-insensitive (`enter` → `Enter`, `escape` → `Escape`, `f8` → `F8`); a single letter is upper-cased in the canonical form.
3. **Registration.** `register` returns an idempotent unregister function. Re-registering the same `id` replaces the previous registration. `unregister(id)` for an unknown id is a no-op.
4. **Overrides and disabled.** `overrides[id]` replaces that id's keys; `disabled` ids never run (but still appear in `list()` when remappable? No — disabled ids are omitted from `list()`). `setOverrides` and `setProfile` take effect immediately.
5. **Profiles.** A registration with `profile: 'power-user'` is inert unless the engine profile is `'power-user'`. The default profile is `'minimal'`.
6. **Editable fields.** When `event.target` is editable (input, textarea, select, `contenteditable`) a shortcut only runs if `allowInEditable` is `true`. The default `isEditableTarget` uses `closest('input, textarea, select, [contenteditable="true"]')` when the DOM is present; a custom predicate can be supplied.
7. **Modifier matching is exact.** `Ctrl`, `Meta` and `Alt` must match exactly (pressed = required). `Shift` is ignored for named keys and non-letter single characters (the character already encodes it, e.g. `?`), is honored when the binding spells `Shift`, and otherwise a single letter matches only without `Shift` (`g` ≠ `G`).
8. **Scope resolution.** When a chord matches several active shortcuts, the innermost scope wins: `component` > `page` > `global`. In the same scope the `conflictStrategy` decides (`error` throws on registration, `last-wins` uses the newest, `first-wins` keeps the oldest). A `when()` returning `false` makes the shortcut inactive.
9. **Single-character rule.** A binding whose final key is a single letter or digit with no modifiers may only be `component`-scoped, or registered in the `power-user` profile. `check()` reports `single-character` otherwise. Punctuation (`/`, `?`) is exempt because it is not a character key for WCAG 2.1.4 purposes.
10. **Collisions.** Two active shortcuts with the same normalized binding in the same scope are a `collision`; `check()` lists them once per binding and `onConflict` fires. Reserved bindings (option `reservedKeys`) are a `reserved` problem.
11. **Sequences.** For `'g d'`, the first chord is captured (returns `true`, calls `preventDefault`, no `run`). A following chord within `sequenceTimeoutMs` completes the sequence and runs it. A non-matching chord clears the sequence first and is then matched on its own. Timeout clears the buffer. `pendingSequence()` exposes the captured chords and `clearSequence()` empties them.
12. **Return value.** `handleKey` returns `true` when a shortcut ran or a sequence prefix was captured; `false` when nothing matched. When it returns `true` and `preventDefault !== false`, it calls `event.preventDefault()`.
13. **Listener.** `attach(target)` installs exactly one `keydown` listener; calling it again moves the listener; `detach()` removes it and is idempotent. The listener calls `handleKey` and never throws out of the event handler.
14. **No state on failure.** An unmatched or inactive key never runs, never mutates the sequence buffer beyond rule 11, and never calls `onConflict`.
15. **Determinism.** For the same registrations, platform, profile and key sequence, the outcome is identical; the only side effect is the sequence timer.

## 4. A11y / integration

- Implements SC 2.1.4: character shortcuts exist only in component scope or under the opt-in power-user profile; every binding is exposed through `list()` so the ShortcutPanel/tooltips can show and remap it (`overrides`).
- Escape stays owned by LayerStack (P2), and widget keys by their APG patterns; the engine is for application commands.

## 5. Required tests

Parsing (modifiers, `Mod` per platform, sequences, invalid bindings); canonical display; registration/unregister/replace; overrides and disabled; profile gating; editable-target blocking and `allowInEditable`; exact modifier matching and `Shift` rules; scope precedence; `when` predicate; `error`/`last-wins`/`first-wins`; collision and single-character and reserved `check()`; sequence capture, completion, mismatch, timeout (fake timers); return value and `preventDefault`; attach/detach idempotency; determinism.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-11",
  "declaration": "No third-party source code consulted or copied; original implementation from the WCAG 2.1.4 description, the UI Events KeyboardEvent attributes",
  "referencesConsulted": [
    "https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html",
    "https://www.w3.org/TR/uievents/#keyboardevent"
  ],
  "assistedBy": null
}
```

---

Checklist: no framework imports; no global singletons (the listener is per-instance and opt-in); `detach()` idempotent; every rule in section 3 covered by a test in section 5.
