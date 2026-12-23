'use client';

import {
  forwardRef,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode
} from 'react';
import type { Placement } from '@forgekc/behaviors';
import { MenuContext } from './ContextMenu';
import { MenuButton, MenuSurface } from './DropdownMenu';
import { colorStyle } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

interface MenuItemBase {
  id: string;
  label: ReactNode;
  /** Plain text used by typeahead when `label` is a node. */
  textValue?: string;
  disabled?: boolean | (() => boolean);
  hidden?: boolean | (() => boolean);
  shortcut?: string;
}

export interface MenuItemAction extends MenuItemBase {
  type?: 'action';
  variant?: 'default' | 'danger';
  onSelect?: (id: string) => void;
}

export interface MenuItemCheckbox extends MenuItemBase {
  type: 'checkbox';
  checked: boolean;
  onChange?: (checked: boolean) => void;
}

export interface MenuItemRadio extends MenuItemBase {
  type: 'radio';
  checked: boolean;
  onChange?: () => void;
}

export interface MenuItemSeparator {
  type: 'separator';
  id: string;
}

export interface MenuItemSubmenu extends MenuItemBase {
  type: 'submenu';
  items: MenuItem[];
}

export type MenuItem =
  | MenuItemAction
  | MenuItemCheckbox
  | MenuItemRadio
  | MenuItemSeparator
  | MenuItemSubmenu;

/** `contextmenu` wraps an area; an element renders a trigger for click mode. */
export type MenuTrigger = ReactElement | 'contextmenu';

export type MenuPart = 'item' | 'label' | 'shortcut' | 'separator';
type MenuPartsProps = PartsProps<MenuPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts
 * `classNames.<part>` and `styles.<part>`, and every other DOM prop (`id`, `aria-*`, `data-*`, …)
 * lands on the root element.
 */
export interface MenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'children' | 'onClose'>,
    MenuPartsProps {
  /** Menu entries. */
  items: MenuItem[];
  /**
   * What opens the menu. Omit it for the bare `role="menu"` surface (Menubar and
   * submenus); pass an element for the click/default mode; pass `"contextmenu"`
   * to wrap an area opened by right-click, long-press or Shift+F10.
   */
  trigger?: MenuTrigger;
  /** Controlled open state for the trigger modes. */
  open?: boolean;
  /** Initial open state for the trigger modes. */
  defaultOpen?: boolean;
  /** Fires on every open/close in the trigger modes. */
  onOpenChange?: (open: boolean) => void;
  /** Turns off the context-menu trigger without unmounting the area. */
  disabled?: boolean;
  /** Id of the menu element (for `aria-controls`). */
  id?: string;
  /** Names the menu by another element (the trigger)… */
  labelledBy?: string;
  /** …or directly (the context-menu surface). */
  label?: string;
  /** Positioning anchor; submenus anchor to their parent item instead. */
  anchor?: HTMLElement | null;
  /** Placement relative to the anchor. */
  placement?: Placement;
  /** Which item receives focus when the menu opens. */
  initialFocus?: 'first' | 'last';
  /** Close the whole menu system (activation / Tab at the top level). */
  onClose?: () => void;
  /** Close only this submenu (ArrowLeft / Escape) — focus returns to the parent item. */
  onCloseSubmenu?: () => void;
  /** Renders as a submenu of another menu. */
  isSubmenu?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** The area that listens in `trigger="contextmenu"` mode. */
  children?: ReactNode;
}

/** Library classes the shared menu engine owns; `unstyled` removes them from the surface. */
const MENU_CLASS_PREFIXES = ['fkc-menu', 'fkc-dropdown-menu', 'fkc-context-menu'];

const stripLibraryClasses = (element: HTMLElement) => {
  element.className = element.className
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => !MENU_CLASS_PREFIXES.some((prefix) => token.startsWith(prefix)))
    .join(' ');
};

const stripLibraryClassesDeep = (element: HTMLElement) => {
  stripLibraryClasses(element);
  element.querySelectorAll<HTMLElement>('[class]').forEach(stripLibraryClasses);
};

/**
 * One menu component for all three modes: omit `trigger` for the bare
 * `role="menu"` surface, pass an element for the click mode, or pass
 * `"contextmenu"` to wrap an area.
 */
export const Menu = forwardRef<HTMLDivElement, MenuProps>(function Menu(inputProps, ref) {
  const props = useDefaults('Menu', inputProps);
  const part = useParts<MenuPart>('menu', props);
  const {
    trigger,
    id,
    className,
    style,
    classNames,
    styles,
    unstyled = false,
    color,
    background,
    ...rest
  } = props;
  const ownerId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const contextMode = trigger === 'contextmenu';
  const clickMode = trigger !== undefined && !contextMode;
  const contextId = contextMode ? (id ?? ownerId) : id;
  const surfaceStyle = colorStyle('menu', color, background);

  // The root receives className/style; a part is only styled when the consumer asked for it.
  const bareRoot = part('root', { style: surfaceStyle });
  const rootClassName = clickMode || contextMode
    ? [className, classNames?.root].filter(Boolean).join(' ') || undefined
    : bareRoot.className;
  const rootStyle = clickMode || contextMode ? style : bareRoot.style;

  const ownerAttr = { 'data-fkc-menu-owner': ownerId };

  // The engine renders the menu surface in a Portal for the trigger modes; bridge the
  // per-part classes and styles onto that surface without changing the engine.
  useEffect(() => {
    if (!classNames && !styles && !unstyled && !color && !background) return;
    const apply = () => {
      const marker = document.querySelector<HTMLElement>(
        `[data-fkc-menu-owner="${ownerId}"]`
      );
      if (!marker) return;

      let surface: HTMLElement | null = null;
      if (clickMode) {
        const triggerId = marker.id;
        if (triggerId) {
          surface = document.querySelector<HTMLElement>(
            `[role="menu"][aria-labelledby="${triggerId}"]`
          );
        }
      } else if (contextMode) {
        surface = contextId ? document.getElementById(contextId) : null;
      } else {
        surface = marker;
      }
      if (!surface) return;

      // Apply part classes/styles before removing the library classes.
      for (const [key, value] of Object.entries(classNames ?? {})) {
        if (key === 'root' || !value) continue;
        surface
          .querySelectorAll<HTMLElement>(`.fkc-menu__${key}`)
          .forEach((element) => element.classList.add(...value.split(/\s+/).filter(Boolean)));
      }
      for (const [key, value] of Object.entries(styles ?? {})) {
        if (key === 'root' || !value) continue;
        surface
          .querySelectorAll<HTMLElement>(`.fkc-menu__${key}`)
          .forEach((element) => Object.assign(element.style, value));
      }

      if (surfaceStyle) Object.assign(surface.style, surfaceStyle);
      const wrapper = clickMode ? marker.parentElement : contextMode ? marker : null;
      if (styles?.root) {
        if (wrapper) Object.assign(wrapper.style, styles.root);
        Object.assign(surface.style, styles.root);
      }
      if (unstyled) {
        stripLibraryClassesDeep(surface);
        if (wrapper) stripLibraryClasses(wrapper);
      }
    };

    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- surfaceStyle is made from color and background
  }, [classNames, styles, unstyled, color, background, ownerId, clickMode, contextMode, contextId]);

  const containerProps = {
    ...rest,
    ...ownerAttr,
    ...(id !== undefined ? { id } : null),
    className: rootClassName,
    style: rootStyle
  };

  if (contextMode) {
    return <MenuContext {...containerProps} id={contextId} />;
  }
  if (trigger !== undefined) {
    const markedTrigger =
      isValidElement(trigger) && trigger !== null
        ? cloneElement(trigger as ReactElement<Record<string, unknown>>, ownerAttr)
        : trigger;
    return (
      <MenuButton
        {...containerProps}
        trigger={markedTrigger as ReactElement}
      />
    );
  }
  return <MenuSurface {...containerProps} panelRef={ref} />;
});

Menu.displayName = 'Menu';
