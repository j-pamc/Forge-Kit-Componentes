import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsPage } from '@/components/docs-page';
import { docsPage, docsPages } from '@/lib/docs';
import { languageAlternates } from '@/lib/locales';

type SectionParams = { params: Promise<{ section: string }> };

export function generateStaticParams() {
  return Object.keys(docsPages).map((section) => ({ section }));
}

export async function generateMetadata({ params }: SectionParams): Promise<Metadata> {
  const { section } = await params;
  const page = docsPage(section);
  if (!page) return {};
  return {
    title: page.title,
    description: page.intro,
    alternates: { languages: languageAlternates(`/docs/${section}`) }
  };
}

export default async function DocsSectionPage({ params }: SectionParams) {
  const { section } = await params;
  const page = docsPage(section);
  if (!page) notFound();
  return <DocsPage locale="en" slug={section} page={page} />;
}
