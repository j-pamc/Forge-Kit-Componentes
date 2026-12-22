'use client';

import { useCallback, useRef } from 'react';

type ImeEvent = { nativeEvent?: unknown; keyCode?: number };

/** True while an IME composition is in progress: Enter/Escape/arrows then belong to the IME, not to the widget. */
export function isComposing(event: ImeEvent): boolean {
  const native = event.nativeEvent as { isComposing?: boolean } | undefined;
  return native?.isComposing === true || event.keyCode === 229;
}

/**
 * Shared guard for widgets that commit on Enter or a separator. `nativeEvent.isComposing` is not
 * reliable on every event, so the compositionstart/compositionend pair is tracked as well.
 */
export function useImeGuard() {
  const activeRef = useRef(false);
  const composing = useCallback(
    (event?: ImeEvent) => activeRef.current || (event !== undefined && isComposing(event)),
    []
  );
  const onCompositionStart = useCallback(() => {
    activeRef.current = true;
  }, []);
  const onCompositionEnd = useCallback(() => {
    activeRef.current = false;
  }, []);
  const reset = useCallback(() => {
    activeRef.current = false;
  }, []);
  return { composing, onCompositionStart, onCompositionEnd, reset };
}
