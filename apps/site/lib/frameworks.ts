/**
 * Framework ("system") selector of the site (ADR-0009).
 *
 * Only React is published. Angular and Blazor are listed with their honest state, and choosing one never
 * changes the code shown: it only adds a notice, so a visitor is never told something exists that does not.
 */

export const frameworks = ['react', 'angular', 'blazor'] as const;
export type Framework = (typeof frameworks)[number];

export const defaultFramework: Framework = 'react';

/** Query parameter and cookie that carry the choice. */
export const frameworkParam = 'fw';
export const frameworkCookie = 'fkc-fw';

export type FrameworkStatus = 'stable' | 'building';

export const frameworkStatus: Record<Framework, FrameworkStatus> = {
  react: 'stable',
  angular: 'building',
  blazor: 'building'
};

export const frameworkLabels: Record<Framework, string> = {
  react: 'React',
  angular: 'Angular',
  blazor: 'Blazor'
};

export function isFramework(value: unknown): value is Framework {
  return typeof value === 'string' && (frameworks as readonly string[]).includes(value);
}

/** The framework named by a query string ("?fw=angular"), or `undefined` when absent or unknown. */
export function frameworkFromSearch(search: string): Framework | undefined {
  const value = new URLSearchParams(search).get(frameworkParam);
  return isFramework(value) ? value : undefined;
}

/** The framework named by a cookie header, or `undefined`. */
export function frameworkFromCookie(cookie: string): Framework | undefined {
  const match = new RegExp(`(?:^|; )${frameworkCookie}=([^;]*)`).exec(cookie);
  return match && isFramework(match[1]) ? match[1] : undefined;
}

/** The query string with `fw` set (React, the default, removes it so the URL stays clean). */
export function searchWithFramework(search: string, framework: Framework): string {
  const params = new URLSearchParams(search);
  if (framework === defaultFramework) params.delete(frameworkParam);
  else params.set(frameworkParam, framework);
  const text = params.toString();
  return text ? `?${text}` : '';
}
