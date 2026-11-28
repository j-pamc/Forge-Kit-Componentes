'use client';

import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  type RefObject
} from 'react';
import { createPositioner, layerStack, type Placement, type Side } from '@forgekc/behaviors';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Portal } from './Portal';
import { usePresence } from './shared/presence';

/** No part below the panel: `root` is the only styling target. */
type TooltipPartsProps = PartsProps<never>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the floating panel is the root, so it receives `className`/`style` and
 * every other DOM prop (`id`, `data-*`, `aria-*`, …). The trigger keeps its own props.
 */
export interface TooltipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'content'>,
    TooltipPartsProps {
  /** Tooltip text. */
  content: ReactNode;
  /** Element described by the tooltip. */
  trigger: ReactElement;
  /** Preferred side relative to the trigger. */
  placement?: Placement;
  /** Open delay (default 300ms). */
  delay?: number;
  disabled?: boolean;
  /** Text color, feeding `--fkc-tooltip-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-tooltip-bg`. */
  background?: string;
}

interface TooltipSurfaceProps {
  anchor: HTMLElement | null;
  floatingRef: RefObject<HTMLDivElement | null>;
  placement: Placement;
  id: string;
  /** Resolved side after the flip; drives transform-origin and the entry direction. */
  side: Side;
  /** The open state asked to close and the exit animation is playing. */
  closing: boolean;
  /** Registers the surface for the presence hook's animationend listener. */
  presenceRef: (node: HTMLElement | null) => void;
  /** Entering the tooltip cancels a pending close (WCAG 1.4.13). */
  onPointerEnter?: () => void;
  /** Leaving the tooltip closes it (spec section 4). */
  onPointerLeave?: () => void;
  /** Root class/style pair resolved by useParts in Tooltip. */
  root: { className?: string; style?: CSSProperties };
  /** DOM props that land on the floating panel (the root). */
  rest: HTMLAttributes<HTMLDivElement>;
  color?: string;
  background?: string;
  children?: ReactNode;
}

function TooltipSurface({
  anchor,
  floatingRef,
  placement,
  id,
  side,
  closing,
  presenceRef,
  onPointerEnter,
  onPointerLeave,
  root,
  rest,
  color,
  background,
  children
}: TooltipSurfaceProps) {
  const [resolvedSide, setResolvedSide] = useState<Side>(side);
  useContrastWarning('Tooltip', floatingRef, color, background);

  useEffect(() => {
    const node = floatingRef.current;
    if (!node || !anchor) return;
    const positioner = createPositioner(anchor, node, {
      placement,
      offset: 8,
      // The effective side after the flip: the animation grows from the trigger's side.
      onUpdate: (position) => setResolvedSide(position.placement.split('-')[0] as Side)
    });
    return () => positioner.destroy();
  }, [anchor, placement, floatingRef]);

  return (
    <div
      ref={(node) => {
        floatingRef.current = node;
        presenceRef(node);
      }}
      {...rest}
      className={root.className}
      style={root.style}
      role="tooltip"
      id={id}
      data-fkc-placement={resolvedSide}
      data-fkc-state={closing ? 'closing' : undefined}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </div>
  );
}

/** Grace period so the pointer can travel from the trigger into the panel (WCAG 1.4.13). */
const CLOSE_DELAY = 100;
/** Touch has no hover; a long press opens the tooltip instead. */
const TOUCH_LONG_PRESS = 500;

export function Tooltip(inputProps: TooltipProps) {
  const props = useDefaults('Tooltip', inputProps);
  const part = useParts<never>('tooltip', props);
  const {
    content,
    trigger,
    placement = 'top',
    delay = 300,
    disabled = false,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    ...rest
  } = props;
  const reactId = useId();
  const id = `${reactId}-tooltip`;
  const [open, setOpen] = useState(false);
  const { mounted, closing, ref: presenceRef } = usePresence(open);
  const triggerRef = useRef<HTMLElement | null>(null);
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const root = part('root', { style: colorStyle('tooltip', color, background) });
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const clearOpenTimer = () => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const clearTimers = () => {
    clearOpenTimer();
    clearCloseTimer();
    clearLongPressTimer();
  };

  const openSoon = () => {
    if (disabled) return;
    clearOpenTimer();
    clearCloseTimer();
    openTimerRef.current = setTimeout(() => {
      openTimerRef.current = null;
      if (!disabledRef.current) setOpen(true); // disabled may have changed during the delay
    }, delay);
  };

  const closeSoon = () => {
    clearOpenTimer();
    clearLongPressTimer();
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setOpen(false);
    }, CLOSE_DELAY);
  };

  const closeNow = () => {
    clearTimers();
    setOpen(false);
  };

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  // Turning the tooltip off while it is shown (disabled, or nothing left to say) hides it and drops the pending open.
  useEffect(() => {
    if (!disabled) return;
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setOpen(false);
  }, [disabled]);

  // In the stack (P2): Escape closes the tooltip first, not the Popover underneath.
  // closeOnOutside=false: outside click does not close (WCAG 1.4.13 does not require it, and it keeps the trigger).
  useEffect(() => {
    if (!open) return;
    const closeStack = layerStack.open({
      onClose: () => {
        clearTimers();
        setOpen(false);
      },
      contains: (target) =>
        Boolean(floatingRef.current?.contains(target) || triggerRef.current?.contains(target)),
      closeOnOutside: false
    });
    return closeStack;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const child = trigger as ReactElement<Record<string, unknown>>;
  const childProps = child.props;
  const describedBy = open
    ? [childProps['aria-describedby'], id].filter(Boolean).join(' ')
    : (childProps['aria-describedby'] as string | undefined);

  const clonedTrigger = cloneElement(child, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const original = childProps.ref;
      if (typeof original === 'function') original(node);
      else if (original) (original as { current: HTMLElement | null }).current = node;
    },
    'aria-describedby': describedBy,
    onPointerEnter: (event: ReactPointerEvent) => {
      (childProps.onPointerEnter as ((e: ReactPointerEvent) => void) | undefined)?.(event);
      if (event.pointerType === 'touch') return; // hover has no meaning on touch
      clearCloseTimer();
      openSoon();
    },
    onPointerDown: (event: ReactPointerEvent) => {
      (childProps.onPointerDown as ((e: ReactPointerEvent) => void) | undefined)?.(event);
      if (event.pointerType !== 'touch') return;
      clearOpenTimer();
      clearCloseTimer();
      clearLongPressTimer();
      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        if (!disabledRef.current) setOpen(true);
      }, TOUCH_LONG_PRESS);
    },
    onPointerUp: (event: ReactPointerEvent) => {
      (childProps.onPointerUp as ((e: ReactPointerEvent) => void) | undefined)?.(event);
      if (event.pointerType !== 'touch') return;
      clearLongPressTimer();
      closeSoon();
    },
    onPointerCancel: (event: ReactPointerEvent) => {
      (childProps.onPointerCancel as ((e: ReactPointerEvent) => void) | undefined)?.(event);
      if (event.pointerType !== 'touch') return;
      clearLongPressTimer();
      closeSoon();
    },
    onPointerLeave: (event: ReactPointerEvent) => {
      (childProps.onPointerLeave as ((e: ReactPointerEvent) => void) | undefined)?.(event);
      clearOpenTimer();
      clearLongPressTimer();
      const related = event.relatedTarget as Node | null;
      // relatedTarget is not always a Node (jsdom) — guard before contains
      if (related instanceof Node && floatingRef.current?.contains(related)) {
        clearCloseTimer(); // 1.4.13 hoverable: the pointer is on its way into the panel
        return;
      }
      closeSoon();
    },
    onFocus: (event: unknown) => {
      (childProps.onFocus as ((e: unknown) => void) | undefined)?.(event);
      openSoon();
    },
    onBlur: (event: unknown) => {
      (childProps.onBlur as ((e: unknown) => void) | undefined)?.(event);
      closeNow();
    }
  } as Record<string, unknown>);

  return (
    <>
      {clonedTrigger}
      {mounted ? (
        <Portal container={triggerRef.current?.closest('dialog') ?? null}>
          <TooltipSurface
            anchor={triggerRef.current}
            floatingRef={floatingRef}
            placement={placement}
            id={id}
            side={placement.split('-')[0] as Side}
            closing={closing}
            presenceRef={presenceRef}
            onPointerEnter={clearCloseTimer}
            onPointerLeave={closeSoon}
            root={root}
            rest={rest}
            color={color}
            background={background}
          >
            {content}
          </TooltipSurface>
        </Portal>
      ) : null}
    </>
  );
}

Tooltip.displayName = 'Tooltip';
