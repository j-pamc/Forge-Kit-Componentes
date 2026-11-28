'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** Keep in sync with --fkc-duration-fast (packages/tokens). */
export const FAST_EXIT_MS = 140;

export interface Presence {
  /** The element stays in the tree until the exit animation ends. */
  mounted: boolean;
  /** The open state asked to close and the exit animation is playing. */
  closing: boolean;
  /** Attach to the animated element so its own animationend ends the exit early. */
  ref: (node: HTMLElement | null) => void;
}

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Browsers expose getAnimations; jsdom (and the tests that run in it) does not. There the
 * exit finishes at once so no component waits on an animation that will never run.
 */
const animationsRun = (): boolean =>
  typeof HTMLElement !== 'undefined' &&
  typeof (HTMLElement.prototype as { getAnimations?: unknown }).getAnimations === 'function';

/**
 * Keeps a surface mounted while it animates out. `durationMs` is the exit duration;
 * `animationend` ends it early and a timeout guarantees the unmount when the event is lost.
 * With reduced motion, or where animations do not run, the element unmounts immediately.
 */
export function usePresence(open: boolean, durationMs = FAST_EXIT_MS): Presence {
  const animate = !prefersReducedMotion() && animationsRun();
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nodeRef = useRef<HTMLElement | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    clearTimer();
    setClosing(false);
    setMounted(false);
  }, [clearTimer]);

  useEffect(() => {
    if (!animate) return;
    if (open) {
      clearTimer();
      setMounted(true);
      setClosing(false);
      return clearTimer;
    }
    if (!mounted) return;
    setClosing(true);
    timerRef.current = setTimeout(finish, durationMs);
    return clearTimer;
  }, [animate, open, mounted, durationMs, clearTimer, finish]);

  // Native listener: animationend is reliable even outside React's synthetic delegation (portals).
  useEffect(() => {
    const node = nodeRef.current;
    if (!animate || !closing || !node) return;
    const onAnimationEnd = (event: AnimationEvent) => {
      // Only the surface's own exit animation counts (children may animate too).
      if (event.target !== node) return;
      finish();
    };
    node.addEventListener('animationend', onAnimationEnd);
    return () => node.removeEventListener('animationend', onAnimationEnd);
  }, [animate, closing, finish]);

  const ref = useCallback((node: HTMLElement | null) => {
    nodeRef.current = node;
  }, []);

  // Without animations (reduced motion, jsdom) the surface follows `open` exactly and unmounts
  // in the same commit, so focus and layout never wait for an effect.
  if (!animate) return { mounted: open, closing: false, ref };

  return { mounted, closing, ref };
}
