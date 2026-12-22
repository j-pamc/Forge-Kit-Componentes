'use client';

import { useState } from 'react';

/**
 * One selected id with the library's controlled/uncontrolled pattern: `selected` wins when given,
 * otherwise `defaultSelected` seeds the internal state. `onSelect` reports every request (`null` clears).
 */
export function useSelectedId(
  selected: string | null | undefined,
  defaultSelected: string | null | undefined,
  onSelect: ((id: string | null) => void) | undefined
): [string | null, (id: string | null) => void] {
  const [inner, setInner] = useState<string | null>(defaultSelected ?? null);
  const controlled = selected !== undefined;
  const current = controlled ? (selected ?? null) : inner;
  const set = (id: string | null) => {
    if (!controlled) setInner(id);
    onSelect?.(id);
  };
  return [current, set];
}
