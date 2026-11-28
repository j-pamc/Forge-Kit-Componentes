import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Landing } from '@/components/landing';
import {
  isLocale,
  languageAlternates,
  localizedLocales,
  texts
} from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  const t = texts[locale];
  return {
    title: t.landing.title,
    description: t.landing.message,
    alternates: { languages: languageAlternates() }
  };
}

export default async function LocaleHomePage({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <Landing locale={locale} />;
}
