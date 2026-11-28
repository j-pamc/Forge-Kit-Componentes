'use client';

import { type ComponentType } from 'react';
import Link from 'next/link';
import { Breadcrumb, Heading, Icon, Scrollspy, Text } from '@forgekc/react';
import '../app/docs-content.css';
import { BuiltWith } from './component-meta';
import { CodeBlock } from './code-block';
import { InlineMd } from './inline-md';
import { FieldsDemo, FormFieldDemo, FormSubmitDemo, FormsComparison, FieldGroupDemo } from './forms-demos';
import { CollectValuesDemo, CustomControlDemo } from './forms-demo';
import { LayoutPlayground } from './layout-playground';
import { TypographyCode, TypographyKbd, TypographyLinks, TypographyScale } from './typography-scale';
import type { DocsPageDef } from '@/lib/docs';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

/** Live examples that belong to a section of a guide page. */
const SECTION_DEMOS: Record<string, Record<string, ComponentType>> = {
  forms: {
    collect: CollectValuesDemo,
    custom: CustomControlDemo,
    choosing: FormsComparison,
    fields: FieldsDemo,
    form: FormSubmitDemo,
    'form-field': FormFieldDemo,
    'field-group': FieldGroupDemo,
    comparison: FormsComparison
  },
  layout: {
    playground: LayoutPlayground
  },
  typography: {
    scale: TypographyScale,
    code: TypographyCode,
    kbd: TypographyKbd,
    links: TypographyLinks
  }
};

export function DocsPage({
  locale,
  slug,
  page
}: {
  locale: Locale;
  slug: string;
  page: DocsPageDef;
}) {
  const { nav, t, base } = useSiteChrome();
  const docs = `${base}/docs`;
  const index = nav.findIndex((item) => item.slug === slug);
  const previous = index > 0 ? nav[index - 1] : undefined;
  const next = index >= 0 && index < nav.length - 1 ? nav[index + 1] : undefined;
  const hrefFor = (item: NonNullable<typeof previous>) =>
    item.slug === 'components' ? `${docs}/components` : `${docs}/${item.slug}`;

  const tocItems = page.sections.map((section) => ({ id: section.id, label: section.title }));

  return (
    <>
      <article className="site-docs-content">
        <Breadcrumb
          className="site-docs-crumbs"
          linkComponent={Link}
          items={[
            { label: t.nav.home, href: base || '/' },
            { label: t.docs.title, href: docs },
            { label: page.title }
          ]}
        />

        <header className="site-docs-header">
          <Text as="span" className="site-eyebrow">
            Documentation
          </Text>
          <Heading level={1}>{page.title}</Heading>
          <Text size="lg" color="muted">
            {page.intro}
          </Text>
        </header>

        {page.sections.map((section) => {
          const Demo = SECTION_DEMOS[slug]?.[section.id];
          return (
            <section key={section.id} id={section.id} className="site-docs-section">
              <Heading level={2}>{section.title}</Heading>
              {section.body ? (
                <Text color="muted">
                  <InlineMd text={section.body} />
                </Text>
              ) : null}
              {section.bullets ? (
                <ul className="site-list">
                  {section.bullets.map((item) => (
                    <li key={item}>
                      <InlineMd text={item} />
                    </li>
                  ))}
                </ul>
              ) : null}
              {Demo ? <Demo /> : null}
              {section.code ? <CodeBlock code={section.code} /> : null}
            </section>
          );
        })}

        <nav className="site-docs-pager" aria-label="Documentation pages">
          {previous ? (
            <Link className="site-docs-pager__item" href={hrefFor(previous)}>
              <Text as="span" size="xs" color="muted">
                Previous
              </Text>
              <span className="site-docs-pager__label">
                <Icon name="arrow-left" size="sm" />
                <Text as="span">{previous.label}</Text>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link className="site-docs-pager__item site-docs-pager__item--end" href={hrefFor(next)}>
              <Text as="span" size="xs" color="muted">
                Next
              </Text>
              <span className="site-docs-pager__label">
                <Text as="span">{next.label}</Text>
                <Icon name="arrow-right" size="sm" />
              </span>
            </Link>
          ) : null}
        </nav>

        <BuiltWith
          locale={locale}
          names={['Breadcrumb', 'Scrollspy', 'Code', 'Sidebar', 'Navbar', 'Command']}
        />
      </article>

      <Scrollspy
        className="site-on-this-page"
        label="On this page"
        title="On this page"
        items={tocItems}
        sticky
        collapsible
      />
    </>
  );
}
