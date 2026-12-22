'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * True on the server and during the client's hydration render, false otherwise.
 * State that reads the browser (storage, media queries) starts from the server value while
 * hydrating, so the markup matches, and from the real value when the component mounts on the client.
 */
export function useHydrating(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
}
