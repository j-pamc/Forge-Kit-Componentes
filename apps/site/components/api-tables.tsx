'use client';

import type { ReactNode } from 'react';
import { Tabs, Text } from '@forgekc/react';
import type { ApiProp, ComponentApi } from '@/lib/api';
import type { ComponentContract } from '@/lib/contracts';
import { CodeBlock } from './code-block';
import { InlineMd } from './inline-md';

const LEAD: Record<ApiProp['kind'], string> = {
  prop: 'Pass these as attributes: <Component name={value} />. Required props come first, then the ones used most; the rest follow in the order they are declared.',
  event: 'Pass a function. Each one is called when the thing named happens, with the value shown in the type (the new value, never the DOM event).',
  slot: 'Content you put inside the component or pass as a prop. Plain strings work everywhere; use elements when you need markup.'
};

const TITLES: Record<ApiProp['kind'], string> = { prop: 'Props', event: 'Events', slot: 'Slots' };

/** Props everyone looks for first. */
const COMMON = new Set(['variant', 'size', 'value', 'defaultValue', 'disabled', 'label', 'error', 'errorMessage', 'color', 'background']);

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

/** One kind of API rows: a sentence on how to use them and the whole table, with no pagination. */
function KindPanel({ component, kind, rows, baseKeys }: { component: string; kind: ApiProp['kind']; rows: ApiProp[]; baseKeys: string[] }) {
  const ordered = kind === 'prop' ? [...rows].sort((a, b) => Number(isMain(b, baseKeys)) - Number(isMain(a, baseKeys))) : rows;
  return (
    <div className="site-api-panel">
      <Text color="muted">{LEAD[kind]}</Text>
      <Table component={component} kind={kind} rows={ordered} />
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
        ['Sizes', contract.sizes],
        ['States', contract.states],
        ['Text keys', contract.texts]
      ]
    : [];
  const HINT: Record<string, string> = {
    Variants: 'values of the variant prop',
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
        content: <KindPanel component={component} kind={kind} rows={rows} baseKeys={baseKeys} />
      });
    }
  }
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
