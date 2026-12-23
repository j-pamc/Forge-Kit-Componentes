'use client';

import { useEffect, useRef, type HTMLAttributes } from 'react';
import { createFocusScope, type FocusScopeOptions } from '@forgekc/behaviors';

export interface FocusScopeProps extends HTMLAttributes<HTMLDivElement> {
  /** Move focus into the scope when it mounts (default true). */
  autoFocus?: boolean;
  /** Return focus to the previously focused element on unmount (default true). */
  restoreFocus?: boolean;
  /** Light trap: Tab and Shift+Tab cycle inside the scope (default false). */
  trap?: boolean;
  /** Element focused first; defaults to the first tabbable. */
  initialFocus?: FocusScopeOptions['initialFocus'];
}

/** Initial focus, focus return and an optional light trap for custom surfaces (A40, P3). */
export function FocusScope({
  autoFocus = true,
  restoreFocus = true,
  trap = false,
  initialFocus,
  className,
  children,
  ...rest
}: FocusScopeProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Initial focus and focus return belong to the mount; they are read once.
  const restoreRef = useRef(restoreFocus);
  restoreRef.current = restoreFocus;
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const scope = createFocusScope(element, { initialFocus });
    if (autoFocus) scope.focusInitial();
    return () => {
      // Give focus back only when it really went into the scope (autoFocus off and never entered: leave it alone).
      const entered = autoFocus || element.contains(document.activeElement);
      if (restoreRef.current && entered) scope.restore();
      scope.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial focus belongs to the mount
  }, []);

  // The trap can be switched on and off while mounted.
  useEffect(() => {
    const element = ref.current;
    if (!element || !trap) return;
    const scope = createFocusScope(element, { trap: true });
    return () => scope.destroy();
  }, [trap]);

  return (
    <div {...rest} ref={ref} className={['fkc-focus-scope', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

FocusScope.displayName = 'FocusScope';
