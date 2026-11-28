import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TemplatesPage } from '@/components/templates-page';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  return { title: 'Templates', alternates: { languages: languageAlternates('/docs/templates') } };
}

export default async function LocaleTemplatesRoute({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <TemplatesPage locale={locale} />;
}
