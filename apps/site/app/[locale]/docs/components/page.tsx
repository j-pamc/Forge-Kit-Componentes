import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ComponentIndex } from '@/components/component-index';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  return {
    title: 'Components',
    alternates: { languages: languageAlternates('/docs/components') }
  };
}

export default async function LocaleComponentsPage({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <ComponentIndex locale={locale} />;
}
