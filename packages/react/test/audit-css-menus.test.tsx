/**
 * Style contracts added by the component review (reduced motion, forced colors, wrapping, tokens).
 * They read the CSS source, as the neighbouring style tests do.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const css = (name: string) =>
  readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', `${name}.css`), 'utf8');

describe('Menu — styles', () => {
  it('stops transitions under reduced motion and keeps the active row visible in forced colors', () => {
    const source = css('menu');
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
    expect(source).toContain('@media (forced-colors: active)');
    expect(source).toContain('.fkc-menu__item[data-fkc-state="active"]');
  });
});

describe('Menubar — styles', () => {
  it('stops transitions under reduced motion and marks the open menu in forced colors', () => {
    const source = css('menubar');
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
    expect(source).toMatch(/forced-colors: active[\s\S]*\.fkc-menubar__item\[aria-expanded="true"\]/);
  });
});

describe('MultiSelect — styles', () => {
  it('stops the field transition under reduced motion and keeps focus visible in forced colors', () => {
    const source = css('multi-select');
    expect(source).toContain('@media (prefers-reduced-motion: reduce)');
    expect(source).toContain('@media (forced-colors: active)');
  });
});

describe('Nav — styles', () => {
  it('keeps focus and the current page visible in forced colors', () => {
    const source = css('nav');
    expect(source).toContain('@media (forced-colors: active)');
    expect(source).toContain('.fkc-nav__link:focus-visible');
  });
});

describe('Navbar — styles', () => {
  it('gives the disclosure summary a focus ring and a boundary in forced colors', () => {
    const source = css('navbar');
    expect(source).toContain('.fkc-navbar summary:focus-visible');
    expect(source).toContain('@media (forced-colors: active)');
  });
});

describe('NotificationCenter — styles', () => {
  it('wraps long times and marks unread items in forced colors', () => {
    const source = css('notification-center');
    expect(source).toMatch(/\.fkc-notification-center__time \{[^}]*overflow-wrap: anywhere/);
    expect(source).toContain('@media (forced-colors: active)');
  });
});
