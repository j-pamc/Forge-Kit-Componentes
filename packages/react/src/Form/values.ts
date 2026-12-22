/**
 * Form value helpers (FM1).
 *
 * Collection is native-first: `new FormData(form)` supplies every named control, so Input,
 * Select, Checkbox, Textarea and plain controls join the form without extra wiring. Custom
 * controls register a getter/setter through `useFormField` and are merged afterwards.
 */

export type FormValues = Record<string, unknown>;

/** Result of `validate`: a field→message map, or a promise of one (async validation). */
export type FormValidationResult =
  Record<string, string | undefined> | Promise<Record<string, string | undefined> | void> | void;
export type FormValidator = (values: FormValues) => FormValidationResult;

/** A custom control registered by `useFormField`. */
export interface CustomControl {
  name: string;
  id?: string;
  getValue: () => unknown;
  setValue?: (value: unknown) => void;
}

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isNativeControl = (element: Element): element is NativeControl =>
  element.tagName === 'INPUT' || element.tagName === 'SELECT' || element.tagName === 'TEXTAREA';

/** A name is a non-empty string; `RadioNodeList` and unnamed controls are ignored. */
const namedControl = (element: Element): string | undefined => {
  const name = (element as { name?: unknown }).name;
  return typeof name === 'string' && name.length > 0 ? name : undefined;
};

/** All native controls that carry `name`, in DOM order (disabled excluded unless asked). */
function controlsWithName(
  form: HTMLFormElement,
  name: string,
  includeDisabled = false
): NativeControl[] {
  return Array.from(form.elements).filter(
    (element): element is NativeControl =>
      isNativeControl(element) &&
      (includeDisabled || !element.disabled) &&
      namedControl(element) === name
  );
}

/**
 * `true` when controls sharing a name represent a group whose value is an array:
 * a checkbox group (several boxes, or a CheckboxGroup fieldset), a multi-select, or
 * Select's combobox `multiple` path (hidden inputs under `data-fkc-multiple`).
 */
function isGroupName(controls: NativeControl[]): boolean {
  const checkboxes = controls.filter(
    (control) =>
      control.tagName === 'INPUT' && (control as HTMLInputElement).type === 'checkbox'
  );
  return (
    checkboxes.length > 1 ||
    checkboxes.some((control) => control.closest('.fkc-checkbox-group') !== null) ||
    controls.some(
      (control) => control.tagName === 'SELECT' && (control as HTMLSelectElement).multiple
    ) ||
    controls.some((control) => control.closest('[data-fkc-multiple]') !== null)
  );
}

/**
 * Parses `address.city` and `items[0].qty` into path segments.
 * A segment is a string key or a numeric array index.
 */
export function parsePath(name: string): Array<string | number> {
  const parts: Array<string | number> = [];
  const pattern = /\[(\d+)\]|([^.[\]]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(name)) !== null) {
    if (match[1] !== undefined) parts.push(Number(match[1]));
    else if (match[2] !== undefined) parts.push(match[2]);
  }
  return parts;
}

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

/** Assigns `value` at a dotted/indexed path, creating objects and arrays as needed. */
export function setPath(target: FormValues, name: string, value: unknown): void {
  const parts = parsePath(name);
  if (parts.length === 0) return;
  if (parts.some((part) => UNSAFE_KEYS.has(String(part)))) return;

  let node: Record<string, unknown> = target;
  for (let index = 0; index < parts.length - 1; index += 1) {
    const key = String(parts[index]);
    const nextIsIndex = typeof parts[index + 1] === 'number';
    const child = node[key];
    if (typeof child !== 'object' || child === null) {
      node[key] = nextIsIndex ? [] : {};
    }
    node = node[key] as Record<string, unknown>;
  }
  node[String(parts[parts.length - 1])] = value;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Turns a (possibly nested) values object into `[path, value]` pairs.
 * Arrays of primitives stay whole (`tags` with `['a', 'b']`) so checkbox groups and
 * multi-selects receive the full list; arrays of objects become `items[0].qty`.
 */
export function flattenValues(values: FormValues): Array<[string, unknown]> {
  const rows: Array<[string, unknown]> = [];
  const walk = (path: string, value: unknown): void => {
    if (Array.isArray(value)) {
      const primitive = value.every((item) => !isPlainObject(item) && !Array.isArray(item));
      if (primitive || value.length === 0) {
        rows.push([path, value]);
        return;
      }
      value.forEach((item, index) => walk(`${path}[${index}]`, item));
      return;
    }
    if (isPlainObject(value)) {
      for (const [key, child] of Object.entries(value)) {
        walk(path ? `${path}.${key}` : key, child);
      }
      return;
    }
    rows.push([path, value]);
  };

  for (const [key, value] of Object.entries(values)) walk(key, value);
  return rows;
}

/** `true` when the control (or the component root around it) declares a numeric value. */
function isNumberControl(control: NativeControl): boolean {
  if (control.getAttribute('data-fkc-value-type') === 'number') return true;
  // Input/Select/… put `data-*` on their root; the native control is a descendant.
  const host = control.closest('[data-fkc-value-type]');
  return host?.getAttribute('data-fkc-value-type') === 'number';
}

const toNumber = (value: string): string | number => {
  const trimmed = value.trim();
  if (trimmed === '') return value;
  const parsed = Number(trimmed);
  return Number.isNaN(parsed) ? value : parsed;
};

/**
 * Collects the form values in DOM order.
 *
 * - Native controls come from `FormData` (unchecked checkboxes and disabled controls excluded).
 * - Checkbox groups and multi-selects become arrays.
 * - `data-fkc-value-type="number"` coerces non-empty values to numbers.
 * - Dotted and indexed names build nested objects and arrays.
 * - Custom controls registered by `useFormField` are merged last and win on a name clash.
 */
export function collectFormValues(
  form: HTMLFormElement,
  customControls: CustomControl[]
): FormValues {
  const values: FormValues = {};
  const grouped = new Map<string, Array<string | File>>();
  const byName = new Map<string, NativeControl[]>();

  for (const [name, value] of new FormData(form).entries()) {
    const list = grouped.get(name) ?? [];
    list.push(value);
    grouped.set(name, list);
  }

  for (const element of Array.from(form.elements)) {
    if (!isNativeControl(element) || element.disabled) continue;
    const name = namedControl(element);
    if (!name) continue;
    const list = byName.get(name) ?? [];
    list.push(element);
    byName.set(name, list);
  }

  for (const [name, list] of grouped) {
    const controls = byName.get(name) ?? [];
    const numeric = controls.some(isNumberControl);
    const coerce = (value: string | File): unknown =>
      numeric && typeof value === 'string' ? toNumber(value) : value;
    setPath(
      values,
      name,
      list.length > 1 || isGroupName(controls) ? list.map(coerce) : coerce(list[0] as string | File)
    );
  }

  // An unchecked group or an empty multi-select produces no FormData entry: keep `[]`.
  for (const [name, controls] of byName) {
    if (!grouped.has(name) && isGroupName(controls)) setPath(values, name, []);
  }

  for (const control of customControls) {
    setPath(values, control.name, control.getValue());
  }

  return values;
}

const setNativeValue = (
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string
): void => {
  if (control.value === value) return;
  // The prototype setter bypasses React's value tracker, so the dispatched event is observed.
  const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value');
  if (descriptor?.set) descriptor.set.call(control, value);
  else control.value = value;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
};

const setChecked = (control: HTMLInputElement, checked: boolean): void => {
  if (control.checked === checked) return;
  // A click is what React's checkbox/radio onChange listens to; it also toggles the native
  // state, so groups (CheckboxGroup, RadioGroup) keep their React state in sync with defaults.
  control.click();
  if (control.checked !== checked) {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked');
    if (descriptor?.set) descriptor.set.call(control, checked);
    else control.checked = checked;
    control.dispatchEvent(new Event('change', { bubbles: true }));
  }
};

function applyNativeValue(form: HTMLFormElement, name: string, value: unknown): void {
  for (const control of controlsWithName(form, name, true)) {
    if (control.tagName === 'SELECT') {
      const select = control as HTMLSelectElement;
      if (select.multiple) {
        const wanted = new Set((Array.isArray(value) ? value : [value]).map(String));
        for (const option of Array.from(select.options)) {
          option.selected = wanted.has(option.value);
        }
        select.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        const next = Array.isArray(value) ? value[0] : value;
        setNativeValue(select, next === undefined || next === null ? '' : String(next));
      }
      continue;
    }

    if (control.tagName === 'TEXTAREA') {
      setNativeValue(control as HTMLTextAreaElement, value === undefined || value === null ? '' : String(value));
      continue;
    }

    const input = control as HTMLInputElement;
    if (input.type === 'checkbox') {
      const checked = Array.isArray(value)
        ? value.map(String).includes(input.value)
        : typeof value === 'boolean'
          ? value
          : value === undefined || value === null || value === ''
            ? false
            : String(value) === input.value || (input.value === 'on' && Boolean(value));
      setChecked(input, checked);
      continue;
    }
    if (input.type === 'radio') {
      setChecked(input, String(value) === input.value);
      continue;
    }
    setNativeValue(input, value === undefined || value === null ? '' : String(value));
  }
}

/** Clears one native control to its empty value (unchecked / empty / first option). */
function clearNativeControl(element: NativeControl): void {
  if (element.tagName === 'SELECT') {
    const select = element as HTMLSelectElement;
    if (select.multiple) {
      for (const option of Array.from(select.options)) option.selected = false;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      select.selectedIndex = select.options.length > 0 ? 0 : -1;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return;
  }
  if (element.tagName === 'TEXTAREA') {
    setNativeValue(element as HTMLTextAreaElement, '');
    return;
  }
  const input = element as HTMLInputElement;
  if (input.type === 'checkbox' || input.type === 'radio') setChecked(input, false);
  else setNativeValue(input, '');
}

/**
 * Writes a values object into the native controls and custom controls of a form.
 *
 * `clearMissing` mirrors a controlled `values` object exactly: named controls that are not
 * present in `values` are reset. It is off by default so `setValues()` keeps merge semantics.
 */
export function applyValues(
  form: HTMLFormElement,
  customControls: CustomControl[],
  values: FormValues,
  options: { clearMissing?: boolean } = {}
): void {
  const custom = new Map(customControls.map((control) => [control.name, control]));
  const present = new Set<string>();
  for (const [name, value] of flattenValues(values)) {
    present.add(name);
    const control = custom.get(name);
    if (control?.setValue) control.setValue(value);
    else applyNativeValue(form, name, value);
  }

  if (!options.clearMissing) return;

  for (const element of Array.from(form.elements)) {
    if (!isNativeControl(element)) continue;
    const name = namedControl(element);
    if (name !== undefined && !present.has(name)) clearNativeControl(element);
  }
  for (const control of customControls) {
    if (!present.has(control.name)) control.setValue?.(undefined);
  }
}

/**
 * Clears every named control (unchecked boxes/radios, empty text fields, first option) and
 * every custom control. Used by `reset()` before the defaults are applied again.
 */
export function clearFormControls(
  form: HTMLFormElement,
  customControls: CustomControl[]
): void {
  for (const element of Array.from(form.elements)) {
    if (!isNativeControl(element) || namedControl(element) === undefined) continue;
    clearNativeControl(element);
  }

  for (const control of customControls) control.setValue?.(undefined);
}
