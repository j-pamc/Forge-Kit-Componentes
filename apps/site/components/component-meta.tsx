import Link from 'next/link';
import { componentSlug } from '@/lib/component-list';
import { basePath, type Locale } from '@/lib/locale-utils';
import { InlineMd } from './inline-md';
import type { ComponentApi } from '@/lib/api';

/** Short footer crediting the library components a page is built with. */
export function BuiltWith({ locale, names }: { locale: Locale; names: string[] }) {
  const docs = `${basePath(locale)}/docs`;
  return (
    <p className="site-built-with">
      <span className="site-built-with__label">This page is built with</span>{' '}
      {names.map((name, index) => (
        <span key={name}>
          {index > 0 ? ', ' : ''}
          <Link href={`${docs}/components/${componentSlug(name)}`}>{name}</Link>
        </span>
      ))}
      .
    </p>
  );
}

/** Facts bar of a component page: where to import it from, its CSS layer and the primitives it stands on. */
export function ComponentMeta({ api }: { name?: string; api: ComponentApi | null }) {
  const primitives = api?.contract?.primitives ?? [];
  return (
    <dl className="site-meta" aria-label="Component facts">
      <div>
        <dt>Import</dt>
        <dd>
          <code>{api?.entry ?? '@forgekc/react'}</code>
        </dd>
      </div>
      <div>
        <dt>CSS layer</dt>
        <dd>
          <code>fkc.components</code>
        </dd>
      </div>
      <div>
        <dt>Primitives</dt>
        <dd>{primitives.length === 0 ? 'none' : `${primitives.length}: ${primitives.join(', ')}`}</dd>
      </div>
    </dl>
  );
}

/** Accessibility note placed right after the preview it applies to. */
export function A11yCallout({ api }: { api: ComponentApi | null }) {
  const notes = api?.spec?.a11y.slice(0, 2) ?? [];
  if (notes.length === 0) return null;
  return (
    <aside className="site-callout" aria-label="Accessibility notes">
      <p className="site-callout__title">Accessibility</p>
      <ul>
        {notes.map((note) => (
          <li key={note}>
            <InlineMd text={note} />
          </li>
        ))}
      </ul>
    </aside>
  );
}
