/**
 * Keeps small pieces of component state in the address (query string) so a view can be shared
 * or bookmarked. It replaces the current history entry: no navigation, no reload, no new entry.
 * Every parameter of one component starts with `<key>.`, so several components can share a page.
 */

/** The parameters of `key`, without the prefix; `null` when the address has none. */
export function readUrlState(key: string): Record<string, string> | null {
  if (typeof window === 'undefined') return null;
  const prefix = `${key}.`;
  const found: Record<string, string> = {};
  let any = false;
  new URLSearchParams(window.location.search).forEach((value, name) => {
    if (name.startsWith(prefix)) {
      found[name.slice(prefix.length)] = value;
      any = true;
    }
  });
  return any ? found : null;
}

/** Sets or removes the parameters of `key` (an empty or undefined value removes the parameter). */
export function writeUrlState(key: string, values: Record<string, string | undefined>): void {
  if (typeof window === 'undefined') return;
  const prefix = `${key}.`;
  const url = new URL(window.location.href);
  const params = url.searchParams;
  [...params.keys()].filter((name) => name.startsWith(prefix)).forEach((name) => params.delete(name));
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined && value !== '') params.set(`${prefix}${name}`, value);
  }
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, '', next);
  }
}
