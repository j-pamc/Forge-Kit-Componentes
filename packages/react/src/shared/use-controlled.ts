'use client';

import { useCallback, useState } from 'react';

export interface ControlledState<T> {
  value: T;
  setValue: (next: T) => void;
  /** True when the caller owns the value; `setValue` is then a no-op. */
  controlled: boolean;
}

/**
 * One controlled/uncontrolled primitive for components that keep the value in React state.
 * `value !== undefined` decides the mode, matching the rest of the library.
 */
export function useControlled<T>(value: T | undefined, defaultValue: T): ControlledState<T> {
  const controlled = value !== undefined;
  const [inner, setInner] = useState<T>(defaultValue);
  const setValue = useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
    },
    [controlled]
  );
  return { value: controlled ? (value as T) : inner, setValue, controlled };
}
