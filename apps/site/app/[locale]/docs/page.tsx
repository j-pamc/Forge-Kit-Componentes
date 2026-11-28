import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsPage } from '@/components/docs-page';
import { docsPage, docsPages } from '@/lib/docs';
import { isLocale, languageAlternates, localizedLocales, texts } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  const t = texts[locale];
  return {
    title: t.docs.title,
    description: t.docs.intro,
    alternates: { languages: languageAlternates('/docs') }
  };
}

export default async function LocaleDocsPage({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <DocsPage locale={locale} slug="overview" page={docsPage('overview')!} />;
}
