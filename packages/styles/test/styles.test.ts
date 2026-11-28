/**
 * Spec tests — @forgekc/styles (T2.3 layers, T2.10 base/print)
 */
import { describe, it, expect } from 'vitest';
// @ts-expect-error — ESM script with no own types
import { buildCss } from '../scripts/build.mjs';

const css = () => buildCss();

describe('T2.3 — CSS layers', () => {
  it('declares the 5 layers in spec order, before any use', () => {
    const c = css();
    const statement = '@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;';
    const idxStatement = c.indexOf(statement);
    expect(idxStatement, 'missing layer declaration').toBeGreaterThan(-1);
    expect(idxStatement).toBeLessThan(c.indexOf('@layer fkc.tokens {'));
    expect(idxStatement).toBeLessThan(c.indexOf('@layer fkc.base {'));
  });

  it('user CSS (outside layers) wins without !important — we do not use !important outside print', () => {
    const semComentarios = css().replace(/\/\*[\s\S]*?\*\//g, '');
    const printIdx = semComentarios.indexOf('@media print');
    expect(printIdx).toBeGreaterThan(-1);
    for (const m of semComentarios.matchAll(/!important/g)) {
      expect(m.index ?? -1).toBeGreaterThan(printIdx);
    }
  });

  it('no @import or external url() (zero third-party assets, D12)', () => {
    const c = css();
    expect(c).not.toMatch(/@import/);
    expect(c).not.toMatch(/url\(\s*['"]?https?:/i);
    expect(c).not.toMatch(/@font-face/);
  });
});

describe('components (Tier 3)', () => {
  it('Button: class, component tokens, attribute variants and sizes, spinner', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-button\s*\{/);
    expect(c).toContain('var(--fkc-button-bg)');
    expect(c).toContain('.fkc-button:hover');
    expect(c).toContain('.fkc-button:focus-visible');
    expect(c).toContain('[data-fkc-variant="secondary"]');
    expect(c).toContain('[data-fkc-variant="danger"]');
    expect(c).toContain('[data-fkc-size="sm"]');
    expect(c).toContain('[data-fkc-size="lg"]');
    expect(c).toContain('.fkc-button__spinner');
    expect(c).toContain('[data-fkc-loading]');
    expect(c).toContain('.fkc-button__label');
  });
  it('Badge and Avatar: classes, variants, parts and attributes in the bundle', () => {
    const c = css();
    // Badge
    expect(c).toMatch(/\.fkc-badge\s*\{/);
    for (const v of ['neutral', 'primary', 'success', 'warning', 'danger', 'info']) {
      expect(c, `missing badge variant ${v}`).toContain(`[data-fkc-variant="${v}"]`);
    }
    expect(c).toContain('.fkc-badge__dot');
    expect(c).toContain('.fkc-badge__remove');
    expect(c).toContain('.fkc-badge__label');
    // Avatar
    expect(c).toMatch(/\.fkc-avatar\s*\{/);
    expect(c).toContain('.fkc-avatar__img');
    expect(c).toContain('.fkc-avatar__fallback');
    expect(c).toContain('.fkc-avatar__status');
    expect(c).toContain('[data-fkc-shape="square"]');
    expect(c).toContain('[data-fkc-size="lg"]');
    expect(c).toContain('[data-fkc-status="online"]');
    expect(c).toContain('.fkc-avatar-group');
    expect(c).toContain('.fkc-avatar-group__overflow');
  });
  it('Input and Textarea: classes, parts, tokens and attributes in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-input\s*\{/);
    for (const part of ['wrap', 'label', 'field', 'prefix', 'suffix', 'count', 'clear', 'toggle', 'hint', 'error']) {
      expect(c, `missing .fkc-input__${part}`).toContain(`.fkc-input__${part}`);
    }
    expect(c).toContain('[data-fkc-invalid]');
    expect(c).toContain('[data-fkc-disabled]');
    expect(c).toContain('[data-fkc-size="sm"]');
    expect(c).toContain('var(--fkc-input-border-color-invalid)');
    expect(c).toContain('var(--fkc-input-placeholder-fg)');

    expect(c).toMatch(/\.fkc-textarea\s*\{/);
    for (const part of ['label', 'field', 'count', 'hint', 'error']) {
      expect(c, `missing .fkc-textarea__${part}`).toContain(`.fkc-textarea__${part}`);
    }
    expect(c).toContain('var(--fkc-textarea-border-color-invalid)');
    expect(c).toContain('.fkc-textarea--no-resize');
    expect(c).toContain('.fkc-textarea--auto');
  });
  it('Checkbox, CheckboxGroup, RadioGroup and Switch: classes, parts and tokens in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-checkbox\s*\{/);
    for (const part of ['control', 'field', 'indicator', 'label']) {
      expect(c, `missing .fkc-checkbox__${part}`).toContain(`.fkc-checkbox__${part}`);
    }
    expect(c).toContain('[data-fkc-state="indeterminate"]');
    expect(c).toContain('var(--fkc-checkbox-checked-bg)');
    expect(c).toMatch(/\.fkc-checkbox-group\s*\{/);
    expect(c).toContain('.fkc-checkbox-group__legend');
    expect(c).toContain('var(--fkc-checkbox-group-gap)');

    expect(c).toMatch(/\.fkc-radio-group\s*\{/);
    for (const part of ['legend', 'option', 'field', 'mark', 'label']) {
      expect(c, `missing .fkc-radio-group__${part}`).toContain(`.fkc-radio-group__${part}`);
    }
    expect(c).toContain('.fkc-field-error');
    expect(c).toContain('var(--fkc-radio-checked)');

    expect(c).toMatch(/\.fkc-switch\s*\{/);
    for (const part of ['field', 'thumb', 'label', 'state']) {
      expect(c, `missing .fkc-switch__${part}`).toContain(`.fkc-switch__${part}`);
    }
    expect(c).toContain('[aria-checked="true"]');
    expect(c).toContain('var(--fkc-switch-bg-on)');
  });
  it('Form, FormField and FieldGroup: classes, parts, tokens and states in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-form\s*\{/);
    expect(c).toContain('.fkc-form__summary');
    expect(c).toContain('[data-fkc-dirty]');
    expect(c).toContain('[data-fkc-invalid]');
    expect(c).toContain('var(--fkc-form-summary-bg)');
    expect(c).toMatch(/\.fkc-form-field\s*\{/);
    for (const part of ['label', 'required', 'hint', 'error']) {
      expect(c, `missing .fkc-form-field__${part}`).toContain(`.fkc-form-field__${part}`);
    }
    expect(c).toContain('var(--fkc-form-field-error-color)');
    expect(c).toMatch(/\.fkc-field-group\s*\{/);
    expect(c).toContain('.fkc-field-group__legend');
    expect(c).toContain('.fkc-field-group__error');
    expect(c).toContain('var(--fkc-field-group-gap)');
  });
  it('Popover and Tooltip: classes, parts, tokens and states in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-popover\s*\{/);
    expect(c).toContain('.fkc-popover__arrow');
    expect(c).toContain('.fkc-popover__title');
    expect(c).toContain('[data-fkc-modal]');
    expect(c).toContain('var(--fkc-popover-shadow)');
    expect(c).toMatch(/\.fkc-tooltip\s*\{/);
    expect(c).toContain('var(--fkc-tooltip-bg)');
    expect(c).toContain('pointer-events: auto');
  });

  it('Select: parts, tokens, states and selectors in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-select\s*\{/);
    for (const part of [
      'label',
      'trigger',
      'value',
      'caret',
      'clear',
      'list',
      'option',
      'group',
      'hint',
      'error',
      'empty'
    ]) {
      expect(c, `missing .fkc-select__${part}`).toContain(`.fkc-select__${part}`);
    }
    expect(c).toContain('var(--fkc-select-list-max-h)');
    expect(c).toContain('var(--fkc-select-placeholder-fg)');
    expect(c).toContain('[data-fkc-open]');
    expect(c).toContain('[data-fkc-state="active"]');
    expect(c).toContain('[data-fkc-state="loading"]');
    expect(c).toContain('[data-fkc-invalid]');
    expect(c).toContain('[data-fkc-size="lg"]');
  });
  it('Combobox: parts, tokens, states and selectors in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-combobox\s*\{/);
    for (const part of [
      'label',
      'wrap',
      'field',
      'clear',
      'list',
      'option',
      'mark',
      'loading',
      'hint',
      'error',
      'empty'
    ]) {
      expect(c, `missing .fkc-combobox__${part}`).toContain(`.fkc-combobox__${part}`);
    }
    expect(c).toContain('var(--fkc-combobox-max-h)');
    expect(c).toContain('[data-fkc-open]');
    expect(c).toContain('[data-fkc-state="active"]');
    expect(c).toContain('[data-fkc-state="loading"]');
    expect(c).toContain('[data-fkc-invalid]');
  });
  it('Divider, Spacer, Spinner, Skeleton and Progress: parts, tokens, selectors', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-divider\s*\{/);
    expect(c).toContain('.fkc-divider__label');
    expect(c).toContain('[data-fkc-orientation="vertical"]');
    expect(c).toContain('[data-fkc-spacing="none"]');
    expect(c).toContain('var(--fkc-divider-color)');
    expect(c).toMatch(/\.fkc-spacer\s*\{/);
    expect(c).toContain('.fkc-spacer[data-fkc-size="lg"]');
    expect(c).toMatch(/\.fkc-spinner\s*\{/);
    expect(c).toContain('.fkc-spinner__circle');
    expect(c).toContain('var(--fkc-spinner-lg)');
    expect(c).toMatch(/\.fkc-skeleton\s*\{/);
    expect(c).toContain('.fkc-skeleton__card');
    expect(c).toContain('[data-fkc-static]');
    expect(c).toMatch(/\.fkc-progress\s*\{/);
    for (const part of ['track', 'fill', 'value']) {
      expect(c, `missing .fkc-progress__${part}`).toContain(`.fkc-progress__${part}`);
    }
    expect(c).toContain('[data-fkc-state="indeterminate"]');
    expect(c).toContain('var(--fkc-progress-fg)');
  });
  it('Typography family: six roots, size/color mappings, kbd and code', () => {
    const c = css();
    for (const cls of ['fkc-text', 'fkc-heading', 'fkc-label', 'fkc-link', 'fkc-kbd', 'fkc-code']) {
      expect(c, `missing .${cls}`).toMatch(new RegExp(`\\.${cls}\\s*\\{`));
    }
    expect(c).toContain('.fkc-text[data-fkc-size="2xl"]');
    expect(c).toContain('.fkc-text[data-fkc-color="muted"]');
    expect(c).toContain('.fkc-text[data-fkc-truncate]');
    expect(c).toContain('.fkc-heading[data-fkc-size="xl"]');
    expect(c).toContain('.fkc-link[data-fkc-external]');
    expect(c).toContain('.fkc-label[data-fkc-size="sm"]');
  });
  it('Icon: root, sizes and directional flip in the bundle', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-icon\s*\{/);
    expect(c).toContain('var(--fkc-icon-sm)');
    expect(c).toContain('.fkc-icon[data-fkc-size="lg"]');
    expect(c).toContain('.fkc-icon--directional');
    expect(c).toContain('[dir="rtl"]');
  });

  it('Calendar: parts, date-picker tokens and selectable data attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-calendar\s*\{/);
    for (const part of [
      'toolbar',
      'nav',
      'month',
      'grid',
      'header',
      'columnheader',
      'row',
      'week',
      'day',
      'today'
    ]) {
      expect(c, `missing .fkc-calendar__${part}`).toContain(`.fkc-calendar__${part}`);
    }
    expect(c).toContain('--fkc-date-picker-cell-size:');
    expect(c).toContain('--fkc-date-picker-cell-radius:');
    expect(c).toContain('--fkc-date-picker-outside-color:');
    expect(c).toContain('[data-fkc-day]');
    expect(c).toContain('[data-fkc-outside]');
    expect(c).toContain('[data-fkc-today]');
    expect(c).toContain('[data-fkc-nav]');
    expect(c).toContain('.fkc-calendar__day[aria-selected="true"]');
  });

  it('DatePicker: parts, tokens and selectable data attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-date-picker\s*\{/);
    for (const part of ['wrap', 'segment', 'separator', 'toggle', 'clear']) {
      expect(c, `missing .fkc-date-picker__${part}`).toContain(`.fkc-date-picker__${part}`);
    }
    expect(c).toContain('--fkc-date-picker-bg:');
    expect(c).toContain('--fkc-date-picker-border-color:');
    expect(c).toContain('--fkc-date-picker-radius:');
    expect(c).toContain('--fkc-date-picker-segment-w:');
    expect(c).toContain('[data-fkc-part=');
    expect(c).toContain('[data-fkc-open]');
    expect(c).toContain('[data-fkc-invalid]');
    expect(c).toContain('[data-fkc-disabled]');
  });

  it('DateRangePicker: parts and data attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-date-range-picker\s*\{/);
    for (const part of ['fields', 'field', 'presets', 'preset', 'clear', 'panel']) {
      expect(c, `missing .fkc-date-range-picker__${part}`).toContain(
        `.fkc-date-range-picker__${part}`
      );
    }
    expect(c).toContain('.fkc-date-range-picker[data-fkc-invalid]');
    expect(c).toContain('.fkc-date-range-picker[data-fkc-disabled]');
    expect(c).toContain('.fkc-date-range-picker[data-fkc-inline]');
  });

  it('Dialog: parts, size/scroll/state attributes and backdrop token', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-dialog\s*\{/);
    for (const part of ['header', 'title', 'close', 'body', 'footer']) {
      expect(c, `missing .fkc-dialog__${part}`).toContain(`.fkc-dialog__${part}`);
    }
    expect(c).toContain('--fkc-dialog-max-w:');
    expect(c).toContain('--fkc-dialog-backdrop-bg:');
    expect(c).toContain('.fkc-dialog[data-fkc-size="lg"]');
    expect(c).toContain('.fkc-dialog[data-fkc-scroll=');
    expect(c).toContain('.fkc-dialog[data-fkc-state="confirming"]');
    expect(c).toContain('.fkc-dialog::backdrop');
  });

  it('AlertDialog: parts, tone and action attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-alert-dialog\s*\{/);
    for (const part of ['header', 'title', 'body', 'footer', 'action']) {
      expect(c, `missing .fkc-alert-dialog__${part}`).toContain(`.fkc-alert-dialog__${part}`);
    }
    expect(c).toContain('.fkc-alert-dialog[data-fkc-tone="danger"]');
    expect(c).toContain('[data-fkc-action="cancel"]');
    expect(c).toContain('[data-fkc-tone="danger"]');
    expect(c).toContain('.fkc-alert-dialog::backdrop');
  });

  it('Drawer: parts, side/size/state attributes and logical positioning', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-drawer\s*\{/);
    for (const part of ['header', 'title', 'close', 'body', 'separator']) {
      expect(c, `missing .fkc-drawer__${part}`).toContain(`.fkc-drawer__${part}`);
    }
    expect(c).toContain('--fkc-drawer-size:');
    expect(c).toContain('--fkc-drawer-backdrop-bg:');
    expect(c).toContain('.fkc-drawer[data-fkc-side="start"]');
    expect(c).toContain('.fkc-drawer[data-fkc-side="bottom"]');
    expect(c).toContain('.fkc-drawer[data-fkc-size="lg"]');
    expect(c).toContain('.fkc-drawer[data-fkc-state="dragging"]');
    expect(c).toContain('.fkc-drawer::backdrop');
  });

  it('Menu, DropdownMenu and ContextMenu: parts and state attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-menu\s*\{/);
    for (const part of ['item', 'label', 'shortcut', 'separator']) {
      expect(c, `missing .fkc-menu__${part}`).toContain(`.fkc-menu__${part}`);
    }
    expect(c).toContain('--fkc-menu-min-w:');
    expect(c).toContain('--fkc-menu-item-h:');
    expect(c).toContain('.fkc-menu__item[data-fkc-state="active"]');
    expect(c).toContain('.fkc-menu__item[data-fkc-variant="danger"]');
    expect(c).toContain('.fkc-menu[data-fkc-placement=');

    expect(c).toMatch(/\.fkc-dropdown-menu\s*\{/);
    expect(c).toContain('.fkc-dropdown-menu__trigger');
    expect(c).toContain('.fkc-dropdown-menu[data-fkc-open]');

    expect(c).toMatch(/\.fkc-context-menu\s*\{/);
    expect(c).toContain('.fkc-context-menu[data-fkc-open]');
    expect(c).toContain('.fkc-context-menu__anchor');
  });

  it('Alert: parts, variant attributes and tokens', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-alert\s*\{/);
    for (const part of ['icon', 'content', 'title', 'description', 'action', 'dismiss']) {
      expect(c, `missing .fkc-alert__${part}`).toContain(`.fkc-alert__${part}`);
    }
    expect(c).toContain('--fkc-alert-bg:');
    expect(c).toContain('--fkc-alert-border-color:');
    expect(c).toContain('--fkc-alert-fg:');
    for (const variant of ['info', 'success', 'warning', 'error']) {
      expect(c, `missing variant ${variant}`).toContain(`.fkc-alert[data-fkc-variant="${variant}"]`);
    }
  });

  it('Toast: parts, variant and position attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-toast\s*\{/);
    for (const part of ['icon', 'content', 'title', 'description', 'action', 'close']) {
      expect(c, `missing .fkc-toast__${part}`).toContain(`.fkc-toast__${part}`);
    }
    expect(c).toMatch(/\.fkc-toast-region\s*\{/);
    expect(c).toContain('--fkc-toast-bg:');
    expect(c).toContain('--fkc-toast-radius:');
    expect(c).toContain('--fkc-toast-max-w:');
    for (const variant of ['success', 'error', 'warning', 'info', 'loading']) {
      expect(c, `missing variant ${variant}`).toContain(
        `.fkc-toast[data-fkc-variant="${variant}"]`
      );
    }
    expect(c).toContain('.fkc-toast-region[data-fkc-position="bottom-right"]');
    expect(c).toContain('.fkc-toast-region[data-fkc-position="top-center"]');
  });

  it('Tabs, Accordion, Breadcrumb and Pagination: parts and attributes', () => {
    const c = css();
    // Tabs
    expect(c).toMatch(/\.fkc-tabs\s*\{/);
    for (const part of ['list', 'tab', 'label', 'badge', 'panel']) {
      expect(c, `missing .fkc-tabs__${part}`).toContain(`.fkc-tabs__${part}`);
    }
    expect(c).toContain('--fkc-tabs-indicator-size:');
    expect(c).toContain('--fkc-tabs-radius:');
    expect(c).toContain('.fkc-tabs[data-fkc-variant="pill"]');
    expect(c).toContain('.fkc-tabs[data-fkc-orientation="vertical"]');
    expect(c).toContain('.fkc-tabs__tab[data-fkc-state="active"]');
    // Accordion
    expect(c).toMatch(/\.fkc-accordion\s*\{/);
    for (const part of ['item', 'heading', 'trigger', 'title', 'icon', 'panel', 'content']) {
      expect(c, `missing .fkc-accordion__${part}`).toContain(`.fkc-accordion__${part}`);
    }
    expect(c).toContain('--fkc-accordion-radius:');
    expect(c).toContain('--fkc-accordion-gap:');
    expect(c).toContain('.fkc-accordion[data-fkc-type=');
    expect(c).toContain('.fkc-accordion__item[data-fkc-open]');
    // Breadcrumb
    expect(c).toMatch(/\.fkc-breadcrumb\s*\{/);
    for (const part of ['list', 'item', 'link', 'separator', 'expand']) {
      expect(c, `missing .fkc-breadcrumb__${part}`).toContain(`.fkc-breadcrumb__${part}`);
    }
    expect(c).toContain('--fkc-breadcrumb-gap:');
    expect(c).toContain('--fkc-breadcrumb-sep-color:');
    expect(c).toContain('.fkc-breadcrumb[data-fkc-collapsed]');
    expect(c).toContain('.fkc-breadcrumb__link[aria-current="page"]');
    // Pagination
    expect(c).toMatch(/\.fkc-pagination\s*\{/);for (const part of [
      'list',
      'item',
      'page',
      'prev',
      'next',
      'ellipsis',
      'size',
      'total',
      'status'
    ]) {
      expect(c, `missing .fkc-pagination__${part}`).toContain(`.fkc-pagination__${part}`);
    }
    expect(c).toContain('--fkc-pagination-gap:');
    expect(c).toContain('--fkc-pagination-page-size:');
    expect(c).toContain('.fkc-pagination[data-fkc-compact]');
    expect(c).toContain('.fkc-pagination__page[aria-current="page"]');
  });

  it('EmptyState and ErrorBoundary: parts and attributes', () => {
    const c = css();
    expect(c).toMatch(/\.fkc-empty-state\s*\{/);
    for (const part of [
      'illustration',
      'content',
      'title',
      'description',
      'actions',
      'action',
      'secondary'
    ]) {
      expect(c, `missing .fkc-empty-state__${part}`).toContain(`.fkc-empty-state__${part}`);
    }
    expect(c).toContain('--fkc-empty-state-icon-size:');
    expect(c).toContain('--fkc-empty-state-gap:');
    expect(c).toContain('.fkc-empty-state[data-fkc-variant="error"]');
    expect(c).toContain('.fkc-empty-state[data-fkc-variant="offline"]');

    expect(c).toMatch(/\.fkc-error-boundary\s*\{/);
    for (const part of ['content', 'title', 'actions', 'action']) {
      expect(c, `missing .fkc-error-boundary__${part}`).toContain(`.fkc-error-boundary__${part}`);
    }
    expect(c).toContain('--fkc-error-boundary-padding:');
    expect(c).toContain('.fkc-error-boundary[data-fkc-state="error"]');
    expect(c).toContain('.fkc-error-boundary__action[data-fkc-action="reload"]');
  });
});

describe('T902 — overlay motion', () => {
  it('floating surfaces grow from their resolved side and animate out', () => {
    const c = css();
    expect(c).toContain('@keyframes fkc-pop-in');
    expect(c).toContain('@keyframes fkc-pop-out');
    for (const side of ['top', 'bottom', 'left', 'right']) {
      expect(c).toContain(`[data-fkc-placement^="${side}"]`);
    }
    expect(c).toContain('transform-origin: top center');
    expect(c).toContain('transform-origin: bottom center');
    expect(c).toContain('[data-fkc-state="closing"]');
    expect(c).toContain('--fkc-duration-normal');
    expect(c).toContain('--fkc-duration-fast');
  });

  it('native dialogs defer display and overlay so they animate out', () => {
    const c = css();
    expect(c).toContain('transition-behavior: allow-discrete');
    expect(c).toContain('display var(--fkc-duration-normal)');
    expect(c).toContain('overlay var(--fkc-duration-normal)');
    expect(c).toContain('.fkc-drawer:not([open])[data-fkc-side="start"]');
  });

  it('toast enters from the region edge with the spring curve and collapses on exit', () => {
    const c = css();
    expect(c).toContain('@keyframes fkc-toast-out');
    expect(c).toContain('--fkc-ease-spring');
    expect(c).toContain('.fkc-toast[data-fkc-state="closing"]');
  });
});

describe('content', () => {
  it('includes the generated tokens (@forgekc/tokens)', () => {
    const c = css();
    expect(c).toContain('--fkc-p-brand-600');
    expect(c).toContain('--fkc-color-primary: var(--fkc-p-brand-400)');
    expect(c).toContain('--fkc-space-4: 1rem');
  });

  it('layout utilities with min-height/min-width 0', () => {
    const c = css();
    const fill = c.slice(c.indexOf('.fkc-fill'), c.indexOf('}', c.indexOf('.fkc-fill')));
    expect(fill).toMatch(/inline-size:\s*100%/);
    expect(fill).toMatch(/min-block-size:\s*0/);
    expect(fill).toMatch(/min-inline-size:\s*0/);
    const area = c.slice(c.indexOf('.fkc-layout-area'), c.indexOf('}', c.indexOf('.fkc-layout-area')));
    expect(area).toMatch(/min-block-size:\s*0/);
    expect(area).toMatch(/overflow:\s*hidden/);
  });

  it('print: hides app chrome and avoids breaking lines', () => {
    const c = css();
    const printIdx = c.indexOf('@media print');
    const printBlock = c.slice(printIdx);
    expect(printBlock).toContain('[data-fkc-print="hide"]');
    expect(printBlock).toMatch(/--fkc-color-bg:\s*#fff/);
    expect(printBlock).toMatch(/break-inside:\s*avoid/);
    expect(printBlock).toContain('.fkc-toast-region');
  });

  it('generation is deterministic', () => {
    expect(css()).toBe(css());
  });
});

describe('T2.5 — forced colors', () => {
  it('keeps focus and boundaries on system colours and never opts out', () => {
    const c = css();
    expect(c).toContain('@media (forced-colors: active)');
    expect(c).toContain('--fkc-color-focus: Highlight');
    expect(c).toContain('--fkc-color-control-border: ButtonBorder');
    expect(c).toContain('outline: 2px solid Highlight');
    expect(c).not.toMatch(/forced-color-adjust:\s*none/);
  });
});

describe('T2.6 — experimental themes', () => {
  it('ships glass with a blur and opaque fallbacks', () => {
    const c = css();
    expect(c).toContain('[data-theme="glass"]');
    expect(c).toContain('--fkc-glass-blur: blur(16px)');
    expect(c).toContain('@supports not');
    expect(c).toContain('@media (prefers-reduced-transparency: reduce)');
    expect(c).toContain('backdrop-filter: var(--fkc-glass-blur)');
  });

  it('ships neu with soft shadows and a dark variant', () => {
    const c = css();
    expect(c).toContain('[data-theme="neu"]');
    expect(c).toContain('[data-theme="neu"][data-mode="dark"]');
    expect(c).toContain('--fkc-shadow-md: 4px 4px 8px');
    expect(c).toContain('--fkc-radius-md: 1rem');
  });

  it('gives the high-contrast theme its 3px ring and the theme alias', () => {
    const c = css();
    expect(c).toContain('[data-theme="high-contrast"]');
    expect(c).toContain('outline: 3px solid var(--fkc-color-focus)');
  });

  it('scopes dark mode to wrappers as well as the root (theme demos)', () => {
    const c = css();
    expect(c).toContain(':root[data-mode="dark"], [data-mode="dark"]');
  });
});
