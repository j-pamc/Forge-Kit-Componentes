import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { IconsPage } from '@/components/icons-page';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return localizedLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  return { title: 'Icons', alternates: { languages: languageAlternates('/docs/icons') } };
}

export default async function LocaleIconsRoute({ params }: LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <IconsPage locale={locale} />;
}
