import { useEffect, useLayoutEffect } from 'react';

/** `useLayoutEffect` in the browser; `useEffect` on the server, where React 18 warns about the former. */
export const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
