'use client';

import type { ElementType } from 'react';
import { Breadcrumb, type BreadcrumbRoute } from './Breadcrumb';

export type { BreadcrumbRoute } from './Breadcrumb';

export interface AutoBreadcrumbProps {
  pathname: string;
  routes?: BreadcrumbRoute[];
  root?: { label: string; href?: string };
  linkComponent?: ElementType;
  maxItems?: number;
  label?: string;
  className?: string;
}

function isRootRoute(path: string): boolean {
  return !path.split(/[?#]/)[0]!.replace(/\/+/g, '/').replace(/\/+$/, '');
}

/**
 * @deprecated Build the trail with `<Breadcrumb pathname="…" routes={…} />` instead; this
 * wrapper only forwards to Breadcrumb and will be removed in the next major version.
 */
export function AutoBreadcrumb({
  pathname,
  routes = [],
  root,
  linkComponent,
  maxItems,
  label,
  className
}: AutoBreadcrumbProps) {
  const rootRoute: BreadcrumbRoute | undefined = root
    ? {
        path: '/',
        label: root.label,
        href: root.href ?? routes.find((route) => isRootRoute(route.path))?.href
      }
    : undefined;

  // `root` used to override a `/` route, so replace it in the array (explicit homeLabel wins labels);
  // Breadcrumb keeps the same normalisation, humanisation and route matching.
  return (
    <Breadcrumb
      pathname={pathname}
      routes={
        rootRoute
          ? [rootRoute, ...routes.filter((route) => !isRootRoute(route.path))]
          : routes
      }
      homeLabel={root?.label}
      maxItems={maxItems}
      label={label}
      linkComponent={linkComponent}
      className={className}
    />
  );
}

AutoBreadcrumb.displayName = 'AutoBreadcrumb';
