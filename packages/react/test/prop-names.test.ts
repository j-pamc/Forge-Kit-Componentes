/**
 * Prop names — the "Prop names" table.
 *
 * The generated API is the source of truth for the props we ship. Every deviation from the
 * table must appear in KNOWN_EXCEPTIONS with a short reason. The list is sorted and checked
 * for stale entries, so fixing a deviation means removing its entry: the list can only shrink.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

interface ApiProp {
  name: string;
  type?: string;
  kind?: string;
  description?: string;
}
interface ApiComponent {
  props?: ApiProp[];
}
type Api = Record<string, ApiComponent>;

interface Exception {
  component: string;
  prop: string;
  canonical: string;
  reason: string;
}
interface Deviation {
  component: string;
  prop: string;
  canonical: string;
  detail: string;
}

/** Sorted by component, then prop. These are today's deviations, not new names to copy. */
const KNOWN_EXCEPTIONS: readonly Exception[] = [
  {
    component: 'AlertDialog',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Dialog size scale predates the three-step convention; xs/xl/fullscreen stay for now.'
  },
  {
    component: 'Avatar',
    prop: 'status',
    canonical: 'tone',
    reason: 'Presence (online/away/busy/offline), not visual severity; tone is reserved for severity.'
  },
  {
    component: 'Chip',
    prop: 'onSelectedChange',
    canonical: 'onSelect',
    reason: 'Boolean select callback; rename to onSelect when Chip is next changed.'
  },
  {
    component: 'Combobox',
    prop: 'defaultValues',
    canonical: 'defaultValue',
    reason: 'Multi-select mode needs plural props alongside the single value/onChange pair.'
  },
  {
    component: 'Combobox',
    prop: 'onValuesChange',
    canonical: 'onChange',
    reason: 'Multi-select mode needs a second callback alongside the single text onChange.'
  },
  {
    component: 'Combobox',
    prop: 'values',
    canonical: 'value',
    reason: 'Multi-select mode needs plural props alongside the single value/onChange pair.'
  },
  {
    component: 'Container',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Layout width scale kept xl/full because it sizes containers, not controls.'
  },
  {
    component: 'Dialog',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Dialog size scale predates the three-step convention; xs/xl/fullscreen stay for now.'
  },
  {
    component: 'Drawer',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Drawer width scale kept full for the full-width panel.'
  },
  {
    component: 'FileExplorer',
    prop: 'onSelectionChange',
    canonical: 'onSelect',
    reason: 'onSelect already emits the primary id (same as Tree); the list needs its own callback.'
  },
  {
    component: 'Form',
    prop: 'defaultValues',
    canonical: 'defaultValue',
    reason: 'Form-wide record; the plural trio (values/defaultValues/onValuesChange) is historic.'
  },
  {
    component: 'Form',
    prop: 'onValuesChange',
    canonical: 'onChange',
    reason: 'Form-wide record; the plural trio (values/defaultValues/onValuesChange) is historic.'
  },
  {
    component: 'Form',
    prop: 'values',
    canonical: 'value',
    reason: 'Form-wide record; the plural trio (values/defaultValues/onValuesChange) is historic.'
  },
  {
    component: 'Heading',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Typography scale includes xl; the heading level is a separate prop.'
  },
  {
    component: 'LiveRegion',
    prop: 'visible',
    canonical: 'open',
    reason: 'Means shown instead of screen-reader-only, not overlay state; not an open prop yet.'
  },
  {
    component: 'Text',
    prop: 'size',
    canonical: 'size: sm | md | lg',
    reason: 'Typography scale includes xs/xl/2xl; this is a type scale, not a control size.'
  },
  {
    component: 'Toggler',
    prop: 'defaultPressed',
    canonical: 'defaultChecked',
    reason: 'ARIA pressed vocabulary; rename the trio to checked/defaultChecked/onChange.'
  },
  {
    component: 'Toggler',
    prop: 'onPressedChange',
    canonical: 'onChange',
    reason: 'ARIA pressed vocabulary; rename the trio to checked/defaultChecked/onChange.'
  },
  {
    component: 'Toggler',
    prop: 'pressed',
    canonical: 'checked',
    reason: 'ARIA pressed vocabulary; rename the trio to checked/defaultChecked/onChange.'
  },
];

/** Offending name -> canonical name from the table. */
const NAME_ALIASES: Record<string, string> = {
  onValueChange: 'onChange',
  onValuesChange: 'onChange',
  isOpen: 'open',
  visible: 'open',
  onToggle: 'onOpenChange',
  onCheckedChange: 'onChange',
  pressed: 'checked',
  defaultPressed: 'defaultChecked',
  onPressedChange: 'onChange',
  selectedId: 'selected',
  defaultSelectedId: 'defaultSelected',
  selectedIds: 'selected',
  defaultSelectedIds: 'defaultSelected',
  onSelectionChange: 'onSelect',
  onSelectedChange: 'onSelect',
  status: 'tone'
};

const CANONICAL_SIZES: readonly string[] = ['sm', 'md', 'lg'];

const key = (entry: { component: string; prop: string }) => `${entry.component}.${entry.prop}`;

function sourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...sourceFiles(full));
    else if (/\.tsx?$/.test(entry.name)) files.push(full);
  }
  return files;
}

/** Resolve `size?: ButtonSize` and chained aliases such as `MaskedInputSize = InputSize`. */
function readTypeAliases(): Map<string, string> {
  const aliases = new Map<string, string>();
  for (const file of sourceFiles(path.resolve(process.cwd(), 'src'))) {
    const code = readFileSync(file, 'utf8');
    for (const match of code.matchAll(/export\s+type\s+(\w+)\s*=\s*([^;]+);/g)) {
      aliases.set(match[1]!, match[2]!.trim());
    }
  }
  return aliases;
}

function resolveType(type: string, aliases: Map<string, string>, seen = new Set<string>()): string {
  const name = type.trim();
  const next = aliases.get(name);
  if (!next || seen.has(name)) return name;
  seen.add(name);
  return resolveType(next, aliases, seen);
}

/** Literal values of a size prop; a non-union type becomes one value so it is reported. */
function sizeValues(type: string, aliases: Map<string, string>): string[] {
  const resolved = resolveType(type, aliases);
  const literals = [...resolved.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
  return literals.length > 0 ? literals : [resolved];
}

function findDeviations(api: Api, aliases: Map<string, string>): Deviation[] {
  const found: Deviation[] = [];
  for (const [component, definition] of Object.entries(api)) {
    const props = definition.props ?? [];
    const names = new Set(props.map((prop) => prop.name));
    for (const prop of props) {
      // A deprecated alias is kept for compatibility; its replacement must already follow the table.
      if (/@deprecated\b|\bdeprecated\b/i.test(prop.description ?? '')) continue;
      const canonical = NAME_ALIASES[prop.name];
      if (canonical) {
        found.push({ component, prop: prop.name, canonical, detail: prop.type ?? '' });
      }
      // A plural value trio is the value concept; a bare `values` may be series or snap data.
      if ((prop.name === 'values' || prop.name === 'defaultValues') && names.has('onValuesChange')) {
        found.push({
          component,
          prop: prop.name,
          canonical: prop.name === 'values' ? 'value' : 'defaultValue',
          detail: prop.type ?? ''
        });
      }
      if (prop.name === 'size') {
        const outside = sizeValues(prop.type ?? '', aliases).filter(
          (value) => !CANONICAL_SIZES.includes(value)
        );
        if (outside.length > 0) {
          found.push({
            component,
            prop: 'size',
            canonical: 'size: sm | md | lg',
            detail: outside.join(', ')
          });
        }
      }
    }
  }
  return found.sort(
    (a, b) => a.component.localeCompare(b.component) || a.prop.localeCompare(b.prop)
  );
}

const api = JSON.parse(
  readFileSync(
    path.resolve(process.cwd(), '..', '..', 'apps', 'site', 'lib', 'api.generated.json'),
    'utf8'
  )
) as Api;

describe('prop names — generated API follows the prop names table', () => {
  it('the exception list is sorted, unique and explained', () => {
    const keys = KNOWN_EXCEPTIONS.map(key);
    expect(keys).toEqual([...keys].sort());
    expect(new Set(keys).size).toBe(keys.length);
    for (const exception of KNOWN_EXCEPTIONS) {
      expect(exception.canonical.length).toBeGreaterThan(0);
      expect(exception.reason.length).toBeGreaterThan(0);
    }
  });

  it('deviations in the generated API are all allowlisted', () => {
    const allowed = new Set(KNOWN_EXCEPTIONS.map(key));
    const unexpected = findDeviations(api, readTypeAliases())
      .filter((deviation) => !allowed.has(key(deviation)))
      .map((deviation) => `${key(deviation)} uses ${deviation.prop}, expected ${deviation.canonical}`);
    expect(unexpected).toEqual([]);
  });

  it('no stale exceptions remain, so the allowlist can only shrink', () => {
    const found = new Set(findDeviations(api, readTypeAliases()).map(key));
    const stale = KNOWN_EXCEPTIONS.map(key).filter((entry) => !found.has(entry));
    expect(stale).toEqual([]);
  });

  it('the detector catches new deviations and ignores ordinary props', () => {
    const sample: Api = {
      Demo: {
        props: [
          { name: 'value', type: 'string' },
          { name: 'onChange', type: '(value: string) => void' },
          { name: 'values', type: 'number[]' },
          { name: 'onValueChange', type: '(value: string) => void' },
          { name: 'isOpen', type: 'boolean' },
          { name: 'onToggle', type: '() => void' },
          { name: 'status', type: "'info' | 'danger'" },
          { name: 'size', type: "'sm' | 'xl'" },
          { name: 'onSelectedChange', type: '() => void', description: '@deprecated Use `onSelect`.' }
        ]
      }
    };
    const found = findDeviations(sample, new Map()).map(key);
    expect(found).toEqual([
      'Demo.isOpen',
      'Demo.onToggle',
      'Demo.onValueChange',
      'Demo.size',
      'Demo.status'
    ]);
  });
});
