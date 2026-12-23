'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Command, type CommandItem } from '@forgekc/react';
import { docsNav } from '@/lib/docs';
import { componentGroups, componentSlug, pageLabel, pagesOfGroup } from '@/lib/catalog';
import { basePath, type Locale } from '@/lib/locale-utils';
import { searchSynonyms } from '@/lib/search-synonyms';
import type { SearchCopy } from './site-search';

/**
 * Loaded only when search opens: the Command component, the docs index and
 * the catalogue names all live in this lazy chunk instead of First Load JS.
 */
export default function SearchDialog({
  locale,
  copy,
  open,
  onOpenChange
}: {
  locale: Locale;
  copy: SearchCopy;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const docs = `${basePath(locale)}/docs`;

  const commands = useMemo<CommandItem[]>(() => {
    const pages: CommandItem[] = docsNav.map((item) => {
      const href = item.kind === 'components' ? `${docs}/components` : `${docs}/${item.slug}`;
      return {
        id: `page:${item.slug}`,
        label: item.label,
        group: copy.pages,
        keywords: [item.slug, docs, ...(searchSynonyms[item.slug] ?? [])],
        onSelect: () => router.push(href)
      };
    });
    const components: CommandItem[] = componentGroups.flatMap((group) =>
      pagesOfGroup(group).map((name) => ({
        id: `component:${name}`,
        label: pageLabel(name),
        group: 'Components',
        keywords: [componentSlug(name), group.title, pageLabel(name), ...(searchSynonyms[name] ?? [])],
        onSelect: () => router.push(`${docs}/components/${componentSlug(name)}`)
      }))
    );
    return [...pages, ...components];
  }, [copy.pages, docs, router]);

  return (
    <Command
      open={open}
      onOpenChange={onOpenChange}
      commands={commands}
      label={copy.label}
      placeholder={copy.placeholder}
      texts={{ empty: copy.empty }}
    />
  );
}
