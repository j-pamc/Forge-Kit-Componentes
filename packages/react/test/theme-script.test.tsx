/**
 * Spec tests — pre-paint theme script.
 *
 * The script is asserted as content (server-safe, deterministic) and rendered
 * through react-dom/server to prove it works without a DOM.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeScript, themeInitScript } from '../src/theme-script';

describe('T2.4 — theme init script', () => {
  it('reads the default cookie, resolves system and writes data-mode', () => {
    const script = themeInitScript();
    expect(script).toContain('fkc-mode');
    expect(script).toContain('data-mode');
    expect(script).toContain('prefers-color-scheme: dark');
    expect(script).toContain("v==='system'");
    expect(script).not.toContain('document.write');
  });

  it('is deterministic for the same options', () => {
    expect(themeInitScript({ cookieName: 'mode', attribute: 'data-theme', defaultMode: 'light' })).toBe(
      themeInitScript({ cookieName: 'mode', attribute: 'data-theme', defaultMode: 'light' })
    );
  });

  it('honours custom cookie, attribute and default', () => {
    const script = themeInitScript({ cookieName: 'mode', attribute: 'data-theme', defaultMode: 'dark' });
    expect(script).toContain('mode=([^;]*)');
    expect(script).toContain("'data-theme'");
    expect(script).toContain(":'dark'");
  });

  it('fails closed on names that would break out of the script', () => {
    expect(() => themeInitScript({ cookieName: "x');alert(1);//" })).toThrow(/invalid cookie/);
    expect(() => themeInitScript({ attribute: 'onload=alert(1)' })).toThrow(/invalid attribute/);
  });

  it('renders a script with a CSP nonce on the server', () => {
    const html = renderToStaticMarkup(<ThemeScript nonce="abc123" />);
    expect(html).toContain('<script nonce="abc123">');
    expect(html).toContain('fkc-mode');
    expect(html).toContain('data-mode');
  });
});

describe('T2.4 — theme script execution', () => {
  beforeEach(() => {
    document.cookie = 'fkc-mode=; max-age=0; path=/';
    document.documentElement.removeAttribute('data-mode');
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: false }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('applies a valid stored mode before paint', () => {
    document.cookie = 'fkc-mode=dark; path=/';
    new Function(themeInitScript())();
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });

  it('resolves system and ignores an invalid stored value', () => {
    document.cookie = 'fkc-mode=banana; path=/';
    new Function(themeInitScript())();
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');

    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    new Function(themeInitScript())();
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });

  it('honours an explicit default when the stored value is invalid', () => {
    document.cookie = 'fkc-mode=banana; path=/';
    new Function(themeInitScript({ defaultMode: 'dark' }))();
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
  });
});

describe('ThemeScript — audit fixes', () => {
  it('a malformed percent-encoded cookie still writes the default attribute', () => {
    document.cookie = 'fkc-mode=%E0%A4%A; path=/';
    document.documentElement.removeAttribute('data-mode');
    // eslint-disable-next-line no-new-func
    new Function(themeInitScript({ defaultMode: 'dark' }))();
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    document.cookie = 'fkc-mode=; path=/; max-age=0';
  });
});
