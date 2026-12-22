import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsPage } from '@/components/docs-page';
import { docsPage, docsPages } from '@/lib/docs';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';

type LocaleSectionParams = { params: Promise<{ locale: string; section: string }> };

export function generateStaticParams() {
  const sections = Object.keys(docsPages);
  return localizedLocales.flatMap((locale) => sections.map((section) => ({ locale, section })));
}

export async function generateMetadata({ params }: LocaleSectionParams): Promise<Metadata> {
  const { locale, section } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  const page = docsPage(section, locale);
  if (!page) return {};
  return {
    title: page.title,
    description: page.intro,
    alternates: { languages: languageAlternates(`/docs/${section}`) }
  };
}

export default async function LocaleDocsSectionPage({ params }: LocaleSectionParams) {
  const { locale, section } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  const page = docsPage(section, locale);
  if (!page) notFound();
  return <DocsPage locale={locale} slug={section} page={page} />;
}
