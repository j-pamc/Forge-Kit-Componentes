/**
 * Safari/WebKit does not focus a button or link when it is clicked, so
 * document.activeElement is <body> when a dialog opens and the native "return focus to
 * the opener" lands on the page instead of the trigger (WCAG 2.4.3). This remembers the
 * last pointer-pressed interactive element so overlays can restore focus to it.
 */
let last: HTMLElement | null = null;
let lastAt = 0;
let installed = false;

const INTERACTIVE = 'button, a[href], [role="button"], summary';
/** A press older than this is not what opened the overlay. */
const FRESH_MS = 1000;

export function trackPointerTarget(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(INTERACTIVE) : null;
      last = target;
      lastAt = Date.now();
    },
    true
  );
}

// Installed when the module loads (a Dialog is on the page), not in an effect: during hydration
// the first press can arrive before effects flush.
trackPointerTarget();

export function lastPointerTarget(): HTMLElement | null {
  return last && last.isConnected && Date.now() - lastAt < FRESH_MS ? last : null;
}
