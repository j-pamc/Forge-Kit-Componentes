import { notFound, permanentRedirect } from 'next/navigation';
import { ComponentDoc } from './component-doc';
import {
  componentNameFromSlug,
  componentSlug,
  legacyTargetOf,
  pageNames,
  retiredNameFromSlug,
  retiredComponents
} from '@/lib/catalog';
import { componentDoc } from '@/lib/component-docs';
import { readContract } from '@/lib/contracts';
import { apiOf } from '@/lib/api';
import { basePath, type Locale } from '@/lib/locale-utils';
import content from '@/lib/component-content.generated.json';
import type { ComponentContent } from './component-doc';

export async function ComponentDocPage({ locale, slug }: { locale: Locale; slug: string }) {
  const name = componentNameFromSlug(slug);
  if (name) {
    const index = pageNames.indexOf(name);
    const previous = index > 0 ? pageNames[index - 1] : undefined;
    const next = index < pageNames.length - 1 ? pageNames[index + 1] : undefined;
    const doc = componentDoc(name, locale);
    const specContent =
      locale === 'en'
        ? (content as Record<string, ComponentContent>)[name]
        : undefined;

    return (
      <ComponentDoc
        locale={locale}
        member={{
          name,
          description: doc.description,
          code: doc.code,
          contract: readContract(name),
          api: await apiOf(name),
          guidance: { whenToUse: doc.whenToUse, comparison: doc.comparison, related: doc.related },
          content: specContent ?? {
            purpose: [],
            behaviour: [],
            a11y: [],
            words: 0,
            spec: null
          }
        }}
        previous={previous}
        next={next}
      />
    );
  }

  // Old names still generate a page so the redirect works even when the host
  // does not run next.config redirects (for example a static export).
  const legacy = retiredNameFromSlug(slug);
  const target = legacy ? legacyTargetOf(legacy) : undefined;
  if (target) {
    const base = basePath(locale);
    const destination = target.name
      ? `${base}/docs/components/${componentSlug(target.name)}`
      : `${base}/docs/${target.page}`;
    permanentRedirect(target.section ? `${destination}#${target.section}` : destination);
  }

  notFound();
}

export function componentSlugs(): string[] {
  // One page per surviving component, plus the old URLs that redirect to the
  // surviving page or guide section.
  return [...new Set([...pageNames, ...retiredComponents].map(componentSlug))];
}
