'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type UIEvent as ReactUIEvent
} from 'react';
import { Drawer } from './Drawer';
import { Icon } from './Icon';
import { useForgeKC, useShortcutEngine } from './context';
import {
  SidebarGroupPart,
  SidebarItemPart,
  SidebarSectionPart,
  SidebarSeparatorPart,
  entriesFromChildren
} from './Sidebar/compound';
import {
  activeBranchKeys,
  branchDefaults,
  countItems,
  filterEntries,
  formatCount,
  groupKey,
  hasVisibleItems,
  highlight,
  itemChildren,
  itemKey,
  textOf
} from './Sidebar/tree';
import {
  isSection,
  isSeparator,
  type SidebarEntry,
  type SidebarGroup,
  type SidebarItem,
  SidebarProps as SidebarBaseProps
} from './Sidebar/types';
import { useIsomorphicLayoutEffect } from './shared/layout-effect';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';

export type {
  SidebarEntry,
  SidebarGroup,
  SidebarItem,
  SidebarSection,
  SidebarSeparator
} from './Sidebar/types';

export type SidebarPart = 'header' | 'title' | 'toggle' | 'nav' | 'filter' | 'footer' | 'empty';

/** The shared customization props extend the navigation props declared in `Sidebar/types`. */
export type SidebarProps = SidebarBaseProps &
  PartsProps<SidebarPart> & {
    /** Per-instance shortcut keys; `toggle` (default Mod+\) collapses the sidebar, `false` disables it. */
    shortcuts?: ComponentShortcutsProp;
    /** Text colour, token name or CSS colour; feeds `--fkc-sidebar-fg`. */
    color?: string;
    /** Surface colour, token name or CSS colour; feeds `--fkc-sidebar-bg`. */
    background?: string;
  };
export type {
  SidebarGroupProps,
  SidebarItemProps,
  SidebarSectionProps,
  SidebarSeparatorProps
} from './Sidebar/compound';

/** The first letter of a string label, used by the collapsed circle for icon-less items. */
const initialOf = (label: ReactNode, fallback: string): string => {
  const text =
    typeof label === 'string' || typeof label === 'number'
      ? String(label)
      : typeof fallback === 'string'
        ? fallback
        : '';
  return text.trim().charAt(0).toUpperCase() || '?';
};

/** Reads a JSON object from browser storage; blocked or malformed storage reads as empty. */
const readStored = (
  storage: 'localStorage' | 'sessionStorage',
  key: string | null
): Record<string, unknown> | null => {
  if (!key) return null;
  try {
    const value: unknown = JSON.parse(window[storage].getItem(key) ?? 'null');
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
};

const writeSession = (key: string, value: Record<string, unknown>) => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is optional.
  }
};

/** Grouped sidebar navigation that can render the whole docs navigation. */
const SidebarBase = forwardRef<HTMLDivElement, SidebarProps>(function Sidebar(
  inputProps,
  ref
) {
  const props = useDefaults('Sidebar', inputProps);
  const part = useParts<SidebarPart>('sidebar', props);
  const {
    title,
    groups,
    items,
    children,
    footer,
    collapsed,
    defaultCollapsed = false,
    onCollapsedChange,
    toggleLabel,
    navLabel,
    linkComponent,
    shortcut = true,
    shortcuts,
    variant = 'push',
    persist,
    filter,
    onFilterChange,
    filterLabel,
    filterPlaceholder,
    noResultsLabel,
    activeHref,
    isActive,
    showCount = false,
    collapsibleGroups = true,
    defaultGroupOpen = true,
    drawerBelow,
    sticky = true,
    color,
    background,
    onScroll,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    ...rest
  } = props;
  const { texts } = useForgeKC();
  const t = (key: string, fallback: string) => texts?.[key] ?? fallback;
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const isControlled = collapsed !== undefined;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState(typeof filter === 'string' ? filter : '');
  const [branches, setBranches] = useState<Record<string, boolean>>({});
  const branchesRef = useRef(branches);
  branchesRef.current = branches;
  const pendingScroll = useRef<number | null>(null);
  // The active item already brought into view, and whether the first reveal was decided.
  const revealedFor = useRef<string | null>(null);
  const revealStarted = useRef(false);
  const [belowBreakpoint, setBelowBreakpoint] = useState(false);
  const navId = useId();
  const mobileNavId = useId();
  const typeahead = useRef({ text: '', at: 0 });
  const LinkTag: ElementType = linkComponent ?? 'a';
  const label = navLabel ?? t('sidebar.label', 'Sidebar navigation');
  const toggle = toggleLabel ?? t('sidebar.toggle', 'Toggle sidebar');
  const menu = t('sidebar.menu', 'Navigation menu');
  const filterName = filterLabel ?? t('sidebar.filter', 'Filter');
  const emptyText = noResultsLabel ?? t('sidebar.noResults', 'No results');
  const countTemplate = t('sidebar.count', '{count} items');

  // Data and the composition API produce the same entry list, so filtering, counts and
  // keyboard navigation behave identically whichever form the author prefers.
  const entries = useMemo<SidebarEntry[]>(() => {
    const data: SidebarEntry[] = [
      ...(groups ?? []),
      ...(items && items.length > 0 ? [{ id: '__items', items }] : [])
    ];
    return [...data, ...entriesFromChildren(children)];
  }, [groups, items, children]);

  const groupish = entries.filter(
    (entry): entry is SidebarGroup => !isSection(entry) && !isSeparator(entry)
  );
  const allItems = groupish.flatMap((group) => group.items);
  const canCollapse = allItems.length > 0;
  const requestedCollapsed = isControlled ? Boolean(collapsed) : innerCollapsed;
  const isCollapsed = canCollapse && requestedCollapsed;

  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Sidebar', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const needle = query.trim();
  const filtering = needle.length > 0;
  const visibleEntries = useMemo(() => filterEntries(entries, needle), [entries, needle]);

  const itemIsActive = useCallback(
    (item: SidebarItem) =>
      item.current === true ||
      item.active === true ||
      (activeHref !== undefined && item.href === activeHref) ||
      isActive?.(item) === true,
    [activeHref, isActive]
  );
  const defaults = useMemo(() => branchDefaults(entries, defaultGroupOpen), [entries, defaultGroupOpen]);
  const activeKeys = useMemo(() => activeBranchKeys(entries, itemIsActive), [entries, itemIsActive]);
  const activeKey = activeKeys.join('|');
  const isBranchOpen = (key: string) =>
    filtering ? true : branches[key] ?? defaults[key] ?? false;

  const storageKey = persist ? `fkc-sidebar:${persist}` : null;
  const branchesKey = storageKey ? `${storageKey}:open` : null;
  // Session copy of the open branches and the scroll position, so a reload keeps both.
  const sessionKey = storageKey ? `${storageKey}:session` : null;

  const setBranch = useCallback(
    (key: string, value: boolean) => {
      const next = { ...branchesRef.current, [key]: value };
      branchesRef.current = next;
      setBranches(next);
      if (branchesKey && !isControlled) {
        try {
          window.localStorage.setItem(branchesKey, JSON.stringify(next));
        } catch {
          // Storage is optional.
        }
      }
      if (sessionKey && !isControlled) {
        writeSession(sessionKey, { ...readStored('sessionStorage', sessionKey), open: next });
      }
    },
    [branchesKey, sessionKey, isControlled]
  );

  // The element that scrolls: the tree in a sticky sidebar, otherwise the root.
  const scroller = () =>
    rootRef.current?.querySelector<HTMLElement>(':scope > .fkc-sidebar__nav') ?? rootRef.current;

  // These four effects run before paint: a later scroll would move a link under the pointer.
  // Applied on the render after the restored branches, so a taller tree does not clamp it.
  // Declared before the restore effect so that it skips the mount commit.
  useIsomorphicLayoutEffect(() => {
    const target = scroller();
    if (!target || pendingScroll.current === null) return;
    target.scrollTop = pendingScroll.current;
    pendingScroll.current = null;
    revealedFor.current = null;
  });

  // Restore after mount (keeps SSR and the first client render identical). The collapsed
  // value stays a plain boolean string for backwards compatibility with existing consumers.
  useIsomorphicLayoutEffect(() => {
    if (!storageKey || isControlled) return;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === 'true' || stored === 'false') setInnerCollapsed(stored === 'true');
    } catch {
      // Storage is optional.
    }
    const session = readStored('sessionStorage', sessionKey);
    const savedOpen = (session?.open ?? readStored('localStorage', branchesKey)) as
      | Record<string, boolean>
      | null;
    if (savedOpen) setBranches((prev) => ({ ...savedOpen, ...prev }));
    // A reader who scrolled the server-rendered tree before hydration keeps their position.
    if (typeof session?.scroll === 'number' && !scroller()?.scrollTop) pendingScroll.current = session.scroll;
  }, [storageKey, branchesKey, sessionKey, isControlled]);

  const saveScroll = (top: number) => {
    if (sessionKey) writeSession(sessionKey, { ...readStored('sessionStorage', sessionKey), scroll: top });
  };

  const onRootScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    onScroll?.(event);
    if (event.target === event.currentTarget) saveScroll(event.currentTarget.scrollTop);
  };

  // An active item is always reachable, even if the reader collapsed its branches earlier.
  useIsomorphicLayoutEffect(() => {
    if (activeKeys.length === 0) return;
    setBranches((prev) => {
      let next = prev;
      for (const key of activeKeys) {
        if (next[key] !== true) {
          if (next === prev) next = { ...prev };
          next[key] = true;
        }
      }
      return next;
    });
    // activeKey is the stable fingerprint of activeKeys.
  }, [activeKey]);

  // A string `filter` seeds (and can update) the query; typing still works locally.
  useEffect(() => {
    if (typeof filter === 'string') setQuery(filter);
  }, [filter]);

  const changeFilter = (value: string) => {
    setQuery(value);
    onFilterChange?.(value);
  };

  // `block: 'nearest'` moves the active item only when it is outside its visible part.
  const revealActive = useCallback(() => {
    const activeElement = rootRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    activeElement?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, []);

  // Once per active item: opening another branch, or scrolling before hydration, must not pull the
  // tree back under the pointer. `branches` is a dependency because the item may still be hidden.
  useIsomorphicLayoutEffect(() => {
    if (filtering) {
      revealedFor.current = null;
      return;
    }
    const target = `${activeHref ?? ''}|${activeKey}`;
    if (!revealStarted.current) {
      revealStarted.current = true;
      if (scroller()?.scrollTop) revealedFor.current = target;
    }
    if (revealedFor.current === target) return;
    revealActive();
    if (activeKeys.every(isBranchOpen)) revealedFor.current = target;
    // activeKey is the stable fingerprint of activeKeys; isBranchOpen reads `branches`.
  }, [activeHref, activeKey, branches, filtering, revealActive]);

  // A breakpoint can turn the tree into a drawer independently of the CSS 48rem rule.
  useEffect(() => {
    if (!drawerBelow) {
      setBelowBreakpoint(false);
      return;
    }
    const queryText =
      typeof drawerBelow === 'number'
        ? `(max-width: ${drawerBelow}px)`
        : String(drawerBelow).trim().startsWith('(')
          ? String(drawerBelow)
          : `(max-width: ${drawerBelow})`;
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(queryText);
    const sync = () => setBelowBreakpoint(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, [drawerBelow]);

  const setCollapsed = (next: boolean) => {
    if (!canCollapse) return;
    if (!isControlled) setInnerCollapsed(next);
    if (storageKey && !isControlled) {
      try {
        window.localStorage.setItem(storageKey, String(next));
      } catch {
        // Storage is optional.
      }
    }
    onCollapsedChange?.(next);
  };

  const toggleCollapsed = () => setCollapsed(!isCollapsed);

  const engine = useShortcutEngine();
  const toggleOff = !shortcut || !canCollapse || shortcuts?.toggle === false;
  useComponentShortcuts(
    'Sidebar',
    { toggle: { keys: 'Mod+\\', scope: 'global', handler: () => setCollapsed(!isCollapsed) } },
    toggleOff ? { ...shortcuts, toggle: false } : shortcuts
  );

  useEffect(() => {
    if (toggleOff || engine) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key !== '\\') return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      setCollapsed(!isCollapsed);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- setCollapsed only reads isControlled and onCollapsedChange
  }, [toggleOff, engine, isCollapsed, isControlled, onCollapsedChange]);

  const toggleBranch = (key: string, open: boolean) => (event: ReactMouseEvent<HTMLElement>) => {
    event.preventDefault();
    setBranch(key, !open);
  };
  const syncBranch = (key: string) => (event: { currentTarget: HTMLElement }) => {
    setBranch(key, (event.currentTarget as HTMLDetailsElement).open);
  };

  const renderItem = (item: SidebarItem, key: string, onNavigate?: () => void): ReactNode => {
    const children = itemChildren(item);
    const active = itemIsActive(item);
    const disabled = Boolean(item.disabled);
    const content = (
      <>
        {item.icon ? (
          <span className="fkc-sidebar__icon" aria-hidden="true">
            {item.icon}
          </span>
        ) : isCollapsed ? (
          <span className="fkc-sidebar__initial" aria-hidden="true">
            {initialOf(item.label, item.id)}
          </span>
        ) : null}
        <span className="fkc-sidebar__label">{highlight(item.label, needle)}</span>
        {item.badge != null ? <span className="fkc-sidebar__badge">{item.badge}</span> : null}
      </>
    );
    const titleAttr = isCollapsed && typeof item.label === 'string' ? item.label : undefined;

    if (children.length > 0) {
      const open = isBranchOpen(key);
      return (
        <details
          className="fkc-sidebar__disclosure"
          data-fkc-sidebar-key={key}
          open={open}
        >
          <summary
            className="fkc-sidebar__link fkc-sidebar__summary"
            aria-expanded={open}
            aria-disabled={disabled ? 'true' : undefined}
            title={titleAttr}
            onClick={disabled ? undefined : toggleBranch(key, open)}
            onToggle={syncBranch(key)}
          >
            {content}
            <span className="fkc-sidebar__chevron" aria-hidden="true">
              <Icon name="chevron-right" size="sm" directional />
            </span>
          </summary>
          <ul className="fkc-sidebar__list fkc-sidebar__sublist">
            {children.map((child, index) => (
              <li key={child.id || index}>
                {renderItem(child, itemKey(child, key, index), onNavigate)}
              </li>
            ))}
          </ul>
        </details>
      );
    }

    if (item.href && !disabled) {
      return (
        <SafeLink
          as={LinkTag}
          className="fkc-sidebar__link"
          href={item.href}
          aria-current={active ? 'page' : undefined}
          title={titleAttr}
          onClick={onNavigate}
        >
          {content}
        </SafeLink>
      );
    }
    return (
      <button
        type="button"
        className="fkc-sidebar__link"
        aria-current={active ? 'page' : undefined}
        aria-disabled={disabled ? 'true' : undefined}
        disabled={disabled}
        title={titleAttr}
        onClick={() => {
          if (disabled) return;
          item.onSelect?.();
          onNavigate?.();
        }}
      >
        {content}
      </button>
    );
  };

  const renderGroup = (
    group: SidebarGroup,
    index: number,
    id: string,
    onNavigate?: () => void
  ): ReactNode => {
    const key = groupKey(group, index);
    const collapsible =
      group.collapsible !== false && collapsibleGroups !== false && Boolean(group.label);
    const labelId = `${id}-${group.id || index}`;
    const count = group.count ?? countItems(group.items);
    const withCount = group.showCount ?? showCount;
    const labelled = (
      <>
        {highlight(group.label, needle)}
        {withCount ? (
          <span className="fkc-sidebar__count" aria-label={formatCount(countTemplate, count)}>
            {count}
          </span>
        ) : null}
      </>
    );
    const list = (
      <ul className="fkc-sidebar__list" aria-labelledby={group.label ? labelId : undefined}>
        {group.items.map((item, itemIndex) => (
          <li key={item.id || itemIndex}>
            {renderItem(item, itemKey(item, key, itemIndex), onNavigate)}
          </li>
        ))}
      </ul>
    );

    if (!collapsible) {
      return (
        <div key={group.id} className="fkc-sidebar__group">
          {group.label ? (
            <p className="fkc-sidebar__group-label" id={labelId}>
              {labelled}
            </p>
          ) : null}
          {list}
        </div>
      );
    }

    const open = isBranchOpen(key);
    return (
      <div key={group.id} className="fkc-sidebar__group">
        <details className="fkc-sidebar__group-disclosure" data-fkc-sidebar-key={key} open={open}>
          <summary
            className="fkc-sidebar__group-summary"
            aria-expanded={open}
            onClick={toggleBranch(key, open)}
            onToggle={syncBranch(key)}
          >
            <span className="fkc-sidebar__group-label" id={labelId}>
              {labelled}
            </span>
            <span className="fkc-sidebar__chevron" aria-hidden="true">
              <Icon name="chevron-right" size="sm" directional />
            </span>
          </summary>
          {list}
        </details>
      </div>
    );
  };

  const focusOwnerSummary = (node: HTMLElement, own: boolean, nodes: HTMLElement[]) => {
    const owner = own
      ? node.closest('details')
      : node.closest('details')?.parentElement?.closest('details');
    const summary = owner
      ? (Array.from(owner.children).find((child) => child.tagName === 'SUMMARY') as
          | HTMLElement
          | undefined)
      : undefined;
    if (summary && nodes.includes(summary)) summary.focus();
  };

  const onNavKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const nav = event.currentTarget;
    const nodes = Array.from(
      nav.querySelectorAll<HTMLElement>('summary.fkc-sidebar__summary, a.fkc-sidebar__link, button.fkc-sidebar__link')
    ).filter(
      (node) =>
        !node.hasAttribute('disabled') &&
        node.getAttribute('aria-disabled') !== 'true' &&
        (node.tagName === 'SUMMARY' || !node.closest('details:not([open])'))
    );
    if (nodes.length === 0) return;
    const focused = (target.closest<HTMLElement>('a, button, summary') ?? target) as HTMLElement;
    const index = nodes.indexOf(focused);
    const focus = (node?: HTMLElement) => {
      if (!node) return;
      event.preventDefault();
      node.focus();
    };

    switch (event.key) {
      case 'ArrowDown':
        focus(nodes[(index + 1) % nodes.length]);
        return;
      case 'ArrowUp':
        focus(nodes[(index - 1 + nodes.length) % nodes.length]);
        return;
      case 'Home':
        focus(nodes[0]);
        return;
      case 'End':
        focus(nodes[nodes.length - 1]);
        return;
      case 'ArrowRight': {
        if (focused.tagName !== 'SUMMARY') return;
        const details = focused.closest('details');
        const key = details?.getAttribute('data-fkc-sidebar-key');
        if (details && key && !details.open) {
          event.preventDefault();
          setBranch(key, true);
        } else {
          focus(nodes[index + 1]);
        }
        return;
      }
      case 'ArrowLeft': {
        event.preventDefault();
        if (focused.tagName === 'SUMMARY') {
          const details = focused.closest('details');
          const key = details?.getAttribute('data-fkc-sidebar-key');
          if (details?.open && key) setBranch(key, false);
          else focusOwnerSummary(focused, false, nodes);
        } else {
          focusOwnerSummary(focused, true, nodes);
        }
        return;
      }
      default:
        break;
    }

    if (event.key.length === 1 && /\S/.test(event.key)) {
      const now = Date.now();
      const buffer =
        now - typeahead.current.at < 600 ? typeahead.current.text + event.key : event.key;
      typeahead.current = { text: buffer, at: now };
      const lower = buffer.toLocaleLowerCase();
      const matches = (node: HTMLElement) =>
        (node.textContent ?? '').trim().toLocaleLowerCase().startsWith(lower);
      const match =
        nodes.find((node, position) => position > index && matches(node)) ??
        nodes.find(matches);
      if (match) {
        event.preventDefault();
        match.focus();
      }
    }
  };

  const renderNav = (id: string, onNavigate?: () => void) => (
    <nav
      id={id}
      className={part('nav').className}
      style={part('nav').style}
      aria-label={label}
      onKeyDown={onNavKeyDown}
      onScroll={id === navId ? (event) => saveScroll(event.currentTarget.scrollTop) : undefined}
    >
      {!hasVisibleItems(visibleEntries) ? (
        <p className={part('empty').className} style={part('empty').style} role="status">
          {emptyText}
        </p>
      ) : (
        visibleEntries.map((entry, index) => {
          if (isSection(entry)) {
            return (
              <div key={entry.id || index} className="fkc-sidebar__section">
                <p className="fkc-sidebar__section-label">{highlight(entry.label, needle)}</p>
              </div>
            );
          }
          if (isSeparator(entry)) {
            return <hr key={entry.id || index} className="fkc-sidebar__separator" />;
          }
          return renderGroup(entry, index, id, onNavigate);
        })
      )}
    </nav>
  );

  const root = part('root', { style: colorStyle('sidebar', color, background) });

  return (
    <div
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      data-fkc-variant={variant}
      data-fkc-collapsed={isCollapsed ? '' : undefined}
      data-fkc-sticky={sticky ? '' : undefined}
      data-fkc-drawer={belowBreakpoint ? '' : undefined}
      onScroll={onRootScroll}
    >
      {title || canCollapse ? (
        <div className={part('header').className} style={part('header').style}>
          {title ? (
            <span className={part('title').className} style={part('title').style}>{title}</span>
          ) : null}
          {canCollapse ? (
            <button
              type="button"
              className={part('toggle').className}
              style={part('toggle').style}
              aria-expanded={!isCollapsed}
              aria-controls={navId}
              aria-label={toggle}
              onClick={toggleCollapsed}
            >
              <Icon name={isCollapsed ? 'chevron-right' : 'chevron-left'} size="sm" directional />
            </button>
          ) : null}
        </div>
      ) : null}
      {filter ? (
        <div className="fkc-sidebar__filter-wrap">
          <Icon name="search" size="sm" className="fkc-sidebar__filter-icon" />
          <input
            type="search"
            className={part('filter').className}
            style={part('filter').style}
            aria-label={filterName}
            placeholder={filterPlaceholder ?? filterName}
            value={query}
            onChange={(event) => changeFilter(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') changeFilter('');
            }}
          />
        </div>
      ) : null}
      {entries.length > 0 ? renderNav(navId) : null}
      {footer ? <div className={part('footer').className} style={part('footer').style}>{footer}</div> : null}
      {entries.length > 0 ? (
        <>
          <button
            type="button"
            className="fkc-sidebar__mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? mobileNavId : undefined}
            onClick={() => setMobileOpen(true)}
          >
            <Icon name="menu" size="sm" />
            {menu}
          </button>
          <Drawer
            open={mobileOpen}
            onOpenChange={setMobileOpen}
            title={label}
            side="start"
            size="sm"
          >
            {renderNav(mobileNavId, () => setMobileOpen(false))}
          </Drawer>
        </>
      ) : null}
    </div>
  );
});

export const Sidebar = Object.assign(SidebarBase, {
  Group: SidebarGroupPart,
  Item: SidebarItemPart,
  Section: SidebarSectionPart,
  Separator: SidebarSeparatorPart
});

Sidebar.displayName = 'Sidebar';
