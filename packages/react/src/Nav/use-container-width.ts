'use client';

import { useEffect, useRef, useState } from 'react';
import { useHydrating } from '../shared/hydration';

/**
 * Observes the component's own inline size, so responsive components can be placed anywhere
 * (a sidebar, a dialog, a narrow grid cell) instead of depending on the viewport. The initial
 * value is `Infinity`: until a measurement exists the component renders its wide form, which
 * keeps SSR and jsdom output stable and avoids a flash of collapsed content.
 */
export function useContainerWidth<T extends HTMLElement>(): readonly [
  (node: T | null) => void,
  number
] {
  const nodeRef = useRef<T | null>(null);
  const [width, setWidth] = useState<number>(Infinity);

  const setRef = (node: T | null) => {
    nodeRef.current = node;
  };

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;

    // A zero width means "not laid out yet" (SSR/jsdom): keep the unknown value so a
    // component never collapses just because nothing has measured it.
    const publish = (next: number) => {
      setWidth((current) => (next > 0 && current !== next ? next : current));
    };
    publish(node.clientWidth || node.getBoundingClientRect().width || 0);

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      const next =
        entry?.contentRect?.width || node.clientWidth || node.getBoundingClientRect().width || 0;
      publish(next);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [setRef, width] as const;
}

/** True while a viewport media query matches. `null` when matchMedia is unavailable. */
export function useMediaQuery(query: string): boolean | null {
  // Unknown on the server and while hydrating, so the markup matches; known at once on a client mount.
  const hydrating = useHydrating();
  const [matches, setMatches] = useState<boolean | null>(() => {
    if (hydrating || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const sync = () => setMatches(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, [query]);

  return matches;
}
