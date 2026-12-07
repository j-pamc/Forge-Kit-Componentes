'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Heading, Input, Tabs, Text } from '@forgekc/react';
import type { ApiProp, ComponentApi } from '@/lib/api';
import type { ComponentContract } from '@/lib/contracts';
import { CodeBlock } from './code-block';
import { dataContracts } from '@/lib/data-contracts';
import { InlineMd } from './inline-md';

const LEAD: Record<ApiProp['kind'], string> = {
  prop: 'Pass these as attributes: <Component name={value} />. Required props come first, then the ones used most; the rest follow in the order they are declared.',
  event: 'Pass a function. Each one is called when the thing named happens, with the value shown in the type (the new value, never the DOM event).',
  slot: 'Content you put inside the component or pass as a prop. Plain strings work everywhere; use elements when you need markup.'
};

const TITLES: Record<ApiProp['kind'], string> = { prop: 'Props', event: 'Events', slot: 'Slots' };

/** Props everyone looks for first. */
const COMMON = new Set(['variant', 'tone', 'size', 'value', 'defaultValue', 'disabled', 'label', 'error', 'errorMessage', 'color', 'background']);

const isMain = (prop: ApiProp, baseKeys: string[]) => prop.required || baseKeys.includes(prop.name) || COMMON.has(prop.name);

function Table({ component, kind, rows }: { component: string; kind: ApiProp['kind']; rows: ApiProp[] }) {
  const title = TITLES[kind];
  return (
    <div className="site-api-scroll" role="region" aria-label={`${component} ${title.toLowerCase()}`} tabIndex={0}>
      <table className="site-api-table">
        <caption className="fkc-visually-hidden">
          {component} {title.toLowerCase()}
        </caption>
        <thead>
          <tr>
            <th scope="col">{kind === 'event' ? 'Event' : kind === 'slot' ? 'Slot' : 'Prop'}</th>
            <th scope="col">Type</th>
            <th scope="col">Default</th>
            <th scope="col">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((prop) => (
            <tr key={prop.name}>
              <th scope="row">
                <code>{prop.name}</code>
                {prop.required ? <span className="site-api-required"> required</span> : null}
              </th>
              <td>
                <code>{prop.type}</code>
              </td>
              <td>{prop.default ? <code>{prop.default}</code> : '—'}</td>
              <td>{prop.description || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Props are read by purpose, so a long list (DataTable has 40+) is never one flat wall. */
const GROUPS: Array<{ id: string; title: string; hint: string; match: (prop: ApiProp) => boolean }> = [
  {
    id: 'required',
    title: 'Required',
    hint: 'Without these the component has nothing to render.',
    match: (prop) => prop.required
  },
  {
    id: 'data',
    title: 'Data and content',
    hint: 'What the component shows.',
    match: (prop) =>
      /^(data|items|options|columns|tasks|events|nodes|rows|slides|steps|files|sources?|model|root|cards|stages|resources|presets|actions|children)$/.test(prop.name) ||
      /\[\]$/.test(prop.type.trim())
  },
  {
    id: 'state',
    title: 'State',
    hint: 'Controlled with the value, uncontrolled with its default; both report changes through the matching event.',
    match: (prop) =>
      /^(value|checked|open|selected|page|view|date|query|expanded|collapsed|active|current|pressed|scale|sort)$/.test(prop.name) || /^default[A-Z]/.test(prop.name)
  },
  {
    id: 'appearance',
    title: 'Appearance and layout',
    hint: 'Look, size and arrangement.',
    match: (prop) =>
      /^(variant|size|color|background|tone|density|className|classNames|style|styles|unstyled|fullWidth|width|height|fill|compact|layout|orientation|align|placement|side|icon|iconEnd|iconOnly)$/.test(prop.name)
  },
  {
    id: 'text',
    title: 'Text, labels and accessibility',
    hint: 'Names, messages and translations.',
    match: (prop) =>
      /^(label|hint|error|errorMessage|placeholder|texts|caption|locale|title|description|tooltip|name|id|aria-.*|message)$/.test(prop.name)
  }
];

function groupProps(rows: ApiProp[], baseKeys: string[]): Array<{ id: string; title: string; hint: string; rows: ApiProp[] }> {
  const taken = new Set<string>();
  const out: Array<{ id: string; title: string; hint: string; rows: ApiProp[] }> = [];
  for (const group of GROUPS) {
    const found = rows.filter((prop) => !taken.has(prop.name) && group.match(prop));
    found.forEach((prop) => taken.add(prop.name));
    if (found.length > 0) out.push({ id: group.id, title: group.title, hint: group.hint, rows: found });
  }
  const rest = rows.filter((prop) => !taken.has(prop.name)).sort((a, b) => Number(isMain(b, baseKeys)) - Number(isMain(a, baseKeys)));
  if (rest.length > 0) out.push({ id: 'behavior', title: 'Behavior', hint: 'Switches and options that change how it works.', rows: rest });
  return out;
}

/** `value`/`defaultValue` pairs the component offers, with the event that reports them. */
function statePairs(rows: ApiProp[], events: ApiProp[]): Array<{ name: string; event: string | null }> {
  const names = new Set(rows.map((prop) => prop.name));
  const eventNames = new Set(events.map((prop) => prop.name));
  const pairs: Array<{ name: string; event: string | null }> = [];
  for (const prop of rows) {
    const match = /^default([A-Z]\w*)$/.exec(prop.name);
    if (!match) continue;
    const base = match[1]!.charAt(0).toLowerCase() + match[1]!.slice(1);
    if (!names.has(base)) continue;
    const handlers = [`on${match[1]}Change`, base === 'value' || base === 'checked' ? 'onChange' : '', base === 'selected' ? 'onSelect' : ''].filter(Boolean);
    pairs.push({ name: base, event: handlers.find((handler) => eventNames.has(handler)) ?? null });
  }
  return pairs;
}

function StateHelper({ component, pairs }: { component: string; pairs: Array<{ name: string; event: string | null }> }) {
  const first = pairs[0]!;
  const cap = first.name.charAt(0).toUpperCase() + first.name.slice(1);
  const handler = first.event ?? `on${cap}Change`;
  const code = [
    `// Uncontrolled: the component keeps ${first.name} itself`,
    `<${component} default${cap}={initial} />`,
    '',
    `// Controlled: you own ${first.name}`,
    `<${component} ${first.name}={${first.name}} ${handler}={set${cap}} />`
  ].join('\n');
  return (
    <div className="site-api-state">
      <Text size="sm" color="muted">
        Controlled or not: {pairs.map((pair) => `${pair.name} / default${pair.name.charAt(0).toUpperCase()}${pair.name.slice(1)}`).join(', ')}.
      </Text>
      <CodeBlock code={code} />
    </div>
  );
}

/** One kind of API rows: a sentence on how to use them, a filter, then the tables grouped by purpose. */
function KindPanel({
  component,
  kind,
  rows,
  baseKeys,
  events
}: {
  component: string;
  kind: ApiProp['kind'];
  rows: ApiProp[];
  baseKeys: string[];
  events: ApiProp[];
}) {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const visible = useMemo(
    () => (needle ? rows.filter((prop) => `${prop.name} ${prop.description} ${prop.type}`.toLowerCase().includes(needle)) : rows),
    [rows, needle]
  );
  const grouped = kind === 'prop' && rows.length > 8;
  const pairs = kind === 'prop' ? statePairs(rows, events) : [];
  const ordered = kind === 'prop' ? [...visible].sort((a, b) => Number(isMain(b, baseKeys)) - Number(isMain(a, baseKeys))) : visible;
  return (
    <div className="site-api-panel">
      <Text color="muted">{LEAD[kind]}</Text>
      {pairs.length > 0 ? <StateHelper component={component} pairs={pairs} /> : null}
      {rows.length > 8 ? (
        <Input type="search" label={`Filter ${TITLES[kind].toLowerCase()}`} placeholder={`Filter ${rows.length} ${TITLES[kind].toLowerCase()} by name or description`} value={query} onChange={setQuery} />
      ) : null}
      {visible.length === 0 ? (
        <Text color="muted">Nothing matches “{query}”.</Text>
      ) : grouped ? (
        groupProps(visible, baseKeys).map((group) => (
          <section key={group.id} className="site-api-group" aria-labelledby={`${component}-${kind}-${group.id}`}>
            <Heading level={4} size="sm" id={`${component}-${kind}-${group.id}`}>
              {group.title} <span className="site-api-count">{group.rows.length}</span>
            </Heading>
            <Text size="sm" color="muted">
              {group.hint}
            </Text>
            <Table component={`${component} ${group.title.toLowerCase()}`} kind={kind} rows={group.rows} />
          </section>
        ))
      ) : (
        <Table component={component} kind={kind} rows={ordered} />
      )}
    </div>
  );
}

function Rules({ items, ordered }: { items: string[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className="site-rules">
      {items.map((rule) => (
        <li key={rule}>
          <InlineMd text={rule} />
        </li>
      ))}
    </List>
  );
}

/** How the component gets its data: the shape of the rows and, for a loader, its exact signature. */
function DataChapter({ component }: { component: string }) {
  const contract = dataContracts[component]!;
  return (
    <div className="site-api-panel">
      <Text color="muted">
        <InlineMd text={contract.summary} />
      </Text>
      {contract.blocks.map((block) => (
        <section key={block.title} className="site-api-group">
          <Heading level={4} size="sm">
            {block.title}
          </Heading>
          <Text size="sm" color="muted">
            <InlineMd text={block.text} />
          </Text>
          <CodeBlock code={block.code} lang="tsx" />
        </section>
      ))}
    </div>
  );
}

/** The ways to restyle it: real classes, data attributes and tokens taken from the component stylesheet. */
function CssChapter({ component, css }: { component: string; css: NonNullable<ComponentApi['css']> }) {
  const root = css.classes.find((name) => !name.includes('__') && !name.includes('--')) ?? css.classes[0];
  const part = css.classes.find((name) => name.includes('__'));
  const token = css.tokens[0];
  const attribute = css.attributes.find((a) => a.includes('='));
  const example = [
    '/* your stylesheet, outside any @layer: it wins over the bundle without !important */',
    token ? `.my-area .${root} {\n  ${token}: var(--brand-600); /* change one component token */\n}` : '',
    part ? `.${part} {\n  /* style one part directly */\n}` : '',
    attribute
      ? `.${root}[${attribute.split('=')[0]}="${attribute.split('=')[1]}"] {\n  /* style one variant or state */\n}`
      : ''
  ]
    .filter(Boolean)
    .join('\n\n');
  return (
    <div className="site-api-panel">
      <Text color="muted">
        Change the look with your own CSS, in this order of preference: set a token (safest), style a part by its class, or target a data
        attribute for one variant or state. Your rules win without <code>!important</code> because the library lives in cascade layers.
      </Text>
      <ol className="site-rules">
        <li>
          <strong>Tokens</strong> are variables you set on the component or a wrapper: <code>{css.tokens.join(', ') || '—'}</code>
        </li>
        <li>
          <strong>Parts</strong> are the classes you can style: <code>{css.classes.map((name) => `.${name}`).join(', ') || '—'}</code>
        </li>
        <li>
          <strong>States</strong> are attributes you can select:{' '}
          <code>{css.attributes.map((name) => `[${name.includes('=') ? `${name.split('=')[0]}="${name.split('=')[1]}"` : name}]`).join(', ') || '—'}</code>
        </li>
      </ol>
      <CodeBlock code={example} />
    </div>
  );
}

/** What to call things: each row says what the names are for. */
function ReferencePanel({ contract, extendsList }: { contract: ComponentContract | null; extendsList: string[] }) {
  const rows: Array<[string, string[]]> = contract
    ? [
        ['Variants', contract.variants],
        ['Tones', contract.tones ?? []],
        ['Sizes', contract.sizes],
        ['States', contract.states],
        ['Text keys', contract.texts]
      ]
    : [];
  const HINT: Record<string, string> = {
    Variants: 'values of the variant prop',
    Tones: 'values of the tone prop: the semantic colour',
    Sizes: 'values of the size prop',
    States: 'states the component can be in; style them with the matching attribute',
    'Text keys': 'built-in messages; pass them in `texts`, or once in the provider, to translate or reword them'
  };
  const filled = rows.filter(([, values]) => values.length > 0);
  return (
    <div className="site-api-panel">
      {extendsList.length > 0 ? (
        <Text color="muted">
          Also accepts every attribute of the element it renders: <code>{extendsList.join(', ')}</code>
        </Text>
      ) : null}
      {filled.length > 0 ? (
        <dl className="site-api">
          {filled.map(([label, values]) => (
            <div key={label}>
              <dt>
                {label}
                <span className="site-api-hint"> — {HINT[label]}</span>
              </dt>
              <dd>{values.join(', ')}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <Text color="muted">This utility is documented through its consumer components.</Text>
      )}
    </div>
  );
}

/** The API area as tabs, one chapter per tab, so long content is read one piece at a time. */
export function ApiChapters({
  component,
  api,
  contract,
  baseKeys
}: {
  component: string;
  api: ComponentApi | null;
  contract: ComponentContract | null;
  baseKeys: string[];
}) {
  const items: Array<{ id: string; label: string; content: ReactNode }> = [];
  for (const kind of ['prop', 'event', 'slot'] as const) {
    const rows = api?.props.filter((prop) => prop.kind === kind) ?? [];
    if (rows.length > 0) {
      items.push({
        id: kind,
        label: `${TITLES[kind]} (${rows.length})`,
        content: <KindPanel component={component} kind={kind} rows={rows} baseKeys={baseKeys} events={api?.props.filter((prop) => prop.kind === 'event') ?? []} />
      });
    }
  }
  if (dataContracts[component]) items.push({ id: 'data', label: 'Data', content: <DataChapter component={component} /> });
  if (api?.css && api.css.classes.length > 0) items.push({ id: 'css', label: 'CSS', content: <CssChapter component={component} css={api.css} /> });
  if (api?.spec && api.spec.behavior.length > 0) {
    items.push({
      id: 'behavior',
      label: 'Behavior',
      content: (
        <div className="site-api-panel">
          <Text color="muted">What you can rely on, in the order it happens.</Text>
          <Rules items={api.spec.behavior} ordered />
        </div>
      )
    });
  }
  if (api?.spec && api.spec.a11y.length > 0) {
    items.push({
      id: 'accessibility',
      label: 'Accessibility',
      content: (
        <div className="site-api-panel">
          <Text color="muted">What the component does for assistive technology, and what is left to you.</Text>
          <Rules items={api.spec.a11y} />
        </div>
      )
    });
  }
  items.push({ id: 'reference', label: 'Names', content: <ReferencePanel contract={contract} extendsList={api?.extends ?? []} /> });
  return <Tabs label={`${component} API`} items={items} defaultValue={items[0]!.id} />;
}
