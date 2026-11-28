import type { ReactNode } from 'react';

/**
 * T2.4 — no flash of the wrong theme.
 *
 * A static export has no server to read the cookie, so the attribute must be
 * set before the first paint. This module is server-safe: it emits an inline
 * script and never touches the DOM itself.
 */

export interface ThemeScriptOptions {
  /** Cookie that stores the visitor's choice. */
  cookieName?: string;
  /** Attribute written on <html>. */
  attribute?: string;
  /** Value used when the cookie is absent. */
  defaultMode?: 'system' | 'light' | 'dark';
}

const COOKIE = /^[A-Za-z0-9_-]+$/;
const ATTRIBUTE = /^data-[a-z0-9-]+$/;
const MODES = new Set(['system', 'light', 'dark']);

function checked(options: ThemeScriptOptions = {}) {
  const cookieName = options.cookieName ?? 'fkc-mode';
  const attribute = options.attribute ?? 'data-mode';
  const defaultMode = options.defaultMode ?? 'system';
  if (!COOKIE.test(cookieName)) throw new Error(`theme: invalid cookie name "${cookieName}"`);
  if (!ATTRIBUTE.test(attribute)) throw new Error(`theme: invalid attribute "${attribute}"`);
  if (!MODES.has(defaultMode)) throw new Error(`theme: invalid default mode "${defaultMode}"`);
  return { cookieName, attribute, defaultMode };
}

/**
 * The inline script. Deterministic for the same options and safe to place in
 * <head>: it runs before the body is parsed and only writes one attribute.
 */
export function themeInitScript(options: ThemeScriptOptions = {}): string {
  const { cookieName, attribute, defaultMode } = checked(options);
  return `(function(){try{
  var m=document.cookie.match(/(?:^|; )${cookieName}=([^;]*)/);
  var v;
  try{v=m?decodeURIComponent(m[1]):'${defaultMode}';}catch(d){v='${defaultMode}';} /* a malformed cookie falls back to the default instead of skipping the attribute */
  if(v!=='light'&&v!=='dark')v='${defaultMode}';
  if(v==='system')v=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  document.documentElement.setAttribute('${attribute}',v);
}catch(e){}})();`;
}

export interface ThemeScriptProps extends ThemeScriptOptions {
  /** CSP nonce, when the app uses one. */
  nonce?: string;
}

/** Server component: renders the pre-paint script. */
export function ThemeScript({ nonce, ...options }: ThemeScriptProps): ReactNode {
  return (
    <script
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: themeInitScript(options) }}
    />
  );
}
