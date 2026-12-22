/**
 * DOM attributes that belong on the native control rather than the component wrapper.
 *
 * Form controls used to spread `tabIndex`, `onFocus`, `placeholder`… onto their root `<div>`,
 * where they did nothing. One shared split keeps the behaviour identical across Checkbox,
 * Switch and NumberInput.
 */

export const CONTROL_PROPS = new Set([
  'autoCapitalize',
  'autoComplete',
  'autoCorrect',
  'autoFocus',
  'dirName',
  'enterKeyHint',
  'form',
  'inputMode',
  'list',
  'maxLength',
  'minLength',
  'pattern',
  'placeholder',
  'readOnly',
  'spellCheck',
  'tabIndex',
  'onBlur',
  'onFocus',
  'onInput',
  'onKeyDown',
  'onKeyUp'
]);

/** Splits DOM props into the set for the native control and the set for the wrapper root. */
export function splitControlProps(
  rest: Record<string, unknown>,
  extra: readonly string[] = []
): { control: Record<string, unknown>; root: Record<string, unknown> } {
  const control: Record<string, unknown> = {};
  const root: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    if (CONTROL_PROPS.has(key) || extra.includes(key) || key.startsWith('aria-')) control[key] = value;
    else root[key] = value;
  }
  return { control, root };
}
