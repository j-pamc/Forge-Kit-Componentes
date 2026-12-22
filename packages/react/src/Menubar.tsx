'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Kbd, currentPlatform } from './Kbd';
import { Menu, type MenuItem } from './Menu';
import { Portal } from './Portal';
import { isRtl } from './dir';
import { useContainerWidth } from './Nav/use-container-width';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { useOverlay } from './shared/overlay';
import { colorStyle } from './color-props';

/** Menu item types are shared with Menu; `shortcut` also accepts the legacy array form. */
export type MenubarItem = MenuItem extends infer Entry
  ? Entry extends MenuItem
    ? Omit<Entry, 'shortcut'> & { shortcut?: string[] | string }
    : never
  : never;

export interface MenubarMenu {
  /** Stable id of the top-level menu. */
  id: string;
  /** Visible label of the top-level menu. */
  label: string;
  /** Entries shown in the drop-down; actions, checkboxes, radios, separators and submenus. */
  items: MenubarItem[];
}

export type MenubarSize = 'sm' | 'md';

/** Real parts of the component, from the `fkc-menubar__*` classes it renders. */
/** The layer only needs a hit test; Menubar resolves its panel by id. */
const NO_PANEL: { current: HTMLElement | null } = { current: null };

export type MenubarPart = 'item' | 'collapsed';
type MenubarPartsProps = PartsProps<MenubarPart>;

export interface MenubarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label'>,
    MenubarPartsProps {
  /** Top-level menus, each with its own drop-down entries. */
  items: MenubarMenu[];
  /** Accessible name of the menu bar. */
  label: string;
  /** Height and text size token. */
  size?: MenubarSize;
  /** Direction of the bar; vertical opens each drop-down beside its trigger. */
  orientation?: 'horizontal' | 'vertical';
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('menubar');
/** Hover only opens a neighbouring menu after a deliberate pause (T1277). */
const HOVER_INTENT_MS = 100;
/** Below this container width (40rem) the bar becomes one menu button with submenus. */
const COLLAPSE_PX = 40 * 16;

const keysOf = (shortcut: string[] | string | undefined): string[] => {
  if (!shortcut) return [];
  return Array.isArray(shortcut) ? shortcut : shortcut.split('+').map((key) => key.trim());
};

/** Reuse Menu's item types and roles; wrap the label so shortcuts render with Kbd. */
const toMenuItems = (items: MenubarItem[]): MenuItem[] =>
  items.map((item) => {
    if (item.type === 'separator') return { id: item.id, type: 'separator' };
    const keys = keysOf(item.shortcut);
    const label = (
      <>
        <span>{item.label}</span>
        {keys.length > 0 ? (
          <span className="fkc-menubar__shortcut" aria-hidden="true">
            <Kbd keys={keys} platform={currentPlatform()} />
          </span>
        ) : null}
      </>
    );
    const common = {
      id: item.id,
      label,
      disabled: item.disabled,
      hidden: item.hidden,
      textValue: item.textValue ?? (typeof item.label === 'string' ? item.label : undefined)
    };
    if (item.type === 'submenu') {
      return { ...common, type: 'submenu', items: toMenuItems(item.items) };
    }
    if (item.type === 'checkbox') {
      return {
        ...common,
        type: 'checkbox',
        checked: item.checked,
        onChange: item.onChange
      };
    }
    if (item.type === 'radio') {
      return {
        ...common,
        type: 'radio',
        checked: item.checked,
        onChange: item.onChange
      };
    }
    const onSelect = item.onSelect;
    return {
      ...common,
      type: 'action',
      variant: item.variant,
      onSelect: onSelect ? () => onSelect(item.id) : undefined
    };
  });

export const Menubar = forwardRef<HTMLDivElement, MenubarProps>(function Menubar(inputProps, ref) {
  const props = useDefaults('Menubar', inputProps);
  const part = useParts<MenubarPart>('menubar', props);
  const {
    items,
    label,
    size = 'md',
    orientation = 'horizontal',
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const menus = items;
  const { texts: ctxTexts } = useForgeKC();
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [observeRoot, containerWidth] = useContainerWidth<HTMLDivElement>();
  const [activeId, setActiveId] = useState(() => menus[0]?.id ?? '');
  const [openId, setOpenId] = useState<string | null>(null);
  const [collapsedOpen, setCollapsedOpen] = useState(false);

  // The roving stop and the open menu follow the list: a removed id must not leave the bar without a tab stop
  // or an open layer with no menu.
  useEffect(() => {
    if (!menus.some((menu) => menu.id === activeId)) setActiveId(menus[0]?.id ?? '');
    if (openId && !menus.some((menu) => menu.id === openId)) setOpenId(null);
  }, [menus, activeId, openId]);

  useEffect(() => () => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
  }, []);

  const barLabel = label || ctxTexts?.['menubar.label'] || DEFAULT_TEXTS.label;
  const collapsedLabel = ctxTexts?.['menubar.menu'] || DEFAULT_TEXTS.menu;
  const openIndex = openId ? menus.findIndex((menu) => menu.id === openId) : -1;
  const openMenu = openIndex >= 0 ? menus[openIndex] : undefined;
  const vertical = orientation === 'vertical';
  const collapsed = containerWidth < COLLAPSE_PX && containerWidth > 0;
  const collapsedMenuId = `${baseId}-collapsed-menu`;
  const collapsedButtonId = `${baseId}-collapsed-button`;
  const triggerId = (id: string) => `${baseId}-trigger-${id}`;
  const menuDomId = openMenu ? `${baseId}-menu-${openMenu.id}` : undefined;

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      observeRoot(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, observeRoot]
  );

  // Collapsing must not leave a drop-down orphaned from the button that owned it.
  useEffect(() => {
    if (!collapsed) {
      setCollapsedOpen(false);
      setOpenId(null);
    }
  }, [collapsed]);

  // One layer for the open menu: Escape closes it and focus returns to the trigger.
  useOverlay({
    open: Boolean(openId),
    panelRef: NO_PANEL,
    returnFocus: false,
    contains: (target) => {
      const trigger = openId ? triggerRefs.current.get(openId) : null;
      const menu = menuDomId ? document.getElementById(menuDomId) : null;
      return Boolean(trigger?.contains(target) || menu?.contains(target));
    },
    onClose: (reason) => {
      const trigger = openId ? triggerRefs.current.get(openId) : null;
      setOpenId(null);
      if (reason === 'escape') trigger?.focus();
    }
  });

  // The collapsed menu is owned by one layer: Escape closes it and focus returns to the button.
  useOverlay({
    open: Boolean(collapsed && collapsedOpen),
    panelRef: NO_PANEL,
    returnFocus: false,
    contains: (target) => {
      const trigger = toggleRef.current;
      const menu = document.getElementById(collapsedMenuId);
      return Boolean(trigger?.contains(target) || menu?.contains(target));
    },
    onClose: (reason) => {
      const trigger = toggleRef.current;
      setCollapsedOpen(false);
      if (reason === 'escape') trigger?.focus();
    }
  });

  const closeMenu = (focusTrigger: boolean) => {
    const trigger = openId ? triggerRefs.current.get(openId) : undefined;
    setOpenId(null);
    if (focusTrigger) trigger?.focus();
  };

  const showMenu = (id: string) => {
    setActiveId(id);
    setOpenId(id);
  };

  const moveTo = (index: number) => {
    const menu = menus[index];
    if (!menu) return;
    setActiveId(menu.id);
    if (openId) setOpenId(menu.id);
    else triggerRefs.current.get(menu.id)?.focus();
  };

  const handleTriggerKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const id = menus[index]?.id;
    if (!id) return;
    const rtl = isRtl(event.currentTarget);
    const next = (index + (rtl ? -1 : 1) + menus.length) % menus.length;
    const previous = (index + (rtl ? 1 : -1) + menus.length) % menus.length;

    // Along the bar: Left/Right (mirrored in RTL) or Up/Down when vertical.
    const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
    const previousKey = vertical ? 'ArrowUp' : 'ArrowLeft';
    const openKey = vertical ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const stepNext = vertical ? (index + 1) % menus.length : next;
    const stepPrevious = vertical ? (index - 1 + menus.length) % menus.length : previous;

    switch (event.key) {
      case nextKey:
        event.preventDefault();
        moveTo(stepNext);
        return;
      case previousKey:
        event.preventDefault();
        moveTo(stepPrevious);
        return;
      case openKey:
        event.preventDefault();
        showMenu(id);
        return;
      case 'Home':
        event.preventDefault();
        moveTo(0);
        return;
      case 'End':
        event.preventDefault();
        moveTo(menus.length - 1);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        showMenu(id);
        return;
      default:
        return;
    }
  };

  // While a menu is open, horizontal arrows switch to the neighbouring menu.
  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!openId || event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (!target.closest('[role="menu"]')) return;
    const index = menus.findIndex((menu) => menu.id === openId);
    if (index < 0) return;
    const rtl = isRtl(event.currentTarget);
    const next = (index + (rtl ? -1 : 1) + menus.length) % menus.length;
    const previous = (index + (rtl ? 1 : -1) + menus.length) % menus.length;

    // Vertical bars keep Left/Right for submenus, so only horizontal bars switch here.
    if (vertical) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveTo(next);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveTo(previous);
    }
  };

  const cancelHoverIntent = () => {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };

  const scheduleHover = (id: string) => {
    if (!openId || openId === id) return;
    cancelHoverIntent();
    hoverTimer.current = setTimeout(() => {
      hoverTimer.current = null;
      showMenu(id);
    }, HOVER_INTENT_MS);
  };

  if (collapsed) {
    const collapsedItems: MenuItem[] = menus.map((menu) => ({
      id: menu.id,
      label: menu.label,
      type: 'submenu',
      items: toMenuItems(menu.items)
    }));
    return withTooltip(
      <div
        ref={setRootRef}
        {...rest}
        {...part('root', { style: colorStyle('menubar', props.color, props.background) })}
        data-fkc-orientation={orientation}
        data-fkc-size={size}
        data-fkc-collapsed=""
      >
        <button
          id={collapsedButtonId}
          ref={toggleRef}
          type="button"
          {...part('collapsed')}
          aria-label={collapsedLabel}
          aria-haspopup="menu"
          aria-expanded={collapsedOpen}
          aria-controls={collapsedOpen ? collapsedMenuId : undefined}
          onClick={() => setCollapsedOpen((open) => !open)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowDown' || collapsedOpen) return;
            event.preventDefault();
            setCollapsedOpen(true);
          }}
        >
          {collapsedLabel}
        </button>
        {collapsedOpen ? (
          <Portal
            container={toggleRef.current?.closest('dialog') ?? null}
          >
            <Menu
              id={collapsedMenuId}
              labelledBy={collapsedButtonId}
              items={collapsedItems}
              anchor={toggleRef.current ?? null}
              initialFocus="first"
              onClose={() => {
                setCollapsedOpen(false);
                toggleRef.current?.focus();
              }}
            />
          </Portal>
        ) : null}
      </div>,
      tooltip
    );
  }

  return withTooltip(
    <div
      ref={setRootRef}
      {...rest}
      {...part('root', { style: colorStyle('menubar', props.color, props.background) })}
      role="menubar"
      aria-label={barLabel}
      aria-orientation={orientation}
      data-fkc-orientation={orientation}
      data-fkc-size={size}
      onKeyDown={handleRootKeyDown}
    >
      {menus.map((menu, index) => {
        const open = menu.id === openId;
        return (
          <button
            key={menu.id}
            id={triggerId(menu.id)}
            type="button"
            ref={(node) => {
              if (node) triggerRefs.current.set(menu.id, node);
              else triggerRefs.current.delete(menu.id);
            }}
            {...part('item')}
            role="menuitem"
            tabIndex={menu.id === activeId ? 0 : -1}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuDomId : undefined}
            onClick={() => {
              cancelHoverIntent();
              setActiveId(menu.id);
              if (open) closeMenu(false);
              else setOpenId(menu.id);
            }}
            onKeyDown={(event) => handleTriggerKeyDown(event, index)}
            onMouseEnter={() => scheduleHover(menu.id)}
            onMouseLeave={cancelHoverIntent}
          >
            {menu.label}
          </button>
        );
      })}
      {openMenu ? (
        <Portal
          container={triggerRefs.current.get(openMenu.id)?.closest('dialog') ?? null}
        >
          <Menu
            key={openMenu.id}
            id={menuDomId}
            labelledBy={triggerId(openMenu.id)}
            items={toMenuItems(openMenu.items)}
            anchor={triggerRefs.current.get(openMenu.id) ?? null}
            placement={vertical ? 'right-start' : undefined}
            initialFocus="first"
            onClose={() => closeMenu(true)}
          />
        </Portal>
      ) : null}
    </div>,
    tooltip
  );
});

Menubar.displayName = 'Menubar';
