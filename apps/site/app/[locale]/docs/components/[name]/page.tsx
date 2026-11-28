import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ComponentDocPage, componentSlugs } from '@/components/component-doc-page';
import { componentNameFromSlug } from '@/lib/catalog';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string; name: string }> };

export function generateStaticParams() {
  return localizedLocales.flatMap((locale) =>
    componentSlugs().map((name) => ({ locale, name }))
  );
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale, name } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  return {
    title: componentNameFromSlug(name) ?? name,
    alternates: { languages: languageAlternates(`/docs/components/${name}`) }
  };
}

export default async function LocalizedComponentPage({ params }: LocaleParams) {
  const { locale, name } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <ComponentDocPage locale={locale} slug={name} />;
}
