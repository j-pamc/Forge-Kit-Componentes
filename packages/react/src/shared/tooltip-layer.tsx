'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject
} from 'react';
import { createPositioner, layerStack, type Placement, type Side } from '@forgekc/behaviors';
import { Portal } from '../Portal';
import { usePresence } from './presence';
import { tooltipContentFor } from './contract';

/** The single element every delegated tooltip points at while it is shown. */
export const TOOLTIP_LAYER_ID = 'fkc-tooltip-layer';

/** Default open delay; `data-fkc-tooltip-delay` overrides it per target. */
const DEFAULT_DELAY = 400;
/** Moving between targets this soon reopens with no delay, like native OS tooltips. */
const WARM_WINDOW = 300;
/** Grace period so the pointer can travel from the trigger into the panel (WCAG 1.4.13). */
const CLOSE_DELAY = 100;
/** Touch has no hover; a long press opens the tooltip instead. */
const TOUCH_LONG_PRESS = 500;

const TOOLTIP_SELECTOR = '[data-fkc-tooltip], [data-fkc-tooltip-id]';

/**
 * Only one layer owns the document, even with nested providers (e.g. a dialog provider inside
 * the app provider). The owner releases on unmount and the next mounted layer takes over.
 */
let activeLayer: symbol | null = null;
const waitingLayers = new Map<symbol, () => void>();

function claimLayer(id: symbol, onClaim: () => void) {
  if (activeLayer) waitingLayers.set(id, onClaim);
  else {
    activeLayer = id;
    onClaim();
  }
}

function releaseLayer(id: symbol) {
  if (activeLayer !== id) {
    waitingLayers.delete(id);
    return;
  }
  activeLayer = null;
  const next = waitingLayers.entries().next();
  if (!next.done) {
    const [nextId, onClaim] = next.value;
    waitingLayers.delete(nextId);
    activeLayer = nextId;
    onClaim();
  }
}

function tooltipTarget(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  return node.closest(TOOLTIP_SELECTOR) as HTMLElement | null;
}

function contentFor(target: HTMLElement): ReactNode | undefined {
  if (target.hasAttribute('data-fkc-tooltip')) {
    return target.getAttribute('data-fkc-tooltip') ?? '';
  }
  const id = target.getAttribute('data-fkc-tooltip-id');
  return id ? tooltipContentFor(id) : undefined;
}

function placementFor(target: HTMLElement): Placement {
  return (target.getAttribute('data-fkc-tooltip-placement') as Placement | null) ?? 'top';
}

function delayFor(target: HTMLElement): number {
  const raw = target.getAttribute('data-fkc-tooltip-delay');
  if (raw === null || raw === '') return DEFAULT_DELAY;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DELAY;
}

interface ActiveTooltip {
  target: HTMLElement;
  content: ReactNode;
  placement: Placement;
}

interface TooltipLayerSurfaceProps {
  anchor: HTMLElement;
  content: ReactNode;
  floatingRef: RefObject<HTMLDivElement | null>;
  id: string;
  placement: Placement;
  closing: boolean;
  presenceRef: (node: HTMLElement | null) => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}

function TooltipLayerSurface({
  anchor,
  content,
  floatingRef,
  id,
  placement,
  closing,
  presenceRef,
  onPointerEnter,
  onPointerLeave
}: TooltipLayerSurfaceProps) {
  const [side, setSide] = useState<Side>(placement.split('-')[0] as Side);

  useEffect(() => {
    setSide(placement.split('-')[0] as Side);
  }, [placement]);

  useEffect(() => {
    const node = floatingRef.current;
    if (!node) return;
    const positioner = createPositioner(anchor, node, {
      placement,
      offset: 8,
      onUpdate: (position) => setSide(position.placement.split('-')[0] as Side)
    });
    return () => positioner.destroy();
  }, [anchor, content, floatingRef, placement]);

  return (
    <div
      ref={(node) => {
        floatingRef.current = node;
        presenceRef(node);
      }}
      className="fkc-tooltip"
      role="tooltip"
      id={id}
      data-fkc-placement={side}
      data-fkc-state={closing ? 'closing' : undefined}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {content}
    </div>
  );
}

/**
 * One delegated tooltip per provider: a document-level listener reads `data-fkc-tooltip*`
 * from the hovered or focused element, so components never mount their own Tooltip (and never
 * carry its code in a budgeted entry). Without a provider the element keeps its native `title`.
 */
export function TooltipLayer() {
  const layerId = useRef(Symbol('fkc-tooltip-layer'));
  const [owner, setOwner] = useState(false);
  const [active, setActiveState] = useState<ActiveTooltip | null>(null);
  const [open, setOpenState] = useState(false);
  const { mounted, closing, ref: presenceRef } = usePresence(open);
  const floatingRef = useRef<HTMLDivElement | null>(null);

  const activeRef = useRef<ActiveTooltip | null>(null);
  const openRef = useRef(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCloseAtRef = useRef(0);
  const titleRef = useRef<{ target: HTMLElement; title: string } | null>(null);
  const ariaRef = useRef<{ target: HTMLElement; previous: string | null } | null>(null);

  const setActive = useCallback((next: ActiveTooltip | null) => {
    activeRef.current = next;
    setActiveState(next);
  }, []);

  const setOpen = useCallback((next: boolean) => {
    openRef.current = next;
    setOpenState(next);
  }, []);

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const restoreTitle = useCallback(() => {
    const saved = titleRef.current;
    if (!saved) return;
    titleRef.current = null;
    if (!saved.target.hasAttribute('title')) saved.target.setAttribute('title', saved.title);
  }, []);

  const takeTitle = useCallback(
    (target: HTMLElement) => {
      if (titleRef.current?.target === target) return;
      restoreTitle();
      const title = target.getAttribute('title');
      if (title === null) return;
      titleRef.current = { target, title };
      target.removeAttribute('title');
    },
    [restoreTitle]
  );

  const restoreAria = useCallback(() => {
    const saved = ariaRef.current;
    if (!saved) return;
    ariaRef.current = null;
    if (saved.previous === null) saved.target.removeAttribute('aria-describedby');
    else saved.target.setAttribute('aria-describedby', saved.previous);
  }, []);

  const applyAria = useCallback(
    (target: HTMLElement) => {
      if (ariaRef.current?.target === target) return;
      restoreAria();
      const previous = target.getAttribute('aria-describedby');
      const ids = previous ? previous.split(/\s+/).filter(Boolean) : [];
      if (!ids.includes(TOOLTIP_LAYER_ID)) ids.push(TOOLTIP_LAYER_ID);
      ariaRef.current = { target, previous };
      target.setAttribute('aria-describedby', ids.join(' '));
    },
    [restoreAria]
  );

  const closeNow = useCallback(() => {
    clearOpenTimer();
    clearCloseTimer();
    clearLongPressTimer();
    if (openRef.current) lastCloseAtRef.current = Date.now();
    setOpen(false);
    restoreAria();
    restoreTitle();
  }, [clearCloseTimer, clearLongPressTimer, clearOpenTimer, restoreAria, restoreTitle, setOpen]);

  const closeSoon = useCallback(() => {
    clearOpenTimer();
    clearLongPressTimer();
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      lastCloseAtRef.current = Date.now();
      setOpen(false);
      restoreAria();
      restoreTitle();
    }, CLOSE_DELAY);
  }, [clearCloseTimer, clearLongPressTimer, clearOpenTimer, restoreAria, restoreTitle, setOpen]);

  const request = useCallback(
    (target: HTMLElement, immediate = false) => {
      const content = contentFor(target);
      if (content === undefined) return;

      const known = activeRef.current;
      if (known?.target === target) {
        if (openRef.current || openTimerRef.current) return;
      }

      clearOpenTimer();
      clearCloseTimer();
      clearLongPressTimer();
      takeTitle(target);

      const next = { target, content, placement: placementFor(target) };
      setActive(next);

      // Already shown: moving to another target switches the same surface at once (warm).
      if (openRef.current && known?.target !== target) {
        applyAria(target);
        return;
      }

      const warm = Date.now() - lastCloseAtRef.current < WARM_WINDOW;
      const wait = immediate || warm ? 0 : delayFor(target);
      const show = () => {
        openTimerRef.current = null;
        setOpen(true);
        applyAria(target);
      };

      if (wait === 0) show();
      else openTimerRef.current = setTimeout(show, wait);
    },
    [
      applyAria,
      clearCloseTimer,
      clearLongPressTimer,
      clearOpenTimer,
      setActive,
      setOpen,
      takeTitle
    ]
  );

  const closeNowRef = useRef(closeNow);
  closeNowRef.current = closeNow;

  useEffect(() => {
    const id = layerId.current;
    claimLayer(id, () => setOwner(true));
    return () => releaseLayer(id);
  }, []);

  useEffect(() => {
    if (!owner) return;
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const target = tooltipTarget(event.target);
      if (!target) return;
      request(target);
    };

    const onPointerOut = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const target = tooltipTarget(event.target);
      if (!target) return;
      const related = event.relatedTarget;
      if (related instanceof Node) {
        if (target.contains(related)) return;
        if (floatingRef.current?.contains(related)) return;
        // The pointer is heading to another tip: its pointerover decides what to show.
        if (tooltipTarget(related)) return;
      }
      if (activeRef.current?.target === target) closeSoon();
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = tooltipTarget(event.target);
      if (target) request(target);
    };

    const onFocusOut = (event: FocusEvent) => {
      const target = tooltipTarget(event.target);
      if (!target) return;
      const related = event.relatedTarget;
      if (related instanceof Node) {
        if (target.contains(related)) return;
        if (floatingRef.current?.contains(related)) return;
        if (tooltipTarget(related)) return;
      }
      if (activeRef.current?.target === target) closeSoon();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      const target = tooltipTarget(event.target);
      if (!target) return;
      clearOpenTimer();
      clearCloseTimer();
      clearLongPressTimer();
      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        request(target, true);
      }, TOUCH_LONG_PRESS);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      const target = tooltipTarget(event.target);
      if (!target) return;
      clearLongPressTimer();
      if (openRef.current && activeRef.current?.target === target) closeSoon();
    };

    const onPointerCancel = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      if (!tooltipTarget(event.target)) return;
      clearLongPressTimer();
      closeSoon();
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);

    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerCancel);
      clearOpenTimer();
      clearCloseTimer();
      clearLongPressTimer();
      restoreAria();
      restoreTitle();
    };
  }, [
    clearCloseTimer,
    clearLongPressTimer,
    clearOpenTimer,
    closeSoon,
    owner,
    request,
    restoreAria,
    restoreTitle
  ]);

  // In the stack (P2): Escape closes the tooltip first, not the Popover underneath.
  useEffect(() => {
    if (!owner || !open) return;
    return layerStack.open({
      onClose: () => closeNowRef.current(),
      contains: (target) => {
        const current = activeRef.current;
        return Boolean(
          current &&
            (current.target === target ||
              current.target.contains(target) ||
              floatingRef.current?.contains(target))
        );
      },
      closeOnOutside: false
    });
  }, [open, owner]);

  // Release the last target once the exit animation is over.
  useEffect(() => {
    if (!mounted && !open && activeRef.current) setActive(null);
  }, [mounted, open, setActive]);

  if (!owner || !mounted || !active) return null;

  return (
    <Portal anchorNode={active.target}>
      <TooltipLayerSurface
        anchor={active.target}
        content={active.content}
        floatingRef={floatingRef}
        id={TOOLTIP_LAYER_ID}
        placement={active.placement}
        closing={closing}
        presenceRef={presenceRef}
        onPointerEnter={clearCloseTimer}
        onPointerLeave={closeSoon}
      />
    </Portal>
  );
}

TooltipLayer.displayName = 'TooltipLayer';
