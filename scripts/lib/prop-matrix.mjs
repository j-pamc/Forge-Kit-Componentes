/**
 * Builds the "every configuration" matrix of a component from its props interface: one example per
 * value of each string-union prop (variant, size, color, shape, ...) and one per state-like boolean
 * (disabled, loading, checked, ...), all layered over the component's base example. Nothing is
 * invented: the values are exactly the union members written in the code.
 */

/** Props that are not a visual configuration of the component itself. */
const SKIP_UNIONS = new Set(['as', 'placement', 'side', 'locale', 'role', 'autoComplete', 'inputMode']);

/** Booleans that describe a visible state or option and are safe to show inline. */
const STATE_BOOLEANS = [
  'disabled',
  'readOnly',
  'required',
  'loading',
  'clearable',
  'checked',
  'defaultChecked',
  'indeterminate',
  'fullWidth',
  'dot',
  'removable',
  'truncate',
  'compact',
  'showTotal',
  'wrap',
  'iconOnly',
  'dismissible',
  'busy',
  'visible',
  'collapsible',
  'sticky',
  'stickyHeader',
  'external',
  'showWeekNumbers',
  'collapsed',
  'defaultCollapsed'
];

/** Props whose presence is a state; the sample text is plain English data. */
const STATE_STRINGS = {
  error: 'Something needs your attention.',
  hint: 'Helpful guidance for this field.'
};

/** `string`, `boolean | string`, `string | boolean` — the field-error props are all of these. */
const acceptsString = (type) => /(^|\|)\s*string\s*(\||$)/.test(type.replace(/\s+/g, ' '));

const GROUP_TITLES = {
  variant: 'Variants',
  size: 'Sizes',
  color: 'Colors',
  shape: 'Shapes',
  orientation: 'Orientation',
  direction: 'Direction',
  align: 'Alignment',
  justify: 'Justification',
  gap: 'Gap',
  padding: 'Padding',
  tone: 'Tones',
  status: 'Statuses',
  politeness: 'Politeness',
  type: 'Types'
};

const titleCase = (text) => text.charAt(0).toUpperCase() + text.slice(1).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();

/** `'a' | 'b' | 'c'` -> ['a', 'b', 'c'] (only when every member is a string literal). */
export function stringUnion(type) {
  const parts = type.split('|').map((part) => part.trim());
  if (parts.length < 2) return null;
  const values = [];
  for (const part of parts) {
    const match = /^'([^']*)'$/.exec(part) ?? /^"([^"]*)"$/.exec(part);
    if (!match) return null;
    values.push(match[1]);
  }
  return values;
}

/** `type ButtonVariant = 'a' | 'b'` declarations of every source file -> { ButtonVariant: "'a' | 'b'" }. */
export function typeAliases(sources) {
  const aliases = new Map();
  for (const text of sources) {
    for (const match of text.matchAll(/(?:export\s+)?type\s+([A-Za-z0-9_]+)\s*=\s*([^;{]+);/g)) {
      const body = match[2].replace(/\s+/g, ' ').trim();
      if (stringUnion(body)) aliases.set(match[1], body);
    }
  }
  return aliases;
}

export function propMatrix(props, base, aliases = new Map()) {
  if (!base) return [];
  props = props.map((prop) => {
    const alias = aliases.get(prop.type.replace(/\s/g, ''));
    return alias ? { ...prop, type: alias } : prop;
  });
  const groups = [];
  const states = [];
  for (const prop of props) {
    if (prop.kind !== 'prop') continue;
    const union = stringUnion(prop.type);
    // `type` is a configuration (Accordion single/multiple) unless it is the native button type
    const nativeType = union?.includes('submit') ?? false;
    if (union && !SKIP_UNIONS.has(prop.name) && !nativeType && union.length <= 12) {
      groups.push({
        group: GROUP_TITLES[prop.name] ?? `${titleCase(prop.name)} options`,
        prop: prop.name,
        values: union.map((value) => ({ label: value, args: { ...base, [prop.name]: value } }))
      });
      continue;
    }
    if (prop.type === 'boolean' && STATE_BOOLEANS.includes(prop.name) && base[prop.name] !== true) {
      states.push({ label: titleCase(prop.name), args: { ...base, [prop.name]: true } });
      continue;
    }
    if (prop.name in STATE_STRINGS && acceptsString(prop.type) && base[prop.name] === undefined) {
      states.push({ label: titleCase(prop.name), args: { ...base, [prop.name]: STATE_STRINGS[prop.name] } });
    }
  }
  if (states.length > 0) groups.push({ group: 'States', prop: '', values: states });
  return groups;
}
