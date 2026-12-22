/**
 * Spec tests — Typeahead (spec/primitives/typeahead.md; P6)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// @ts-expect-error — importing with .ts extension (tests are not compiled to dist)
import { createTypeahead } from '../src/index.ts';

type Mods = { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean };
const key = (k: string, mods: Mods = {}) => ({
  key: k,
  ctrlKey: mods.ctrlKey ?? false,
  metaKey: mods.metaKey ?? false,
  altKey: mods.altKey ?? false
});

type Item = { text: string; disabled?: boolean };

/** Harness with a live currentIndex the way a consumer keeps it. */
const harness = (items: Array<string | Item>, start = -1) => {
  // fixture convenience: bare strings become { text }
  const normalized: Item[] = items.map((i) => (typeof i === 'string' ? { text: i } : i));
  let index = start;
  const onMatch = vi.fn((i: number) => {
    index = i;
  });
  const onBufferChange = vi.fn();
  const ta = createTypeahead({
    items: () => normalized,
    currentIndex: () => index,
    onMatch,
    onBufferChange
  });
  return { ta, onMatch, onBufferChange, current: () => index };
};

describe('Typeahead (P6) — matching', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('single character matches the first item from currentIndex + 1, wrapping', () => {
    const h = harness(['Apple', 'Banana', 'Cherry']);
    expect(h.ta.handleKey(key('a'))).toBe(true);
    expect(h.onMatch).toHaveBeenCalledWith(0); // start -1 → from 0
    // independent searches: let the buffer time out between keystrokes
    vi.advanceTimersByTime(500);
    expect(h.ta.handleKey(key('b'))).toBe(true);
    expect(h.onMatch).toHaveBeenCalledWith(1);
    vi.advanceTimersByTime(500);
    // wrap around: from 1, "a" goes back to 0
    expect(h.ta.handleKey(key('a'))).toBe(true);
    expect(h.onMatch).toHaveBeenLastCalledWith(0);
  });

  it('matching is case-insensitive', () => {
    const h = harness(['Apple', 'Banana'], 0);
    h.ta.handleKey(key('B'));
    expect(h.onMatch).toHaveBeenCalledWith(1);
  });

  it('matching ignores accents on either side', () => {
    const h = harness(['Configuração', 'Sessão'], -1);
    for (const char of 'configuracao') h.ta.handleKey(key(char));
    expect(h.onMatch).toHaveBeenCalledWith(0);

    vi.advanceTimersByTime(500);
    for (const char of 'sessao') h.ta.handleKey(key(char));
    expect(h.onMatch).toHaveBeenLastCalledWith(1);
  });

  it('multi-character buffer matches by full prefix', () => {
    const h = harness(['Blue sky', 'Banana']);
    expect(h.ta.handleKey(key('b'))).toBe(true);
    expect(h.ta.handleKey(key('l'))).toBe(true);
    expect(h.ta.buffer()).toBe('bl');
    expect(h.onMatch).toHaveBeenCalledWith(0); // "Blue sky"
  });

  it('repeating the same character cycles to the next occurrence (APG)', () => {
    const h = harness(['Ball', 'Bell', 'Ball']);
    h.ta.handleKey(key('b'));
    expect(h.onMatch).toHaveBeenLastCalledWith(0); // first "b" item
    h.ta.handleKey(key('b'));
    expect(h.onMatch).toHaveBeenLastCalledWith(1); // cycles to next "b" item
    h.ta.handleKey(key('b'));
    expect(h.onMatch).toHaveBeenLastCalledWith(2);
    h.ta.handleKey(key('b'));
    expect(h.onMatch).toHaveBeenLastCalledWith(0); // wrapped
  });

  it('disabled items are skipped', () => {
    const h = harness(['Apple', { text: 'Banana', disabled: true }, 'Blue sky'], 0);
    h.ta.handleKey(key('b'));
    // Banana skipped → only "Blue sky" qualifies after wrap
    expect(h.onMatch).toHaveBeenCalledWith(2);
    expect(h.onMatch).not.toHaveBeenCalledWith(1);
  });

  it('no match: absorbed (true) but no onMatch', () => {
    const h = harness(['Apple']);
    expect(h.ta.handleKey(key('z'))).toBe(true);
    expect(h.onMatch).not.toHaveBeenCalled();
  });

  it('deterministic: the same key sequence yields the same matches', () => {
    const seq = ['a', 'b', 'a'];
    const run = () => {
      const h = harness(['Apple', 'Banana', 'Avocado']);
      for (const k of seq) h.ta.handleKey(key(k));
      return h.onMatch.mock.calls.map((c) => c[0]);
    };
    expect(run()).toEqual(run());
  });
});

describe('Typeahead (P6) — keys that are not search input', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('Space with an empty buffer is not consumed (selection keeps it)', () => {
    const h = harness(['Blue sky']);
    expect(h.ta.handleKey(key(' '))).toBe(false);
    expect(h.ta.buffer()).toBe('');
    expect(h.onMatch).not.toHaveBeenCalled();
  });

  it('Space with a non-empty buffer is appended and searched', () => {
    const h = harness(['Blue sky', 'Banana']);
    h.ta.handleKey(key('b'));
    expect(h.ta.handleKey(key(' '))).toBe(true);
    expect(h.ta.buffer()).toBe('b ');
    expect(h.onMatch).toHaveBeenCalledWith(0); // "Blue sky"
  });

  it('non-printable keys return false and reset the buffer', () => {
    const h = harness(['Apple']);
    h.ta.handleKey(key('a'));
    expect(h.ta.buffer()).toBe('a');
    expect(h.ta.handleKey(key('Escape'))).toBe(false);
    expect(h.ta.buffer()).toBe('');
    expect(h.ta.handleKey(key('ArrowDown'))).toBe(false);
    expect(h.ta.buffer()).toBe('');
  });

  it('modifier combinations are ignored', () => {
    const h = harness(['Apple']);
    expect(h.ta.handleKey(key('k', { ctrlKey: true }))).toBe(false);
    expect(h.ta.handleKey(key('k', { metaKey: true }))).toBe(false);
    expect(h.ta.handleKey(key('k', { altKey: true }))).toBe(false);
    expect(h.ta.buffer()).toBe('');
  });
});

describe('Typeahead (P6) — timeout (spec rule 8)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('the buffer clears after timeoutMs (default 500) and reports it', () => {
    const h = harness(['Apple']);
    h.ta.handleKey(key('a'));
    expect(h.ta.buffer()).toBe('a');
    vi.advanceTimersByTime(499);
    expect(h.ta.buffer()).toBe('a');
    vi.advanceTimersByTime(1);
    expect(h.ta.buffer()).toBe('');
    expect(h.onBufferChange).toHaveBeenLastCalledWith('');
  });

  it('a new key restarts the timeout', () => {
    const h = harness(['Apple']);
    h.ta.handleKey(key('a'));
    vi.advanceTimersByTime(400);
    h.ta.handleKey(key('p'));
    vi.advanceTimersByTime(400);
    expect(h.ta.buffer()).toBe('ap'); // not cleared yet (timer restarted at 400)
    vi.advanceTimersByTime(100);
    expect(h.ta.buffer()).toBe('');
  });

  it('reset() clears immediately', () => {
    const h = harness(['Apple']);
    h.ta.handleKey(key('a'));
    h.ta.reset();
    expect(h.ta.buffer()).toBe('');
  });
});
