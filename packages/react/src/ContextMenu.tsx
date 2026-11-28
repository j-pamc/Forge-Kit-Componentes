'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import { layerStack, type Placement } from '@forgekc/behaviors';
import type { MenuItem, MenuProps } from './Menu';
import { MenuSurface } from './DropdownMenu';
import { Portal } from './Portal';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type ContextMenuPart = 'anchor';
type ContextMenuPartsProps = PartsProps<ContextMenuPart>;

/** @deprecated Use `MenuProps` with `trigger="contextmenu"` instead. */
export interface ContextMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onClose'>,
    ContextMenuPartsProps {
  /** Menu entries. */
  items: MenuItem[];
  /** Direct name for the menu (defaults to the surface default). */
  label?: string;
  /** Placement of the menu relative to the pointer. */
  placement?: Placement;
  disabled?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The area that listens for right-click, long-press and Shift+F10. */
  children?: ReactNode;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

const LONG_PRESS_MS = 500;
const MOVE_TOLERANCE = 10;

const mergeClass = (...values: Array<string | false | null | undefined>): string =>
  values.filter(Boolean).join(' ');

/** Context mode — the engine shared by `Menu` and the deprecated wrapper. */
export function MenuContext({
  items,
  trigger: _trigger,
  label,
  placement = 'bottom-start',
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  id,
  labelledBy: _labelledBy,
  anchor: _anchor,
  initialFocus: _initialFocus,
  onClose: _onClose,
  onCloseSubmenu: _onCloseSubmenu,
  isSubmenu: _isSubmenu,
  unstyled = false,
  children,
  // Optional part overrides used by the deprecated ContextMenu wrapper. `Menu`
  // keeps the engine defaults when it calls this function without them.
  rootClassName,
  anchorClassName,
  anchorStyle,
  surfaceStyle,
  ...rest
}: MenuProps & {
  rootClassName?: string;
  anchorClassName?: string;
  anchorStyle?: CSSProperties;
  surfaceStyle?: CSSProperties;
}) {
  const fallbackId = useId();
  const menuId = id ?? fallbackId;
  const rootRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);
  const longPressed = useRef(false);

  const isControlled = openProp !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = isControlled ? openProp : uncontrolled;
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [anchorElement, setAnchorElement] = useState<HTMLSpanElement | null>(null);
  const [pressing, setPressing] = useState(false);

  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  const changeOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChangeRef.current?.(next);
    if (!next) {
      setPoint(null);
      setPressing(false);
      openerRef.current?.focus(); // focus back where it came from (only a real control, see openAt)
    }
  }, [openProp]);

  const openAt = (x: number, y: number) => {
    // Remember the focused control; <body> (a click on plain text) is not a place to return focus to.
    const active = document.activeElement as HTMLElement | null;
    openerRef.current = active && active !== document.body ? active : null;
    setPoint({ x, y });
    changeOpen(true);
  };

  const cancelPress = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressOrigin.current = null;
    setPressing(false);
  };

  // One layer for the menu tree (P2): Escape / outside click close it.
  useEffect(() => {
    if (!open) return;
    return layerStack.open({
      onClose: () => changeOpen(false),
      contains: (target) =>
        Boolean(
          rootRef.current?.contains(target) ||
            document.getElementById(menuId)?.contains(target)
        ),
      closeOnOutside: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, menuId]);

  useEffect(() => cancelPress, []);

  // Turning the menu off while it is open or while a press is running closes it and drops the timer.
  useEffect(() => {
    if (!disabled) return;
    cancelPress();
    if (open) changeOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]);

  // A controlled/default-open menu has no pointer event: anchor it where it would
  // open from the keyboard (the focused child, else the first child box).
  useEffect(() => {
    if (!open) {
      if (point) setPoint(null);
      return;
    }
    if (point) return;
    const active = document.activeElement;
    const target =
      active && rootRef.current?.contains(active)
        ? (active as HTMLElement)
        : ((rootRef.current?.firstElementChild as HTMLElement | null) ?? null);
    const rect = target?.getBoundingClientRect();
    setPoint({ x: rect?.left ?? 0, y: rect?.bottom ?? 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, point]);

  const onContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault(); // ours instead of the native menu
    event.stopPropagation(); // a nested Menu in context mode handles its own right click only
    openAt(event.clientX, event.clientY);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    longPressed.current = false; // a new gesture must never inherit a swallowed click
    if (disabled || open || event.pointerType !== 'touch') return;
    setPressing(true);
    pressOrigin.current = { x: event.clientX, y: event.clientY };
    pressTimer.current = setTimeout(() => {
      pressTimer.current = null;
      const origin = pressOrigin.current;
      pressOrigin.current = null;
      setPressing(false);
      if (origin) {
        longPressed.current = true; // the lift that follows must not activate the control under the menu
        openAt(origin.x, origin.y);
      }
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const origin = pressOrigin.current;
    if (!origin || !pressTimer.current) return;
    if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > MOVE_TOLERANCE) {
      cancelPress(); // moved before the threshold → not a long-press
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
      event.preventDefault();
      const active = document.activeElement;
      // the wrapper is display: contents (no box), so fall back to its first child
      const target =
        active && rootRef.current?.contains(active)
          ? (active as HTMLElement)
          : ((rootRef.current?.firstElementChild as HTMLElement | null) ?? rootRef.current!);
      const rect = target.getBoundingClientRect();
      openAt(rect.left, rect.bottom);
    }
  };

  const swallowLongPressClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!longPressed.current) return;
    longPressed.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      {...rest}
      ref={rootRef}
      className={
        rootClassName ??
        (unstyled ? className : mergeClass('fkc-menu-root', 'fkc-context-menu', className))
      }
      data-fkc-trigger="contextmenu"
      data-fkc-open={open ? '' : undefined}
      data-fkc-long-press={pressing ? '' : undefined}
      onContextMenu={onContextMenu}
      onClickCapture={swallowLongPressClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onKeyDown={onKeyDown}
    >
      {children}
      {open && point ? (
        <span
          ref={setAnchorElement}
          className={
            anchorClassName ??
            (unstyled ? undefined : mergeClass('fkc-menu-anchor', 'fkc-context-menu__anchor'))
          }
          aria-hidden="true"
          style={{ left: point.x, top: point.y, ...anchorStyle }}
        />
      ) : null}
      {open && point ? (
        <Portal container={rootRef.current?.closest('dialog') ?? null}>
          <MenuSurface
            items={items}
            id={menuId}
            label={label}
            anchor={anchorElement}
            placement={placement}
            initialFocus="first"
            onClose={() => changeOpen(false)}
            style={surfaceStyle}
          />
        </Portal>
      ) : null}
    </div>
  );
}

/**
 * @deprecated Use `<Menu items={…} trigger="contextmenu">{area}</Menu>` instead
 * (spec/components/Menu.md). This thin wrapper renders the context-menu mode of
 * the Menu engine and will be removed in the next major version; the old
 * `fkc-context-menu` classes stay as aliases on the root and anchor for one major
 * version.
 */
export function ContextMenu(inputProps: ContextMenuProps) {
  const props = useDefaults('ContextMenu', inputProps);
  const part = useParts<ContextMenuPart>('context-menu', props);
  const {
    items,
    // Consumed by useParts; kept out of the shared engine's props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const root = part('root', {
    className: 'fkc-menu-root',
    style: colorStyle('context-menu', props.color, props.background)
  });
  const anchor = part('anchor', { className: 'fkc-menu-anchor' });

  return (
    <MenuContext
      {...rest}
      items={items}
      trigger="contextmenu"
      rootClassName={root.className}
      anchorClassName={anchor.className}
      anchorStyle={anchor.style}
      style={root.style}
      surfaceStyle={colorStyle('context-menu', props.color, props.background)}
      unstyled={_unstyled}
    />
  );
}

ContextMenu.displayName = 'ContextMenu';
