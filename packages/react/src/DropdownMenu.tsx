'use client';

import { isRtl } from './dir';
import {
  Fragment,
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode
} from 'react';
import { createPositioner, createTypeahead, layerStack, type Placement } from '@forgekc/behaviors';
import { defaultMessages } from '@forgekc/core';
import { Icon } from './Icon';
import type { MenuItem, MenuProps } from './Menu';
import { Portal } from './Portal';
import { usePresence } from './shared/presence';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { mergeClass } from './shared/format';
import { nextEnabledIndex } from './shared/navigation';
import { colorStyle } from './color-props';

export type DropdownMenuPart = 'trigger';
type DropdownMenuPartsProps = PartsProps<DropdownMenuPart>;

/** @deprecated Use `MenuProps` with an element `trigger` instead. */
export interface DropdownMenuProps extends DropdownMenuPartsProps {
  /** Menu entries. */
  items: MenuItem[];
  /** The button that opens the menu (cloned with the menu semantics). */
  trigger: ReactElement;
  /** Direct name for the menu (otherwise it is labelled by the trigger). */
  label?: string;
  /** Placement relative to the trigger. */
  placement?: Placement;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_MENU_LABEL = defaultMessages['menu.label'];

const resolveFlag = (value: boolean | (() => boolean) | undefined): boolean =>
  typeof value === 'function' ? value() : Boolean(value);

const labelText = (item: MenuItem): string => {
  if (item.type === 'separator') return '';
  if (item.textValue !== undefined) return item.textValue;
  return typeof item.label === 'string' ? item.label : '';
};

const isHiddenItem = (item: MenuItem): boolean =>
  item.type !== 'separator' && resolveFlag(item.hidden);

const isDisabledItem = (item: MenuItem): boolean =>
  item.type === 'separator' ? true : resolveFlag(item.disabled);

/** Focusable by keyboard: not hidden and not disabled (spec rules 3 and 8). */
const canFocus = (item: MenuItem): boolean => !isHiddenItem(item) && !isDisabledItem(item);

/** The `role="menu"` surface: roving focus, APG keyboard map, typeahead, submenus. */
export function MenuSurface({
  items,
  id,
  labelledBy,
  label,
  anchor,
  placement,
  initialFocus = 'first',
  onClose,
  onCloseSubmenu,
  isSubmenu = false,
  className,
  children: _children,
  ...rest
}: MenuProps) {
  const [menuNode, setMenuNode] = useState<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const order = initialFocus === 'last' ? [...items.keys()].reverse() : [...items.keys()];
    return order.find((index) => canFocus(items[index]!)) ?? 0;
  });
  const [openSubmenu, setOpenSubmenu] = useState<number | null>(null);

  // A shrinking list must not leave the roving focus pointing past its end.
  useEffect(() => {
    if (activeIndex > items.length - 1) setActiveIndex(Math.max(0, items.length - 1));
  }, [items.length, activeIndex]);

  // Typeahead (P6) needs a stable instance: items/active live in refs.
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;
  const typeaheadRef = useRef<ReturnType<typeof createTypeahead> | null>(null);
  if (!typeaheadRef.current) {
    typeaheadRef.current = createTypeahead({
      items: () =>
        itemsRef.current.map((item) => ({
          text: isHiddenItem(item) ? '' : labelText(item), // hidden never matches, indices stay aligned
          disabled: !canFocus(item)
        })),
      currentIndex: () => activeRef.current,
      onMatch: (index) => setActiveIndex(index)
    });
  }

  // Focus the active item once the (possibly portaled) menu exists — and again
  // whenever the active item changes or a submenu closes (parent item focus).
  useEffect(() => {
    if (!menuNode || openSubmenu !== null) return;
    menuNode.querySelector<HTMLElement>(`[data-fkc-index="${activeIndex}"]`)?.focus();
  }, [menuNode, activeIndex, openSubmenu]);

  // Positioning (P7): submenus anchor to their parent item (the previous sibling).
  useEffect(() => {
    if (!menuNode) return;
    const anchorElement = isSubmenu
      ? (menuNode.previousElementSibling as HTMLElement | null)
      : anchor;
    if (!anchorElement) return;
    const positioner = createPositioner(anchorElement, menuNode, {
      placement: placement ?? (isSubmenu ? 'right-start' : 'bottom-start'),
      offset: 4
    });
    return () => positioner.destroy();
  }, [menuNode, isSubmenu, anchor, placement]);

  const enabledIndexFrom = (from: number, delta: number): number => {
    const next = nextEnabledIndex(from, delta, items.length, (index) => !canFocus(items[index]!));
    return next < 0 ? from : next;
  };

  const activate = (index: number) => {
    const item = items[index];
    if (!item || isDisabledItem(item)) return;
    if (item.type === 'separator') return;
    if (item.type === 'submenu') {
      setActiveIndex(index);
      setOpenSubmenu(index);
      return;
    }
    if (item.type === 'checkbox') {
      item.onChange?.(!item.checked); // stays open (spec rule 7)
      return;
    }
    if (item.type === 'radio') {
      item.onChange?.();
      return;
    }
    item.onSelect?.(item.id);
    typeaheadRef.current?.reset();
    onClose?.();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Events from a submenu belong to that submenu (it is nested in this DOM).
    const owningMenu = (event.target as HTMLElement).closest('[role="menu"]');
    if (owningMenu !== menuNode) return;

    const target = (event.target as HTMLElement).closest('[data-fkc-index]');
    const base = target ? Number(target.getAttribute('data-fkc-index')) : activeIndex;
    if (base !== activeIndex) setActiveIndex(base);

    // RTL swaps the submenu keys: the submenu opens toward the end side.
    const rtl = isRtl(event.currentTarget);
    const key =
      event.key === 'ArrowRight' ? (rtl ? 'ArrowLeft' : 'ArrowRight') : event.key === 'ArrowLeft' ? (rtl ? 'ArrowRight' : 'ArrowLeft') : event.key;
    switch (key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex(enabledIndexFrom(base, 1));
        return;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex(enabledIndexFrom(base, -1));
        return;
      case 'Home': {
        event.preventDefault();
        const first = [...items.keys()].find((index) => canFocus(items[index]!));
        if (first !== undefined) setActiveIndex(first);
        return;
      }
      case 'End': {
        event.preventDefault();
        const last = [...items.keys()].reverse().find((index) => canFocus(items[index]!));
        if (last !== undefined) setActiveIndex(last);
        return;
      }
      case 'ArrowRight': {
        const item = items[base];
        if (item?.type === 'submenu' && !isDisabledItem(item)) {
          event.preventDefault();
          activate(base);
        }
        return;
      }
      case 'ArrowLeft':
        if (isSubmenu) {
          event.preventDefault();
          event.stopPropagation(); // only this submenu closes (spec rule 5)
          onCloseSubmenu?.();
        }
        return;
      case 'Escape':
        if (openSubmenu !== null) {
          event.preventDefault();
          event.stopPropagation(); // close the submenu, keep the menu (spec rule 5)
          setOpenSubmenu(null);
        } else if (isSubmenu) {
          event.preventDefault();
          event.stopPropagation();
          onCloseSubmenu?.();
        }
        // top level without submenu: let it bubble to the layer stack (P2)
        return;
      case 'Tab':
        onClose?.(); // no preventDefault — focus continues naturally (spec rule 6)
        return;
      case 'Enter':
      case ' ':
        event.preventDefault(); // no native click double-fire
        activate(base);
        return;
      default:
        typeaheadRef.current?.handleKey(event); // printable characters → P6
        return;
    }
  };

  const renderItems = (list: MenuItem[]): ReactNode =>
    list.map((item, index) => {
      if (item.type !== 'separator' && isHiddenItem(item)) return null; // index stays aligned
      if (item.type === 'separator') {
        return <div key={item.id} className="fkc-menu__separator" role="separator" />;
      }
      const disabled = isDisabledItem(item);
      const isActive = index === activeIndex;
      const role =
        item.type === 'checkbox'
          ? 'menuitemcheckbox'
          : item.type === 'radio'
            ? 'menuitemradio'
            : 'menuitem';
      const checked =
        item.type === 'checkbox' || item.type === 'radio' ? item.checked : undefined;
      const isSubmenuItem = item.type === 'submenu';
      const expanded = isSubmenuItem && openSubmenu === index;

      return (
        <Fragment key={item.id}>
          <button
            type="button"
            className="fkc-menu__item"
            data-fkc-index={index}
            data-fkc-state={isActive ? 'active' : undefined}
            data-fkc-variant={'variant' in item && item.variant === 'danger' ? 'danger' : undefined}
            role={role}
            tabIndex={isActive ? 0 : -1}
            aria-disabled={disabled ? 'true' : undefined}
            aria-checked={checked}
            aria-haspopup={isSubmenuItem ? 'menu' : undefined}
            aria-expanded={isSubmenuItem ? expanded : undefined}
            onClick={() => {
              if (disabled) return;
              setActiveIndex(index);
              activate(index);
            }}
          >
            <span className="fkc-menu__label">{item.label}</span>
            {isSubmenuItem ? (
              <Icon name="chevron-right" size="sm" className="fkc-menu__chevron" />
            ) : 'shortcut' in item && item.shortcut ? (
              <span className="fkc-menu__shortcut" aria-hidden="true">
                {item.shortcut}
              </span>
            ) : null}
          </button>
          {expanded && item.type === 'submenu' ? (
            <MenuSurface
              items={item.items}
              label={labelText(item) || undefined}
              initialFocus="first"
              isSubmenu
              onClose={onClose}
              onCloseSubmenu={() => setOpenSubmenu(null)}
            />
          ) : null}
        </Fragment>
      );
    });

  return (
    <div
      {...rest}
      ref={setMenuNode}
      className={mergeClass('fkc-menu', className)}
      id={id}
      role="menu"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : (label ?? (isSubmenu ? undefined : DEFAULT_MENU_LABEL))}
      data-fkc-placement={placement ?? (isSubmenu ? 'right-start' : 'bottom-start')}
      onKeyDown={onKeyDown}
    >
      {renderItems(items)}
    </div>
  );
}

/** Click/default mode — the engine shared by `Menu` and the deprecated wrapper. */
export function MenuButton({
  items,
  trigger,
  label,
  placement = 'bottom-start',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  style,
  unstyled = false,
  // Optional part overrides used by the deprecated DropdownMenu wrapper. `Menu`
  // keeps the engine defaults when it calls this function without them.
  rootClassName,
  triggerClassName,
  triggerStyle,
  surfaceStyle
}: MenuProps & {
  trigger: ReactElement;
  rootClassName?: string;
  triggerClassName?: string;
  triggerStyle?: CSSProperties;
  surfaceStyle?: CSSProperties;
}) {
  const triggerId = useId();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const isControlled = openProp !== undefined;
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const open = isControlled ? openProp : uncontrolled;
  const { mounted, closing } = usePresence(open);
  const [initialFocus, setInitialFocus] = useState<'first' | 'last'>('first');

  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolled(next);
    onOpenChange?.(next);
  };

  // One layer for the whole menu tree (P2): Escape and outside click close it
  // and focus returns to the trigger (WCAG 2.4.3).
  // The layer outlives renders: it always calls the latest setOpen (and so the latest onOpenChange).
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  useEffect(() => {
    if (!open) return;
    return layerStack.open({
      onClose: (reason) => {
        setOpenRef.current(false);
        // Escape returns focus to the trigger; an outside press leaves it where the user clicked.
        if (reason !== 'outside') triggerRef.current?.focus();
      },
      contains: (target) =>
        Boolean(
          triggerRef.current?.contains(target) ||
            rootRef.current?.contains(target) ||
            document.getElementById(menuId)?.contains(target)
        ),
      closeOnOutside: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, menuId]);

  const requestClose = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const openWith = (focus: 'first' | 'last') => {
    setInitialFocus(focus);
    setOpen(true);
  };

  const child = trigger as ReactElement<Record<string, unknown>>;
  const childProps = child.props;
  const originalOnClick = childProps.onClick as ((event: ReactMouseEvent) => void) | undefined;
  const originalOnKeyDown = childProps.onKeyDown as
    | ((event: ReactKeyboardEvent) => void)
    | undefined;

  const clonedTrigger = cloneElement(child, {
    id: (childProps.id as string | undefined) ?? triggerId,
    className: mergeClass(
      triggerClassName ??
        (unstyled ? undefined : mergeClass('fkc-menu-trigger', 'fkc-dropdown-menu__trigger')),
      childProps.className as string | undefined
    ),
    ...(triggerStyle
      ? {
          style: {
            ...(childProps.style as CSSProperties | undefined),
            ...triggerStyle
          }
        }
      : {}),
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const originalRef = childProps.ref;
      if (typeof originalRef === 'function') originalRef(node);
      else if (originalRef) (originalRef as { current: HTMLElement | null }).current = node;
    },
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    onClick: (event: ReactMouseEvent) => {
      originalOnClick?.(event);
      if (event.defaultPrevented) return;
      if (open) setOpen(false);
      else openWith('first');
    },
    onKeyDown: (event: ReactKeyboardEvent) => {
      originalOnKeyDown?.(event);
      if (event.defaultPrevented) return;
      // preventDefault suppresses the native click activation (no double toggle)
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!open) openWith('first');
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (!open) openWith('last');
      }
    }
  } as Record<string, unknown>);

  return (
    <div
      ref={rootRef}
      className={
        rootClassName ??
        (unstyled ? className : mergeClass('fkc-menu-root', 'fkc-dropdown-menu', className))
      }
      style={style}
      data-fkc-open={open ? '' : undefined}
    >
      {clonedTrigger}
      {mounted ? (
        <Portal container={triggerRef.current?.closest('dialog') ?? null}>
          {/* display: contents — the wrapper only carries the closing state for the exit animation. */}
          <div
            className="fkc-menu-presence"
            data-fkc-state={closing ? 'closing' : undefined}
          >
            <MenuSurface
              items={items}
              id={menuId}
              labelledBy={(childProps.id as string | undefined) ?? triggerId}
              label={label}
              anchor={triggerRef.current}
              placement={placement}
              initialFocus={initialFocus}
              onClose={requestClose}
              style={surfaceStyle}
            />
          </div>
        </Portal>
      ) : null}
    </div>
  );
}

/**
 * @deprecated Use `<Menu items={…} trigger={<Button>…</Button>} />` instead
 * (spec/components/Menu.md). This thin wrapper renders the click mode of the
 * Menu engine and will be removed in the next major version; the old
 * `fkc-dropdown-menu` classes stay as aliases on the root and trigger for one
 * major version.
 */
export function DropdownMenu(inputProps: DropdownMenuProps) {
  const props = useDefaults('DropdownMenu', inputProps);
  const part = useParts<DropdownMenuPart>('dropdown-menu', props);
  const {
    trigger,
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
    style: colorStyle('dropdown-menu', props.color, props.background)
  });
  const triggerPart = part('trigger', { className: 'fkc-menu-trigger' });

  return (
    <MenuButton
      {...rest}
      trigger={trigger}
      rootClassName={root.className}
      triggerClassName={triggerPart.className}
      triggerStyle={triggerPart.style}
      style={root.style}
      surfaceStyle={colorStyle('dropdown-menu', props.color, props.background)}
      unstyled={_unstyled}
    />
  );
}
