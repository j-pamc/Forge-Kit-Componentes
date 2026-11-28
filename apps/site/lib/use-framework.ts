'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  defaultFramework,
  frameworkCookie,
  frameworkFromCookie,
  frameworkFromSearch,
  searchWithFramework,
  type Framework
} from './frameworks';

const EVENT = 'fkc-framework';

/**
 * The selected framework. The first render is always React (server and client match); an effect then reads
 * `?fw=` and, failing that, the cookie. Changing it rewrites the URL without navigating (ADR-0004, ADR-0009).
 */
export function useFramework(): [Framework, (next: Framework) => void] {
  const [framework, setFramework] = useState<Framework>(defaultFramework);

  useEffect(() => {
    const read = () =>
      setFramework(frameworkFromSearch(window.location.search) ?? frameworkFromCookie(document.cookie) ?? defaultFramework);
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener('popstate', read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener('popstate', read);
    };
  }, []);

  const choose = useCallback((next: Framework) => {
    document.cookie = `${frameworkCookie}=${next}; path=/; max-age=31536000; samesite=lax`;
    const search = searchWithFramework(window.location.search, next);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [framework, choose];
}
