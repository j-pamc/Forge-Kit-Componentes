'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { Drawer } from './Drawer';
import { useContainerWidth, useMediaQuery } from './Nav/use-container-width';
import { useForgeKC } from './context';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

/** Matches the mobile breakpoint used by navbar.css (below 48rem). */
const NARROW_QUERY = '(max-width: 47.99rem)';
/** Below this container width the desktop breakpoint token (64rem) applies. */
const TABLET_END_PX = 64 * 16;

export type NavbarVariant = 'default' | 'transparent' | 'floating';

export interface NavbarItem {
  id: string;
  label: ReactNode;
  href?: string;
  onSelect?: () => void;
  current?: boolean;
  children?: NavbarItem[];
}

/** Real parts of the component, from the `fkc-navbar__*` classes it renders. */
export type NavbarPart =
  | 'inner'
  | 'brand'
  | 'nav'
  | 'list'
  | 'link'
  | 'disclosure'
  | 'submenu'
  | 'actions'
  | 'menu'
  | 'more'
  | 'overflow'
  | 'overflow-item';
type NavbarPartsProps = PartsProps<NavbarPart>;

export interface NavbarProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    NavbarPartsProps {
  brand?: ReactNode;
  brandHref?: string;
  items?: NavbarItem[];
  actions?: ReactNode;
  variant?: NavbarVariant;
  sticky?: boolean;
  menuLabel?: string;
  navLabel?: string;
  /** Accessible name of the tablet "More" menu. */
  moreLabel?: string;
  /** Host router link component (for example Next.js Link); defaults to `<a>`. */
  linkComponent?: ElementType;
  /** Text color, feeding `--fkc-navbar-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-navbar-bg`. */
  background?: string;
  /** Per-part class names: root, inner, brand, nav, list, link and the menu parts. */
  classNames?: Partial<Record<NavbarPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<NavbarPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('navbar');

/** Top navigation with disclosure items, an overflow menu and a mobile Drawer. */
export function Navbar(inputProps: NavbarProps) {
  const props = useDefaults('Navbar', inputProps);
  const part = useParts<NavbarPart>('navbar', props);
  const {
    brand,
    brandHref = '/',
    items = [],
    actions,
    variant = 'default',
    sticky = false,
    menuLabel,
    navLabel,
    moreLabel,
    linkComponent,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts } = useForgeKC();
  const rootRef = useRef<HTMLElement>(null);
  useContrastWarning('Navbar', rootRef, color, background);
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(() => items.length);
  const menuId = useId();
  const moreId = useId();
  const mediaNarrow = useMediaQuery(NARROW_QUERY);
  const [containerRef, containerWidth] = useContainerWidth<HTMLElement>();
  const navRef = useRef<HTMLElement | null>(null);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const overflowRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);
  const LinkTag: ElementType = linkComponent ?? 'a';
  const label = navLabel ?? texts?.['navbar.label'] ?? DEFAULT_TEXTS.label;
  const menu = menuLabel ?? texts?.['navbar.menu'] ?? DEFAULT_TEXTS.menu;
  const more = moreLabel ?? texts?.['navbar.more'] ?? DEFAULT_TEXTS.more;

  // The inline nav is the single copy above the breakpoint. A viewport query keeps the
  // page-level behaviour; the container width lets the same bar collapse inside a narrow
  // parent. Without either API (SSR/jsdom) assume narrow so the drawer stays reachable.
  const narrow =
    mediaNarrow === null
      ? containerWidth === Infinity
        ? true
        : containerWidth < TABLET_END_PX / 2
      : mediaNarrow || containerWidth < TABLET_END_PX / 2;

  useEffect(() => {
    setVisibleCount(items.length);
    setMoreOpen(false);
  }, [items]);

  // Measure which links fit; everything past the last fitting link goes to "More".
  useEffect(() => {
    if (narrow || typeof ResizeObserver === 'undefined') return;
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const available = nav.clientWidth;
      const nodes = itemRefs.current.filter(Boolean) as HTMLLIElement[];
      if (available <= 0 || nodes.length === 0) {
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
    observer.observe(nav);
    return () => observer.disconnect();
  }, [items, narrow]);

  // Escape closes the overflow menu and returns focus to its trigger.
  useEffect(() => {
    if (!moreOpen) return;
    overflowRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMoreOpen(false);
      moreRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const renderItem = (
    item: NavbarItem,
    onNavigate?: () => void,
    role?: 'menuitem'
  ) => {
    const current = item.current ? 'page' : undefined;
    if (item.href) {
      return (
        <SafeLink
          as={LinkTag}
          key={item.id}
          {...part('link')}
          role={role}
          href={item.href}
          aria-current={current}
          onClick={onNavigate}
        >
          {item.label}
        </SafeLink>
      );
    }
    return (
      <button
        key={item.id}
        type="button"
        className="fkc-navbar__link"
        role={role}
        aria-current={current}
        onClick={() => {
          item.onSelect?.();
          onNavigate?.();
        }}
      >
        {item.label}
      </button>
    );
  };

  const renderEntry = (item: NavbarItem, onNavigate?: () => void, role?: 'menuitem') => {
    if (item.children && item.children.length > 0) {
      return (
        <details {...part('disclosure')}>
          <summary {...part('link')} role={role}>
            {item.label}
          </summary>
          <ul {...part('submenu')}>
            {item.children.map((child) => (
              <li key={child.id}>{renderItem(child, onNavigate, role)}</li>
            ))}
          </ul>
        </details>
      );
    }
    return renderItem(item, onNavigate, role);
  };

  const renderList = (onNavigate?: () => void) => (
    <ul {...part('list')}>
      {items.map((item) => (
        <li key={item.id}>{renderEntry(item, onNavigate)}</li>
      ))}
    </ul>
  );

  const visible = items.slice(0, visibleCount);
  const hidden = items.slice(visibleCount);
  const hasOverflow = !narrow && hidden.length > 0;

  return (
    <>
      {withTooltip(
        <header
          ref={(node) => {
            rootRef.current = node;
            containerRef(node);
          }}
          {...rest}
          {...part('root', { style: colorStyle('navbar', color, background) })}
          data-fkc-variant={variant}
          data-fkc-sticky={sticky ? '' : undefined}
          data-fkc-overflow={hasOverflow ? '' : undefined}
        >
          <div {...part('inner')}>
            {brand ? (
              <SafeLink as={LinkTag} {...part('brand')} href={brandHref}>
                {brand}
              </SafeLink>
            ) : null}
            {items.length > 0 ? (
              <nav {...part('nav')} aria-label={label} ref={navRef}>
                <ul {...part('list')}>
                  {visible.map((item, index) => (
                    <li
                      key={item.id}
                      ref={(node) => {
                        itemRefs.current[index] = node;
                      }}
                    >
                      {renderEntry(item)}
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
            {hasOverflow ? (
              <>
                <button
                  ref={moreRef}
                  type="button"
                  {...part('more')}
                  aria-label={more}
                  aria-haspopup="menu"
                  aria-expanded={moreOpen}
                  aria-controls={moreId}
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  {more}
                </button>
                {moreOpen ? (
                  <div
                    id={moreId}
                    ref={overflowRef}
                    {...part('overflow')}
                    role="menu"
                    aria-label={more}
                  >
                    {hidden.map((item) => (
                      <div key={item.id} {...part('overflow-item')} role="none">
                        {renderEntry(item, () => setMoreOpen(false), 'menuitem')}
                      </div>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
            {actions ? <div {...part('actions')}>{actions}</div> : null}
            {items.length > 0 ? (
              <button
                type="button"
                {...part('menu')}
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() => setMenuOpen(true)}
              >
                {menu}
              </button>
            ) : null}
          </div>
        </header>,
        tooltip
      )}
      {items.length > 0 && narrow ? (
        <Drawer
          open={menuOpen}
          onOpenChange={setMenuOpen}
          title={label}
          side="end"
          size="sm"
        >
          <nav
            id={menuId}
            {...part('nav', { className: unstyled ? null : 'fkc-navbar__nav--drawer' })}
            aria-label={label}
          >
            {renderList(() => setMenuOpen(false))}
          </nav>
          {actions ? (
            <div
              {...part('actions', { className: unstyled ? null : 'fkc-navbar__actions--drawer' })}
            >
              {actions}
            </div>
          ) : null}
        </Drawer>
      ) : null}
    </>
  );
}

Navbar.displayName = 'Navbar';
