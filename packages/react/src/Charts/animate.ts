'use client';

import { useEffect, useRef, useState } from 'react';

/** Reduced motion is read at render time so a test or a live preference change is honoured. */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const easeOut = (value: number) => 1 - (1 - value) ** 3;

/**
 * Interpolates a geometry snapshot over 300ms when its key changes. The previous snapshot is
 * returned with t = 0 on the render that first sees the new key, so the old drawing is painted
 * before the browser starts the frames. Reduced motion jumps straight to the new geometry.
 */
export function useTween<T>(current: T, key: string, animate: boolean): { from: T; t: number } {
  const previous = useRef(current);
  const from = useRef(current);
  const lastKey = useRef(key);
  const [progress, setProgress] = useState(1);
  const stale = key !== lastKey.current;

  useEffect(() => {
    const before = previous.current;
    const changed = lastKey.current !== key;
    lastKey.current = key;
    if (!changed) return;
    from.current = before;
    previous.current = current;
    if (!animate) {
      from.current = current;
      setProgress(1);
      return;
    }
    setProgress(0);
    let start = 0;
    let frame = 0;
    const step = (time: number) => {
      if (!start) start = time;
      const value = Math.min(1, (time - start) / 300);
      setProgress(easeOut(value));
      if (value < 1) frame = requestAnimationFrame(step);
      else from.current = current;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `current` is read when `key` changes; a new object with the same key is the same drawing
  }, [key, animate]);

  return { from: from.current, t: stale ? 0 : progress };
}
