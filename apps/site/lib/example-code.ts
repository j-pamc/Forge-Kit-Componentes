export type ExampleArgs = Record<string, unknown>;

const OVERLAYS = new Set(['Dialog', 'AlertDialog', 'Drawer', 'Popover', 'Tooltip', 'ContextMenu', 'DropdownMenu', 'Menu', 'ToastProvider']);

/** A one-line JSX element may not grow past this length. */
const MAX_LINE = 80;
/** A printed prop value longer than this is declared as a constant above the JSX. */
const HOIST_AFTER = 40;

/** Examples that render inline and cannot take over the page. */
export function isInlineExample(component: string, args: ExampleArgs): boolean {
  return !OVERLAYS.has(component) && args.open !== true;
}

/** `PrimaryButton` → `Primary button`. */
export function exampleTitle(name: string): string {
  const spaced = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function spaces(count: number): string {
  return ' '.repeat(count);
}

/** A string as JavaScript source: single quotes, with `'`, `\` and control characters escaped. */
function quote(value: string): string {
  let out = "'";
  for (const char of value) {
    switch (char) {
      case '\\':
        out += '\\\\';
        break;
      case "'":
        out += "\\'";
        break;
      case '\n':
        out += '\\n';
        break;
      case '\r':
        out += '\\r';
        break;
      case '\t':
        out += '\\t';
        break;
      case '\b':
        out += '\\b';
        break;
      case '\f':
        out += '\\f';
        break;
      case '\v':
        out += '\\v';
        break;
      case '\u2028':
        out += '\\u2028';
        break;
      case '\u2029':
        out += '\\u2029';
        break;
      default: {
        const code = char.codePointAt(0) ?? 0;
        out += code < 0x20 ? `\\u${code.toString(16).padStart(4, '0')}` : char;
      }
    }
  }
  return out + "'";
}

function objectKey(key: string): string {
  return IDENTIFIER.test(key) ? key : quote(key);
}

function objectSource(value: Record<string, unknown>, indent: number): string {
  const entries = Object.entries(value).filter(([, item]) => item !== undefined);
  if (entries.length === 0) return '{}';

  const rendered = entries.map(([key, item]) => `${objectKey(key)}: ${toSource(item, indent + 2)}`);
  const oneLine = `{ ${rendered.join(', ')} }`;
  if (!oneLine.includes('\n') && indent + oneLine.length <= MAX_LINE) return oneLine;

  const lines = entries.map(([key, item]) => `${spaces(indent + 2)}${objectKey(key)}: ${toSource(item, indent + 2)}`);
  return `{\n${lines.join(',\n')}\n${spaces(indent)}}`;
}

function arraySource(value: unknown[], indent: number): string {
  if (value.length === 0) return '[]';

  // Arrays of records read best as one object per line, even when they would fit on one line.
  if (value.every(isPlainObject)) {
    const lines = value.map((item) => `${spaces(indent + 2)}${objectSource(item, indent + 2)}`);
    return `[\n${lines.join(',\n')}\n${spaces(indent)}]`;
  }

  const oneLine = `[${value.map((item) => toSource(item, indent)).join(', ')}]`;
  if (!oneLine.includes('\n') && indent + oneLine.length <= MAX_LINE) return oneLine;

  const lines = value.map((item) => `${spaces(indent + 2)}${toSource(item, indent + 2)}`);
  return `[\n${lines.join(',\n')}\n${spaces(indent)}]`;
}

/** A value as readable JavaScript source, not JSON. `indent` is the column its first line starts at. */
export function toSource(value: unknown, indent = 0): string {
  if (typeof value === 'string') return quote(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return String(value);
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return arraySource(value, indent);
  if (isPlainObject(value)) return objectSource(value, indent);
  return 'undefined';
}

type Plan =
  | { kind: 'bare'; key: string }
  | { kind: 'string'; key: string; value: string; constant?: string }
  | { kind: 'expression'; key: string; value: unknown; constant?: string };

interface ChildrenPlan {
  text?: string;
  value?: unknown;
  constant?: string;
}

function constantName(key: string): string {
  return key === 'children' ? 'content' : key;
}

/** JSX string attributes keep double quotes unless the text would not survive a literal. */
function stringAttribute(key: string, value: string): string {
  if (/^[^"\\\n\r\t<>&{}\u0000-\u001f]*$/.test(value)) return `${key}="${value}"`;
  return `${key}={${quote(value)}}`;
}

function renderAttribute(plan: Plan, indent: number): string {
  const pad = spaces(indent);
  if (plan.kind === 'bare') return `${pad}${plan.key}`;
  if (plan.constant) return `${pad}${plan.key}={${plan.constant}}`;
  if (plan.kind === 'string') return `${pad}${stringAttribute(plan.key, plan.value)}`;
  return `${pad}${plan.key}={${toSource(plan.value, indent)}}`;
}

function renderInlineAttribute(plan: Plan): string {
  if (plan.kind === 'bare') return plan.key;
  if (plan.constant) return `${plan.key}={${plan.constant}}`;
  if (plan.kind === 'string') return stringAttribute(plan.key, plan.value);
  return `${plan.key}={${toSource(plan.value, 0)}}`;
}

function renderInlineChild(child: ChildrenPlan): string {
  if (child.text !== undefined) return child.text;
  if (child.constant) return `{${child.constant}}`;
  return `{${toSource(child.value, 0)}}`;
}

function renderChild(child: ChildrenPlan, indent: number): string {
  if (child.text !== undefined) return child.text;
  if (child.constant) return `{${child.constant}}`;
  return `{${toSource(child.value, indent)}}`;
}

/** One JSX element: short enough for one line, otherwise one prop per line and the close on its own line. */
function elementCode(component: string, plans: Plan[], children?: ChildrenPlan): string {
  const attributes = plans.map(renderInlineAttribute).join(' ');
  const inline = `<${component}${attributes ? ` ${attributes}` : ''}${children ? `>${renderInlineChild(children)}</${component}>` : ' />'}`;
  if (!inline.includes('\n') && inline.length <= MAX_LINE) return inline;

  const lines = [`<${component}`];
  for (const plan of plans) lines.push(renderAttribute(plan, 2));
  lines.push(children ? `>${renderChild(children, 2)}</${component}>` : '/>');
  return lines.join('\n');
}

function planFor(key: string, value: unknown, constants: string[] | null): Plan {
  if (value === true) return { kind: 'bare', key };
  const source = toSource(value);
  if (constants && source.length > HOIST_AFTER) {
    const name = constantName(key);
    constants.push(`const ${name} = ${source};`);
    return typeof value === 'string'
      ? { kind: 'string', key, value, constant: name }
      : { kind: 'expression', key, value, constant: name };
  }
  return typeof value === 'string' ? { kind: 'string', key, value } : { kind: 'expression', key, value };
}

function literalPlan(key: string, value: unknown): Plan {
  if (value === true) return { kind: 'bare', key };
  return typeof value === 'string' ? { kind: 'string', key, value } : { kind: 'expression', key, value };
}

/** Props of `args` whose printed value would be hoisted by `exampleCode`, mapped to their constant name. */
function hoistedProps(args: ExampleArgs): Map<string, string> {
  const hoisted = new Map<string, string>();
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined) continue;
    if (key === 'children' && typeof value === 'string') continue;
    if (toSource(value).length > HOIST_AFTER) hoisted.set(key, constantName(key));
  }
  return hoisted;
}

/** JSX for one example: string `children` becomes the element content. */
export function exampleCode(component: string, args: ExampleArgs): string {
  const { children, ...rest } = args;
  const constants: string[] = [];
  const plans: Plan[] = [];
  for (const [key, value] of Object.entries(rest)) {
    if (value !== undefined) plans.push(planFor(key, value, constants));
  }

  let child: ChildrenPlan | undefined;
  if (typeof children === 'string') child = { text: children };
  else if (children !== undefined) {
    const plan = planFor('children', children, constants);
    if (plan.kind !== 'bare' && plan.constant) child = { value: children, constant: plan.constant };
    else child = { value: children };
  }

  const jsx = elementCode(component, plans, child);
  return constants.length > 0 ? `${constants.join('\n')}\n\n${jsx}` : jsx;
}

/** Anchor id of one example (the right-rail table of contents links to it). */
export function exampleId(name: string): string {
  return 'example-' + name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function sameValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((item, index) => sameValue(item, right[index]));
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    return leftKeys.length === rightKeys.length && leftKeys.every((key) => rightKeys.includes(key) && sameValue(left[key], right[key]));
  }
  return false;
}

/**
 * Code for a configuration card: only the JSX. Values shared with the base example keep the
 * constant names declared once by the usage snippet; values that differ are printed literally.
 */
export function matrixCode(component: string, args: ExampleArgs, base: ExampleArgs): string {
  const { children, ...rest } = args;
  const shared = hoistedProps(base);
  const plans: Plan[] = [];
  for (const [key, value] of Object.entries(rest)) {
    if (value === undefined) continue;
    const name = shared.get(key);
    if (name && sameValue(value, base[key])) {
      plans.push(
        typeof value === 'string'
          ? { kind: 'string', key, value, constant: name }
          : { kind: 'expression', key, value, constant: name }
      );
    } else {
      plans.push(literalPlan(key, value));
    }
  }

  let child: ChildrenPlan | undefined;
  if (typeof children === 'string') child = { text: children };
  else if (children !== undefined) {
    const name = shared.get('children');
    child = name && sameValue(children, base.children) ? { value: children, constant: name } : { value: children };
  }

  return elementCode(component, plans, child);
}

export function groupId(group: string): string {
  return 'config-' + group.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}
