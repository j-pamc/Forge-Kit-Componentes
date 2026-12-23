'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ElementType,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useContainerWidth } from './Nav/use-container-width';
import { SafeLink } from './shared/safe-link';
import { colorStyle } from './color-props';

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
}

/** A route label and, when it differs from the cumulative path, its href. */
export interface BreadcrumbRoute {
  path: string;
  label: string;
  href?: string;
}

/** Label map value: the label alone, or a label with its own href. */
export type BreadcrumbRouteValue = string | { label: string; href?: string };

/**
 * Route labels for pathname mode: explicit routes, a map keyed by path or segment,
 * or a resolver called with the cumulative path and the raw segment.
 */
export type BreadcrumbRoutes =
  | BreadcrumbRoute[]
  | Record<string, BreadcrumbRouteValue>
  | ((path: string, segment: string, index: number) => BreadcrumbRouteValue | undefined);

interface BreadcrumbPathnameOptions {
  pathname: string;
  routes?: BreadcrumbRoutes;
  /** Explicit first-crumb label; wins over a route for `/`. */
  homeLabel?: string;
  /** Registry default for the first crumb when no explicit label or `/` route exists. */
  defaultHomeLabel: string;
}

function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0]!.replace(/\/+/g, '/').replace(/\/+$/, '');
  return clean || '/';
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    // Repair invalid escapes so a malformed segment never renders a percent escape.
    const repaired = segment.replace(/%(?![0-9A-Fa-f]{2})/g, ' ');
    try {
      return decodeURIComponent(repaired);
    } catch {
      return repaired.replace(/%[0-9A-Fa-f]{2}/g, '');
    }
  }
}

function humanize(segment: string): string {
  return decodeSegment(segment)
    .replace(/[-_]+/g, ' ')
    .replace(
      /(^|[^\p{L}\p{N}])(\p{L})/gu,
      (_match, prefix: string, letter: string) => prefix + letter.toUpperCase()
    );
}

function asRouteValue(value: BreadcrumbRouteValue | undefined): BreadcrumbRouteValue | undefined {
  if (typeof value === 'string') return value;
  return value && typeof value === 'object' && typeof value.label === 'string' ? value : undefined;
}

function findRoute(
  routes: BreadcrumbRoutes | undefined,
  path: string,
  segment: string,
  index: number
): BreadcrumbRouteValue | undefined {
  if (!routes) return undefined;
  if (Array.isArray(routes)) {
    const route = routes.find((entry) => normalizePath(entry.path) === normalizePath(path));
    return route ? { label: route.label, href: route.href } : undefined;
  }
  if (typeof routes === 'function') {
    // Path-first is the documented order; the segment-first retry keeps one-argument
    // resolvers written against the label-map shape working too.
    const byPath = asRouteValue(routes(path, segment, index));
    if (byPath !== undefined || path === segment) return byPath;
    return asRouteValue(routes(segment, path, index));
  }
  const byPath = routes[path] ?? routes[normalizePath(path)];
  if (byPath !== undefined) return asRouteValue(byPath);
  const bySegment = routes[segment] ?? routes[decodeSegment(segment)];
  return asRouteValue(bySegment);
}

/** Builds the Breadcrumb trail from a pathname (the behaviour AutoBreadcrumb used). */
function itemsFromPathname({
  pathname,
  routes,
  homeLabel,
  defaultHomeLabel
}: BreadcrumbPathnameOptions): BreadcrumbItem[] {
  const path = normalizePath(pathname);
  const rootRoute = findRoute(routes, '/', '', -1);
  const rootLabel =
    homeLabel ??
    (rootRoute !== undefined ? (typeof rootRoute === 'string' ? rootRoute : rootRoute.label) : undefined) ??
    defaultHomeLabel;
  const rootHref = rootRoute !== undefined && typeof rootRoute !== 'string' ? rootRoute.href : undefined;
  const segments = path === '/' ? [] : path.slice(1).split('/');
  const items: BreadcrumbItem[] = [{ label: rootLabel, href: rootHref ?? '/' }];

  segments.forEach((segment, index) => {
    const cumulative = `/${segments.slice(0, index + 1).join('/')}`;
    const route = findRoute(routes, cumulative, segment, index);
    const label =
      route === undefined ? humanize(segment) : typeof route === 'string' ? route : route.label;
    const href =
      route !== undefined && typeof route !== 'string' && route.href !== undefined
        ? route.href
        : cumulative;
    items.push({ label, href });
  });

  return items;
}

export type BreadcrumbPart =
  | 'list'
  | 'item'
  | 'link'
  | 'label'
  | 'text'
  | 'separator'
  | 'expand'
  | 'expand-label'
  | 'parent-icon';
type BreadcrumbPartsProps = PartsProps<BreadcrumbPart>;

/**
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root `<nav>` receives `className`/`style` and every other DOM prop
 * (`id`, `aria-*`, `data-*`, …); each part accepts `classNames.<part>` and `styles.<part>`.
 */
export interface BreadcrumbProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    BreadcrumbPartsProps {
  /** Explicit trail: `{ label, href? }`. Provide either this or `pathname`. */
  items?: BreadcrumbItem[];
  /** Current path; the trail is built from it exactly like AutoBreadcrumb. */
  pathname?: string;
  /** Route labels for `pathname`: explicit routes, a label map, or a resolver function. */
  routes?: BreadcrumbRoutes;
  /** First-crumb label in pathname mode; defaults to `breadcrumb.home`. */
  homeLabel?: string;
  /** Collapse when there are more items than this (0 = never). */
  maxItems?: number;
  /** Node drawn between items; defaults to a directional chevron icon. */
  separator?: ReactNode;
  /** Overrides breadcrumb.label. */
  label?: string;
  /** Host router link component (for example Next.js Link); defaults to `<a>`. */
  linkComponent?: ElementType;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_LABELS = messagesFor('breadcrumb');
/** Below this container width (28rem) the middle crumbs move into the ellipsis menu. */
const COMPACT_PX = 28 * 16;

/** APG breadcrumb (spec/components/Breadcrumb.md): nav + aria-current + collapse. */
export function Breadcrumb(inputProps: BreadcrumbProps) {
  const props = useDefaults('Breadcrumb', inputProps);
  const part = useParts<BreadcrumbPart>('breadcrumb', props);
  const {
    items,
    pathname,
    routes,
    homeLabel,
    maxItems = 4,
    separator = <Icon name="chevron-right" size="sm" directional />,
    label,
    linkComponent,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    color: _color,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const [expanded, setExpanded] = useState(false);
  const [compactOpen, setCompactOpen] = useState(false);
  const compactMenuId = useId();
  const expandRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [observeRoot, containerWidth] = useContainerWidth<HTMLElement>();
  const LinkTag: ElementType = linkComponent ?? 'a';
  const navLabel =
    label ?? rest['aria-label'] ?? ctxTexts?.['breadcrumb.label'] ?? DEFAULT_LABELS.label;
  const expandLabel = ctxTexts?.['breadcrumb.expand'] ?? DEFAULT_LABELS.expand;
  const collapseLabel = ctxTexts?.['breadcrumb.collapse'] ?? DEFAULT_LABELS.collapse;
  const moreLabel = ctxTexts?.['breadcrumb.more'] ?? DEFAULT_LABELS.more;
  const trail =
    items ??
    itemsFromPathname({
      pathname: pathname ?? '/',
      routes,
      homeLabel,
      defaultHomeLabel: ctxTexts?.['breadcrumb.home'] ?? DEFAULT_LABELS.home
    });

  const canCollapse = maxItems > 0 && trail.length > maxItems;
  // Any change to the trail (its length, or whether it can collapse) starts it collapsed
  // again, so an expansion never outlives the trail it was opened on (rule 3).
  const [previousTrail, setPreviousTrail] = useState({ length: trail.length, canCollapse });
  useEffect(() => {
    if (previousTrail.length !== trail.length || previousTrail.canCollapse !== canCollapse) {
      setPreviousTrail({ length: trail.length, canCollapse });
      setExpanded(false);
    }
  }, [trail.length, canCollapse, previousTrail]);
  const collapsed = canCollapse && !expanded;
  // Automatic breadcrumb (A22): the expand control stays after the first item —
  // collapsed shows the last two of the remaining trail, expanded shows everything
  // (rule 3); the first item is never repeated.
  const tail = collapsed ? trail.slice(Math.max(1, trail.length - 2)) : trail.slice(1);
  const visible: Array<BreadcrumbItem | 'expand'> = canCollapse
    ? [trail[0]!, 'expand', ...tail]
    : [...trail];
  // Narrow containers keep only the first and last crumbs; the middle lives in a menu.
  const compact = containerWidth < COMPACT_PX && containerWidth > 0 && trail.length > 2;
  const compactHidden = compact ? trail.slice(1, -1) : [];
  const compactVisible: Array<BreadcrumbItem | 'expand'> = compact
    ? [trail[0]!, 'expand', trail[trail.length - 1]!]
    : visible;

  useEffect(() => {
    if (!compactOpen) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setCompactOpen(false);
      expandRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [compactOpen]);

  const trailEntries = compact ? compactVisible : visible;
  const parentIndex = trailEntries.length - 2;

  const root = part('root', { style: colorStyle('breadcrumb', props.color, undefined) });
  const list = part('list');
  const item = part('item');
  const link = part('link');
  const labelPart = part('label');
  const text = part('text');
  const separatorPart = part('separator');
  const expand = part('expand');
  const expandLabelPart = part('expand-label');
  const parentIcon = part('parent-icon');

  return (
    <nav
      {...rest}
      ref={observeRoot}
      className={root.className}
      style={root.style}
      aria-label={navLabel}
      data-fkc-collapsed={collapsed || compact ? '' : undefined}
      data-fkc-expanded={canCollapse && expanded ? '' : undefined}
      data-fkc-narrow={compact ? '' : undefined}
    >
      <ol className={list.className} style={list.style}>
        {trailEntries.map((entry, index) => {
          const isLast = index === trailEntries.length - 1;
          const isParent = index === parentIndex;
          const mobileVisible = isParent || (trailEntries.length === 1 && isLast);
          const title = entry !== 'expand' && typeof entry.label === 'string' ? entry.label : undefined;
          const content = entry === 'expand' ? null : (
            <>
              {isParent ? (
                <Icon
                  name="chevron-left"
                  size="sm"
                  directional
                  className={parentIcon.className}
                  style={parentIcon.style}
                />
              ) : null}
              <span className={labelPart.className} style={labelPart.style}>
                {entry.label}
              </span>
            </>
          );
          return (
            <li
              className={item.className}
              style={item.style}
              key={entry === 'expand' ? 'expand' : `item-${index}`}
              data-fkc-parent={isParent ? '' : undefined}
              data-fkc-mobile={mobileVisible ? '' : undefined}
            >
              {entry === 'expand' ? (
                <button
                  ref={compact ? expandRef : undefined}
                  type="button"
                  className={expand.className}
                  style={expand.style}
                  aria-expanded={compact ? compactOpen : expanded}
                  aria-haspopup={compact ? 'menu' : undefined}
                  aria-controls={compact && compactOpen ? compactMenuId : undefined}
                  aria-label={
                    compact
                      ? compactOpen
                        ? collapseLabel
                        : moreLabel
                      : expanded
                        ? collapseLabel
                        : expandLabel
                  }
                  title={
                    compact
                      ? compactOpen
                        ? collapseLabel
                        : moreLabel
                      : expanded
                        ? collapseLabel
                        : expandLabel
                  }
                  onClick={() =>
                    compact ? setCompactOpen((was) => !was) : setExpanded((was) => !was)
                  }
                >
                  <span className={expandLabelPart.className} style={expandLabelPart.style} aria-hidden="true">
                    …
                  </span>
                </button>
              ) : isLast ? (
                // T1297: the current page is never a link or a dead button.
                <span className={text.className} style={text.style} title={title} aria-current="page">
                  {content}
                </span>
              ) : entry.href ? (
                <SafeLink
                  as={LinkTag}
                  className={link.className}
                  style={link.style}
                  href={entry.href}
                  title={title}
                >
                  {content}
                </SafeLink>
              ) : entry.onClick ? (
                <button
                  type="button"
                  className={link.className}
                  style={link.style}
                  title={title}
                  onClick={entry.onClick}
                >
                  {content}
                </button>
              ) : (
                <span className={text.className} style={text.style} title={title}>
                  {content}
                </span>
              )}
              {isLast ? null : (
                <span className={separatorPart.className} style={separatorPart.style} aria-hidden="true">
                  {separator}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {compact && compactOpen ? (
        <div
          id={compactMenuId}
          ref={menuRef}
          className="fkc-breadcrumb__more-menu"
          role="menu"
          aria-label={moreLabel}
        >
          {compactHidden.map((entry, index) => {
            const title = typeof entry.label === 'string' ? entry.label : undefined;
            const content = (
              <span className={labelPart.className} style={labelPart.style}>
                {entry.label}
              </span>
            );
            return (
              <div
                key={entry.href ?? `crumb-${index}`}
                className="fkc-breadcrumb__more-item"
                role="none"
              >
                {entry.href ? (
                  <SafeLink
                    as={LinkTag}
                    className={link.className}
                    role="menuitem"
                    href={entry.href}
                    title={title}
                  >
                    {content}
                  </SafeLink>
                ) : entry.onClick ? (
                  <button
                    type="button"
                    className={link.className}
                    role="menuitem"
                    title={title}
                    onClick={() => {
                      setCompactOpen(false);
                      entry.onClick?.();
                    }}
                  >
                    {content}
                  </button>
                ) : (
                  <span className={text.className} role="menuitem" title={title}>
                    {content}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </nav>
  );
}

Breadcrumb.displayName = 'Breadcrumb';
