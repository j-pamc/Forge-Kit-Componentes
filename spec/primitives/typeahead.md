# Spec: Typeahead (primitive P6)

- Primitive: P6 (file 01, section 2) · Package: `@forgekc/behaviors`
- Spec source: W3C ARIA APG — *Listbox* and *Menu* type-ahead behaviour; keyboard interface notes
- Status: approved for implementation (2026-11-08)
- Consumers: Select, Combobox, Listbox-based components (T6.5+), future Menu/Tree

## 1. Purpose

Jump between items by typing a prefix of their text, as a single focus target — the APG type-ahead used by listboxes, menus and combo boxes.

## 2. API

```ts
interface TypeaheadItem { text: string; disabled?: boolean }

createTypeahead({
  items: () => TypeaheadItem[],          // live snapshot (getter)
  currentIndex: () => number,            // -1 when nothing focused
  onMatch: (index: number) => void,      // move focus/selection here
  onBufferChange?: (buffer: string) => void,
  timeoutMs?: number                     // default 500
}) => {
  handleKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean;
  reset(): void;
  buffer(): string;
}
```

## 3. Behaviour (testable rules)

1. **Printable keys append** to the buffer: `key.length === 1`, no `ctrlKey`/`metaKey`/`altKey`. Matching is case-insensitive.
2. **Search order:** start at `currentIndex + 1` (or `0` when `-1`), wrap around to the beginning; **skip disabled** items.
3. **Single character** matches the first item whose text starts with it (in that order); **repeating the same character cycles** to the next occurrence (APG pattern: `b`, `b` → next `b` item).
4. **Multi-character buffer** matches items whose text starts with the whole buffer (case-insensitive); the buffer is searched before the timeout clears it.
5. **Space:** when the buffer is empty the key is **not consumed** (returns `false` — the consumer uses Space for selection); when the buffer is non-empty, Space is appended and searched.
6. **Non-printable keys** (Escape, arrows, Enter, Tab…) return `false` **and reset** the buffer.
7. **`handleKey` returns `true`** when the key was absorbed into the buffer (whether or not it matched); `onMatch` only fires on a match.
8. **Timeout:** after `timeoutMs` without a printable key, the buffer clears (observable via `buffer()` and `onBufferChange`).
9. **No match:** nothing happens (no `onMatch`), the buffer keeps growing until timeout.
10. **Deterministic:** same key sequence and item list → same matches (pure logic; only the timer is side-effectful).

## 4. A11y / integration

- The consumer keeps a single tab stop (roving focus, P5) and moves focus on `onMatch`.
- Optional `onBufferChange` feeds an APG-style status announcement ("banana") via LiveRegion (P9) — not implemented here.

## 5. Required tests

Order/wraparound, case-insensitivity, multi-char prefix, repeat-character cycling, disabled skipping, Space rules (empty vs non-empty), non-printable reset, modifier keys ignored, timeout clears (fake timers), no-match no-callback, determinism.

## 6. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; original implementation from the public spec text",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/listbox/"],
  "assistedBy": null
}
```
