import type { Metadata } from 'next';
import { ComponentDocPage, componentSlugs } from '@/components/component-doc-page';
import { componentNameFromSlug } from '@/lib/catalog';
import { languageAlternates } from '@/lib/locales';

type NameParams = { params: Promise<{ name: string }> };

export function generateStaticParams() {
  return componentSlugs().map((name) => ({ name }));
}

export async function generateMetadata({ params }: NameParams): Promise<Metadata> {
  const { name } = await params;
  return {
    title: componentNameFromSlug(name) ?? name,
    alternates: { languages: languageAlternates(`/docs/components/${name}`) }
  };
}

export default async function ComponentPage({ params }: NameParams) {
  const { name } = await params;
  return <ComponentDocPage locale="en" slug={name} />;
}
