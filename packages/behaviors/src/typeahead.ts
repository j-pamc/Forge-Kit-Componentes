/**
 * Typeahead — primitive P6 (spec/primitives/typeahead.md)
 * APG list/menu type-ahead: jump to items by typed prefix, single tab stop.
 */

export interface TypeaheadItem {
  text: string;
  disabled?: boolean;
}

export interface TypeaheadOptions {
  /** Live snapshot of the items (getter — the DOM can change). */
  items: () => TypeaheadItem[];
  /** Current focus/selection index; -1 when none. */
  currentIndex: () => number;
  /** Move focus/selection here on a match. */
  onMatch: (index: number) => void;
  /** Fires whenever the buffer changes (including clearing). */
  onBufferChange?: (buffer: string) => void;
  /** Idle time before the buffer clears (default 500ms, spec rule 8). */
  timeoutMs?: number;
}

export interface Typeahead {
  handleKey(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean;
  reset(): void;
  buffer(): string;
}

const DEFAULT_TIMEOUT_MS = 500;

/**
 * Lowercases and removes combining marks so typeahead is accent-insensitive:
 * "Configuração" folds to "configuracao". Shared with the Command palette filter.
 */
export function foldText(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function createTypeahead(options: TypeaheadOptions): Typeahead {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  let buf = '';
  let timer: ReturnType<typeof setTimeout> | null = null;

  const report = () => options.onBufferChange?.(buf);

  const clearTimer = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const reset = () => {
    clearTimer();
    if (buf !== '') {
      buf = '';
      report();
    }
  };

  const restartTimer = () => {
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      if (buf !== '') {
        buf = '';
        report();
      }
    }, timeoutMs);
  };

  /**
   * APG cycling: pressing the same character repeatedly must move to the next
   * occurrence, so an all-same-character buffer searches as a single character.
   */
  const effectiveNeedle = (): string => {
    if (buf.length > 1 && buf.slice(1).split('').every((c) => c === buf[0])) {
      return foldText(buf[0]!);
    }
    return foldText(buf);
  };

  const match = () => {
    const list = options.items();
    const n = list.length;
    if (n === 0) return;
    const current = options.currentIndex();
    const start = current < 0 ? 0 : current + 1;
    const needle = effectiveNeedle();
    for (let step = 0; step < n; step++) {
      const i = (start + step) % n;
      const item = list[i]!;
      if (item.disabled) continue; // skip disabled (spec rule 2)
      if (foldText(item.text).startsWith(needle)) {
        options.onMatch(i);
        return;
      }
    }
    // no match: buffer lives until the timeout (spec rule 9)
  };

  const handleKey = (event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean => {
    if (event.ctrlKey || event.metaKey || event.altKey) return false; // ignored (spec rule: modifiers)

    if (event.key.length !== 1) {
      // non-printable: reset and let the consumer handle it (spec rule 6)
      reset();
      return false;
    }

    if (event.key === ' ' && buf === '') return false; // Space selects when idle (spec rule 5)

    buf += event.key;
    report();
    restartTimer();
    match();
    return true;
  };

  return {
    handleKey,
    reset,
    buffer: () => buf
  };
}
