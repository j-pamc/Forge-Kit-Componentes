'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ElementType,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { useContainerWidth } from './Nav/use-container-width';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';
import { SafeLink } from './shared/safe-link';
import { colorStyle } from './color-props';

export type NavOrientation = 'horizontal' | 'vertical';
export type NavVariant = 'plain' | 'tabs' | 'pills';

export interface NavItem {
  /** Stable id of the item. */
  id: string;
  /** Visible text of the link, button or disabled span. */
  label: ReactNode;
  /** Destination of the link; items with an href render as links. */
  href?: string;
  /** Action of the item; items without an href and with onSelect render as buttons. */
  onSelect?: () => void;
  /** Marks the item as unavailable; disabled items render as a span without href. */
  disabled?: boolean;
  /** Marks the item as the current page. */
  current?: boolean;
}

/** Real parts of the component, from the `fkc-nav__*` classes it renders. */
export type NavPart = 'list' | 'item' | 'link' | 'button' | 'more' | 'more-menu' | 'more-item';
type NavPartsProps = PartsProps<NavPart>;

export interface NavProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    NavPartsProps {
  /** Links or buttons to show, in order. */
  items: NavItem[];
  /** Layout direction of the list. */
  orientation?: NavOrientation;
  /** Visual treatment of the items. */
  variant?: NavVariant;
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Component used for links, such as a router link; an anchor by default. */
  linkComponent?: ElementType;
  /** Overrides the English name of the overflow menu. */
  moreLabel?: string;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('nav');

export const Nav = forwardRef<HTMLElement, NavProps>(function Nav(inputProps, ref) {
  const props = useDefaults('Nav', inputProps);
  const part = useParts<NavPart>('nav', props);
  const {
    items,
    orientation = 'horizontal',
    variant = 'plain',
    label,
    linkComponent,
    moreLabel,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    color: _color,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const LinkComponent = linkComponent ?? 'a';
  const navLabel = label ?? ctxTexts?.['nav.label'] ?? DEFAULT_TEXTS.label;
  const moreText = moreLabel ?? ctxTexts?.['nav.more'] ?? DEFAULT_TEXTS.more;
  const moreId = useId();
  const [observeRoot, containerWidth] = useContainerWidth<HTMLElement>();
  const listRef = useRef<HTMLUListElement | null>(null);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const [visibleCount, setVisibleCount] = useState(() => items.length);
  const [moreOpen, setMoreOpen] = useState(false);
  const horizontal = orientation === 'horizontal';

  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      observeRoot(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [observeRoot, ref]
  );

  useEffect(() => {
    setVisibleCount(items.length);
    setMoreOpen(false);
  }, [items, orientation]);

  // A horizontal list measures itself; a vertical list keeps every item inline at any width.
  useEffect(() => {
    if (!horizontal || typeof ResizeObserver === 'undefined') return;
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const available = list.clientWidth || containerWidth;
      const nodes = itemRefs.current.slice(0, items.length).filter(Boolean) as HTMLLIElement[];
      if (!available || available === Infinity || nodes.length === 0) {
        setVisibleCount(nodes.length);
        return;
      }
      const moreWidth = moreRef.current?.offsetWidth ?? 0;
      let used = moreWidth;
      let fits = 0;
      for (const node of nodes) {
        const width = node.offsetWidth;
        if (used + width > available) break;
        used += width;
        fits += 1;
      }
      setVisibleCount(Math.max(1, fits));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [items, horizontal, containerWidth]);

  useEffect(() => {
    if (!moreOpen) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMoreOpen(false);
      moreRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, item: NavItem) => {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    item.onSelect?.();
  };

  const renderEntry = (item: NavItem, inMenu = false) => {
    const disabled = item.disabled === true;
    const current = item.current === true;
    const role = inMenu ? 'menuitem' : undefined;
    if (disabled) {
      return (
        <span
          {...part('link')}
          role={role}
          aria-current={current ? 'page' : undefined}
          aria-disabled="true"
          tabIndex={-1}
        >
          {item.label}
        </span>
      );
    }
    if (item.href !== undefined) {
      return (
        <SafeLink
          as={LinkComponent}
          {...part('link')}
          role={role}
          href={item.href}
          onClick={(event: MouseEvent<HTMLAnchorElement>) => handleLinkClick(event, item)}
          aria-current={current ? 'page' : undefined}
        >
          {item.label}
        </SafeLink>
      );
    }
    return (
      <button
        type="button"
        {...part('button')}
        role={role}
        aria-current={current ? 'page' : undefined}
        onClick={() => item.onSelect?.()}
      >
        {item.label}
      </button>
    );
  };

  const visible = horizontal ? items.slice(0, visibleCount) : items;
  const hidden = horizontal ? items.slice(visibleCount) : [];
  const hasOverflow = hidden.length > 0;

  return withTooltip(
    <nav
      {...rest}
      {...part('root', { style: colorStyle('nav', props.color, undefined) })}
      ref={setRootRef}
      aria-label={rest['aria-label'] ?? navLabel}
      data-fkc-orientation={orientation}
      data-fkc-variant={variant}
      data-fkc-overflow={hasOverflow ? '' : undefined}
    >
      <ul {...part('list')} ref={listRef}>
        {visible.map((item, index) => (
          <li
            key={item.id}
            {...part('item')}
            ref={(node) => {
              itemRefs.current[index] = node;
            }}
          >
            {renderEntry(item)}
          </li>
        ))}
      </ul>
      {hasOverflow ? (
        <>
          <button
            ref={moreRef}
            type="button"
            {...part('more')}
            aria-label={moreText}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls={moreId}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <span className={unstyled ? undefined : 'fkc-nav__more-label'} aria-hidden="true">
              …
            </span>
          </button>
          {moreOpen ? (
            <div
              id={moreId}
              ref={menuRef}
              {...part('more-menu')}
              role="menu"
              aria-label={moreText}
            >
              {hidden.map((item) => (
                <div key={item.id} {...part('more-item')} role="none">
                  {renderEntry(item, true)}
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </nav>,
    tooltip
  );
});

Nav.displayName = 'Nav';
