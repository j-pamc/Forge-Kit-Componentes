'use client';

import Link from 'next/link';
import { Heading, Icon, Text } from '@forgekc/react';
import '../app/component-index.css';
import { ComponentThumb } from './component-thumb';
import { componentCount, componentGroups, componentSlug, pageLabel, pagesOfGroup } from '@/lib/component-list';
import { basePath, type Locale } from '@/lib/locale-utils';

export function ComponentIndex({ locale }: { locale: Locale }) {
  const docs = `${basePath(locale)}/docs`;

  return (
    <>
      <article className="site-docs-content">
        <header className="site-docs-header">
          <Text as="span" className="site-eyebrow">
            Documentation
          </Text>
          <Heading level={1}>Components</Heading>
          <Text size="lg" color="muted">
            {componentCount} components. Every page has a live preview, a copyable usage snippet and
            the generated API metadata.
          </Text>
        </header>

        {componentGroups.filter((group) => pagesOfGroup(group).length > 0).map((group) => (
          <section key={group.id} id={group.id} className="site-docs-section">
            <Heading level={2}>{group.title}</Heading>
            <ul className="site-component-list">
              {pagesOfGroup(group).map((item) => (
                <li key={item} className="site-component-card">
                  <ComponentThumb name={item} />
                  <Link href={`${docs}/components/${componentSlug(item)}`}>
                    <Text as="span">
                      <strong>{pageLabel(item)}</strong>
                    </Text>
                    <Text as="span" size="sm" color="muted">
                      {`Open the ${item} page`}
                    </Text>
                    <Icon name="arrow-right" size="sm" className="site-component-list__arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    </>
  );
}
