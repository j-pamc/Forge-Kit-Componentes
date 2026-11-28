/**
 * Canonical WCAG contrast pairs — single source for the tokens test (T2.8)
 * and the generated HTML report (scripts/contrast-report.mjs).
 *
 * Text pairs need AA 4.5:1; boundaries and focus rings need 3:1.
 */

export const MIN_TEXT = 4.5;
export const MIN_UI = 3;

/** [mode, foreground token, background token, minimum ratio] */
export const CONTRAST_PAIRS = [
  // orange used as text on every surface, in every mode
  ['dark', 'primary-text', 'surface', MIN_TEXT],
  ['dark', 'primary-text', 'bg', MIN_TEXT],
  ['dark', 'primary-text', 'surface-sunken', MIN_TEXT],
  ['light', 'primary-text', 'surface', MIN_TEXT],
  ['light', 'primary-text', 'bg', MIN_TEXT],
  ['light', 'primary-text', 'surface-sunken', MIN_TEXT],
  // light
  ['light', 'primary', 'on-primary', MIN_TEXT],
  ['light', 'danger', 'on-danger', MIN_TEXT],
  ['light', 'danger-hover', 'on-danger', MIN_TEXT],
  ['light', 'danger-active', 'on-danger', MIN_TEXT],
  ['light', 'success', 'on-success', MIN_TEXT],
  ['light', 'info', 'on-info', MIN_TEXT],
  ['light', 'warning', 'on-warning', MIN_TEXT],
  ['light', 'text', 'bg', MIN_TEXT],
  ['light', 'text-muted', 'bg', MIN_TEXT],
  ['light', 'text', 'surface-sunken', MIN_TEXT],
  ['light', 'text-muted', 'surface-sunken', MIN_TEXT],
  ['light', 'secondary', 'on-secondary', MIN_TEXT],
  ['light', 'link', 'surface', MIN_TEXT],
  ['light', 'danger-text', 'danger-subtle', MIN_TEXT],
  ['light', 'success-text', 'success-subtle', MIN_TEXT],
  ['light', 'warning-text', 'warning-subtle', MIN_TEXT],
  ['light', 'info-text', 'info-subtle', MIN_TEXT],
  ['light', 'control-border', 'surface', MIN_UI],
  ['light', 'focus', 'surface', MIN_UI],
  // dark
  ['dark', 'primary', 'on-primary', MIN_TEXT],
  ['dark', 'text', 'bg', MIN_TEXT],
  ['dark', 'text-muted', 'bg', MIN_TEXT],
  ['dark', 'text', 'surface-sunken', MIN_TEXT],
  ['dark', 'text-muted', 'surface-sunken', MIN_TEXT],
  ['dark', 'secondary', 'on-secondary', MIN_TEXT],
  ['dark', 'link', 'surface', MIN_TEXT],
  ['dark', 'danger-text', 'bg', MIN_TEXT],
  ['dark', 'success-text', 'bg', MIN_TEXT],
  ['dark', 'warning-text', 'bg', MIN_TEXT],
  ['dark', 'info-text', 'bg', MIN_TEXT],
  ['dark', 'control-border', 'surface', MIN_UI],
  ['dark', 'focus', 'surface', MIN_UI],
  ['dark', 'danger', 'on-danger', MIN_TEXT],
  ['dark', 'danger-hover', 'on-danger', MIN_TEXT],
  ['dark', 'danger-active', 'on-danger', MIN_TEXT],
  ['dark', 'success', 'on-success', MIN_TEXT]
];
