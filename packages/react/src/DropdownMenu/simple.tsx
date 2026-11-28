'use client';

/**
 * Lightweight menu used by the planning entry (Gantt scale picker, Kanban Move to).
 * These two callers only need a flat list of actions/radios; the full DropdownMenu
 * engine (submenus, positioning, typeahead, presence) stays behind the package root
 * export for consumers that need it.
 */
import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactElement,
  type ReactNode
} from 'react';
import { layerStack } from '@forgekc/behaviors';
import { Icon } from '../Icon';
import { Portal } from '../Portal';

export interface SimpleMenuItem {
  id: string;
  label: ReactNode;
  type?: 'action' | 'radio' | 'checkbox';
  checked?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'danger';
  onSelect?: (id: string) => void;
  onChange?: (checked: boolean) => void;
}

export interface SimpleMenuProps {
  items: SimpleMenuItem[];
  trigger: ReactElement;
  label?: string;
}

export function SimpleMenu({ items, trigger, label }: SimpleMenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  useEffect(() => {
    if (!open) return;
    return layerStack.open({
      onClose: (reason) => {
        setOpenRef.current(false);
        if (reason !== 'outside') triggerRef.current?.focus();
      },
      contains: (target) =>
        Boolean(triggerRef.current?.contains(target) || listRef.current?.contains(target)),
      closeOnOutside: true
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const activate = (item: SimpleMenuItem) => {
    if (item.disabled) return;
    if (item.type === 'radio' || item.type === 'checkbox') item.onChange?.(!item.checked);
    else item.onSelect?.(item.id);
    close();
  };

  const focusItem = (index: number) => {
    const buttons = listRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]');
    if (!buttons || buttons.length === 0) return;
    const next = Math.min(buttons.length - 1, Math.max(0, index));
    buttons.forEach((button, i) => {
      button.tabIndex = i === next ? 0 : -1;
    });
    buttons[next]?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const buttons = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []
    );
    const index = buttons.indexOf(target.closest<HTMLElement>('[role^="menuitem"]') ?? target);
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusItem(index + 1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        focusItem(index - 1);
        return;
      case 'Home':
        event.preventDefault();
        focusItem(0);
        return;
      case 'End':
        event.preventDefault();
        focusItem(buttons.length - 1);
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      case 'Tab':
        setOpen(false);
        return;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const item = items[index];
        if (item) activate(item);
        return;
      }
      default:
        return;
    }
  };

  const child = trigger as ReactElement<Record<string, unknown>>;
  const childProps = child.props;
  const clonedTrigger = cloneElement(child, {
    ref: (node: HTMLElement | null) => {
      triggerRef.current = node;
      const original = childProps.ref;
      if (typeof original === 'function') original(node);
      else if (original) (original as { current: HTMLElement | null }).current = node;
    },
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    onClick: (event: ReactMouseEvent) => {
      (childProps.onClick as ((event: ReactMouseEvent) => void) | undefined)?.(event);
      if (!event.defaultPrevented) setOpen((value) => !value);
    },
    onKeyDown: (event: ReactKeyboardEvent) => {
      (childProps.onKeyDown as ((event: ReactKeyboardEvent) => void) | undefined)?.(event);
      if (event.defaultPrevented) return;
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    }
  } as Record<string, unknown>);

  return (
    <>
      {clonedTrigger}
      {open ? (
        <Portal container={triggerRef.current?.closest('dialog') ?? null}>
          <div
            ref={listRef}
            id={menuId}
            className="fkc-menu"
            role="menu"
            aria-label={label}
            onKeyDown={onKeyDown}
          >
            {items.map((item, index) => {
              const role =
                item.type === 'radio'
                  ? 'menuitemradio'
                  : item.type === 'checkbox'
                    ? 'menuitemcheckbox'
                    : 'menuitem';
              return (
                <button
                  key={item.id}
                  type="button"
                  className="fkc-menu__item"
                  role={role}
                  tabIndex={index === 0 ? 0 : -1}
                  aria-checked={role === 'menuitem' ? undefined : Boolean(item.checked)}
                  aria-disabled={item.disabled || undefined}
                  data-fkc-variant={item.variant === 'danger' ? 'danger' : undefined}
                  onClick={() => activate(item)}
                >
                  <span className="fkc-menu__label">{item.label}</span>
                  {item.type === 'radio' && item.checked ? (
                    <Icon name="check" size="sm" className="fkc-menu__chevron" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </Portal>
      ) : null}
    </>
  );
}
