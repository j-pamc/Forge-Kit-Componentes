'use client';

import {
  forwardRef,
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject
} from 'react';
import {
  createPositioner,
  createFocusScope,
  type Placement
} from '@forgekc/behaviors';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useOverlay } from './shared/overlay';
import { Portal } from './Portal';
import { usePresence } from './shared/presence';

export type PopoverPart = 'arrow' | 'title';
type PopoverPartsProps = PartsProps<PopoverPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the floating panel is the root, so it receives `className`/`style` and
 * every other DOM prop (`id`, `data-*`, `aria-*`, …); each part accepts `classNames.<part>` and
 * `styles.<part>`. The trigger keeps its own props.
 */
export interface PopoverProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'>,
    PopoverPartsProps {
  /** Element that opens the popover. */
  trigger: ReactElement;
  /** Heading; also the accessible name (not the native `title` attribute). */
  title?: string;
  /** Preferred side relative to the trigger. */
  placement?: Placement;
  /** Distance from the trigger in px. */
  offset?: number;
  /** Shows an arrow pointing at the trigger. */
  arrow?: boolean;
  /** Modal: only Escape/trigger close (outside click does not). */
  modal?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Text color, feeding `--fkc-popover-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-popover-bg`. */
  background?: string;
  'aria-label'?: string;
  children?: ReactNode;
}

interface SurfaceProps {
  /** The trigger is read inside the effect so an initially-open popover still positions. */
  anchorRef: { readonly current: HTMLElement | null };
  floatingRef: RefObject<HTMLDivElement | null>;
  /** Public ref forwarded to the panel element. */
  panelRef?: Ref<HTMLDivElement>;
  placement: Placement;
  offset: number;
  arrow: boolean;
  modal?: boolean;
  title?: string;
  titleId: string;
  /** Panel id, also referenced by the trigger's aria-controls. */
  panelId: string;
  'aria-label'?: string;
  /** The open state asked to close and the exit animation is playing. */
  closing: boolean;
  /** Registers the surface for the presence hook's animationend listener. */
  presenceRef: (node: HTMLElement | null) => void;
  /** Root and part class/style pairs resolved by useParts in Popover. */
  root: { className?: string; style?: CSSProperties };
  arrowPart: { className?: string; style?: CSSProperties };
  titlePart: { className?: string; style?: CSSProperties };
  /** DOM props that land on the floating panel (the root). */
  rest: HTMLAttributes<HTMLDivElement>;
  color?: string;
  background?: string;
  children?: ReactNode;
}

/** Mounts inside the Portal: light focus on the panel + P7 positioning. */
function PopoverSurface({
  anchorRef,
  floatingRef,
  panelRef,
  placement,
  offset,
  arrow,
  modal,
  title,
  titleId,
  panelId,
  'aria-label': ariaLabel,
  closing,
  presenceRef,
  root,
  arrowPart,
  titlePart,
  rest,
  color,
  background,
  children
}: SurfaceProps) {
  const [resolvedPlacement, setResolvedPlacement] = useState<Placement>(placement);
  useContrastWarning('Popover', floatingRef, color, background);

  useEffect(() => {
    const node = floatingRef.current;
    if (!node) return;
    // Focus stays in the Surface: it runs in the same commit that mounts the panel.
    const scope = modal ? createFocusScope(node, { trap: true }) : null;
    if (scope) scope.focusInitial();
    else node.focus();
    const anchor = anchorRef.current;
    if (!anchor) return;
    const positioner = createPositioner(anchor, node, {
      placement,
      offset,
      arrow,
      direction: 'auto',
      // The effective placement after the flip (full side+align), exposed on the panel.
      onUpdate: (position) => setResolvedPlacement(position.placement)
    });
    return () => {
      scope?.destroy();
      positioner.destroy();
    };
  }, [anchorRef, placement, offset, arrow, modal, floatingRef]);

  return (
    <div
      ref={(node) => {
        floatingRef.current = node;
        presenceRef(node);
        if (typeof panelRef === 'function') panelRef(node);
        else if (panelRef) panelRef.current = node;
      }}
      {...rest}
      id={panelId}
      className={root.className}
      style={root.style}
      role="dialog"
      tabIndex={-1}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      aria-modal={modal ? true : undefined}
      data-fkc-modal={modal ? '' : undefined}
      data-fkc-placement={resolvedPlacement}
      data-fkc-state={closing ? 'closing' : undefined}
    >
      {arrow ? <span {...arrowPart} aria-hidden="true" /> : null}
      {title ? (
        <p {...titlePart} id={titleId}>
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  inputProps,
  ref
) {
  const props = useDefaults('Popover', inputProps);
  const part = useParts<PopoverPart>('popover', props);
  const {
    trigger,
    title,
    placement = 'bottom',
    offset = 8,
    arrow = true,
    modal = false,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    'aria-label': ariaLabel,
    children,
    ...rest
  } = props;
  const reactId = useId();
  const titleId = `${reactId}-title`;
  const panelId = rest.id ?? `${reactId}-panel`;
  const isControlled = openProp !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = isControlled ? openProp : uncontrolled;
  const { mounted, closing, ref: presenceRef } = usePresence(open);

  const triggerRef = useRef<HTMLElement | null>(null);
  const floatingRef = useRef<HTMLDivElement | null>(null);

  const root = part('root', { style: colorStyle('popover', color, background) });
  const arrowPart = part('arrow');
  const titlePart = part('title');

  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolled(next);
    onOpenChange?.(next);
  };

  // The layer outlives renders: it always calls the latest setOpen (and so the latest onOpenChange).
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  // TASK-051: layer registration and focus return in one primitive; focus stays in the Surface.
  useOverlay({
    open,
    panelRef: floatingRef,
    triggerRef,
    focus: 'none',
    closeOnOutside: !modal,
    onClose: () => setOpenRef.current(false)
  });

  const child = trigger as ReactElement<Record<string, unknown>>;
  const childProps = child.props;
  const clonedTrigger = cloneElement(child, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const original = childProps.ref;
      if (typeof original === 'function') original(node);
      else if (original) (original as { current: HTMLElement | null }).current = node;
    },
    'aria-haspopup': 'dialog',
    'aria-expanded': open,
    'aria-controls': panelId,
    onClick: (event: unknown) => {
      (childProps.onClick as ((e: unknown) => void) | undefined)?.(event);
      setOpen(!open);
    }
  } as Record<string, unknown>);

  return (
    <>
      {clonedTrigger}
      {mounted ? (
        <Portal>
          <PopoverSurface
            anchorRef={triggerRef}
            panelRef={ref}
            floatingRef={floatingRef}
            placement={placement}
            offset={offset}
            arrow={arrow}
            modal={modal}
            title={title}
            titleId={titleId}
            panelId={panelId}
            aria-label={ariaLabel}
            closing={closing}
            presenceRef={presenceRef}
            root={root}
            arrowPart={arrowPart}
            titlePart={titlePart}
            rest={rest}
            color={color}
            background={background}
          >
            {children}
          </PopoverSurface>
        </Portal>
      ) : null}
    </>
  );
});

Popover.displayName = 'Popover';
