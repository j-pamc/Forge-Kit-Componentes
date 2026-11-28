/**
 * FocusScope — P3 primitive (spec/primitives/focus-scope.md)
 * Initial focus, focus return (WCAG 2.4.3) and the light trap used by the
 * surfaces that cannot use the native modal (A14).
 */

export interface FocusScopeOptions {
  /** Focused first when connected; defaults to the first tabbable. */
  initialFocus?: HTMLElement | null;
  /** Where restore() sends focus; defaults to whatever was focused on open. */
  returnFocus?: HTMLElement | null;
  /** Light trap: Tab/Shift+Tab cycle inside the container (default false). */
  trap?: boolean;
}

export interface FocusScope {
  focusInitial(): void;
  restore(): void;
  /** Live query — the DOM can change while the scope is open (rule 4). */
  tabbables(): HTMLElement[];
  destroy(): void;
}

const TABBABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Elements the spec says are never stops (rule 5). */
function isTabbable(element: HTMLElement): boolean {
  if (element.hasAttribute('disabled')) return false;
  if (element.getAttribute('tabindex') === '-1') return false;
  if (element.closest('[hidden]')) return false;
  if (element.closest('[aria-hidden="true"]')) return false;
  return true;
}

function nextTabbable(list: HTMLElement[], from: HTMLElement, delta: 1 | -1): HTMLElement | null {
  const index = list.indexOf(from);
  if (index === -1) return delta === 1 ? list[0] ?? null : list[list.length - 1] ?? null;
  const next = (index + delta + list.length) % list.length;
  return list[next] ?? null;
}

export function createFocusScope(
  container: HTMLElement,
  options: FocusScopeOptions = {}
): FocusScope {
  const { initialFocus, returnFocus, trap = false } = options;
  const previouslyFocused = document.activeElement as HTMLElement | null;

  const tabbables = (): HTMLElement[] =>
    [...container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)].filter(isTabbable);

  let addedTabindex = false; // only an attribute we added is removed again
  const focusInitial = () => {
    if (initialFocus && initialFocus.isConnected) {
      initialFocus.focus();
      return;
    }
    const first = tabbables()[0];
    if (first) {
      first.focus();
      return;
    }
    // no tabbable: the container itself becomes the stop (rule 1)
    if (!container.hasAttribute('tabindex')) {
      container.setAttribute('tabindex', '-1');
      addedTabindex = true;
    }
    container.focus();
  };

  const restore = () => {
    const target = returnFocus ?? previouslyFocused;
    if (target && target.isConnected) target.focus();
  };

  // Light trap (rule 3): listeners live on the container only — events from
  // outside never reach them, which is exactly what makes it "light".
  const onKeyDown = (event: KeyboardEvent) => {
    if (!trap || event.key !== 'Tab') return;
    const list = tabbables();
    if (list.length === 0) return;
    const from = (event.target as HTMLElement | null) ?? list[0]!;
    const target = nextTabbable(list, from, event.shiftKey ? -1 : 1);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation(); // the innermost scope owns the Tab (nested traps)
    target.focus();
  };

  if (trap) container.addEventListener('keydown', onKeyDown);

  return {
    focusInitial,
    restore,
    tabbables,
    destroy: () => {
      if (trap) container.removeEventListener('keydown', onKeyDown);
      if (addedTabindex) {
        container.removeAttribute('tabindex');
        addedTabindex = false;
      }
    }
  };
}
