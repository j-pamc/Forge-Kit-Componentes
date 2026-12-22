'use client';

import { useEffect, useRef } from 'react';
import { createFocusScope, layerStack, type CloseReason } from '@forgekc/behaviors';

export type OverlayFocus = 'trap' | 'panel' | 'none';

const isFocusable = (target: EventTarget | null): target is HTMLElement =>
  target instanceof HTMLElement &&
  (target.tabIndex >= 0 || target.isContentEditable) &&
  !target.hasAttribute('disabled');

export interface OverlayOptions {
  open: boolean;
  /** The floating panel (portal target). */
  panelRef: { readonly current: HTMLElement | null };
  /** The trigger, used for `contains` and as the focus-return target. */
  triggerRef?: { readonly current: HTMLElement | null };
  /** `trap` = modal focus trap; `panel` = focus the panel once; `none` = never move focus. */
  focus?: OverlayFocus;
  /** Join the layer stack (Escape/outside). Native dialogs keep this off. */
  dismiss?: boolean;
  closeOnOutside?: boolean;
  /** Return focus to the trigger when the layer closes (not on an outside click). */
  returnFocus?: boolean;
  /** Override the hit test (defaults to panel + trigger). */
  contains?: (target: Node) => boolean;
  onClose: (reason: CloseReason) => void;
  id?: string;
}

/**
 * TASK-051: one overlay primitive — layer registration, optional focus trap and focus return.
 * Components keep their own presence/animation; this only owns the focus and stack behaviour.
 */
export function useOverlay({
  open,
  panelRef,
  triggerRef,
  focus = 'none',
  dismiss = true,
  closeOnOutside = true,
  returnFocus = true,
  contains,
  onClose,
  id
}: OverlayOptions): void {
  // Latest callbacks without re-registering the layer on every render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const containsRef = useRef(contains);
  containsRef.current = contains;
  const openerRef = useRef<HTMLElement | null>(null);
  const outsideTargetRef = useRef<EventTarget | null>(null);

  // Capture the press before the layer stack closes, so an outside click on another control
  // keeps focus where the user clicked instead of yanking it back to the trigger.
  useEffect(() => {
    if (!open || !dismiss) return;
    const capture = (event: PointerEvent) => {
      outsideTargetRef.current = event.target;
    };
    window.addEventListener('pointerdown', capture, { capture: true });
    return () => window.removeEventListener('pointerdown', capture, { capture: true });
  }, [open, dismiss]);

  useEffect(() => {
    if (!open || focus === 'none') return;
    let cancelled = false;
    let frame = 0;
    let scope: ReturnType<typeof createFocusScope> | null = null;
    const apply = () => {
      if (cancelled) return;
      const node = panelRef.current;
      // Portals (and presence) can mount the panel one commit later: retry briefly.
      if (!node) {
        if (frame < 10) {
          frame += 1;
          requestAnimationFrame(apply);
        }
        return;
      }
      if (focus === 'trap') {
        scope = createFocusScope(node, { trap: true });
        scope.focusInitial();
      } else {
        node.focus();
      }
    };
    apply();
    return () => {
      cancelled = true;
      scope?.destroy();
    };
  }, [open, focus, panelRef]);

  useEffect(() => {
    if (!open || !dismiss) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement) openerRef.current = active;
    return layerStack.open({
      id,
      closeOnOutside,
      contains: (target) => {
        const custom = containsRef.current;
        if (custom) return custom(target);
        return Boolean(
          panelRef.current?.contains(target) || triggerRef?.current?.contains(target)
        );
      },
      onClose: (reason) => {
        onCloseRef.current(reason);
        if (!returnFocus) return;
        const target = triggerRef?.current ?? openerRef.current;
        const active = document.activeElement;
        const clickedFocusable =
          reason === 'outside' &&
          ((isFocusable(outsideTargetRef.current) &&
            !panelRef.current?.contains(outsideTargetRef.current) &&
            !triggerRef?.current?.contains(outsideTargetRef.current)) ||
            (isFocusable(active) &&
              !panelRef.current?.contains(active) &&
              !triggerRef?.current?.contains(active)));
        outsideTargetRef.current = null;
        if (clickedFocusable || !target?.isConnected) return;
        target.focus();
        // Safari moves focus to <body> when the focused panel unmounts: restore it next frame.
        requestAnimationFrame(() => {
          if (target.isConnected && !target.matches(':focus')) target.focus();
        });
      }
    });
  }, [open, dismiss, closeOnOutside, id, returnFocus, panelRef, triggerRef]);
}
