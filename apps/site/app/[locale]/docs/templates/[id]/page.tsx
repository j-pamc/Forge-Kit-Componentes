import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TemplateDetail } from '@/components/template-detail';
import { isLocale, languageAlternates, localizedLocales } from '@/lib/locales';
import { templateIds, templateTitle } from '@/lib/template-ids';

type LocaleIdParams = { params: Promise<{ locale: string; id: string }> };

export function generateStaticParams() {
  return localizedLocales.flatMap((locale) => templateIds.map((id) => ({ locale, id })));
}

export async function generateMetadata({ params }: LocaleIdParams): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || locale === 'en') return {};
  return { title: templateTitle(id) ?? 'Templates', alternates: { languages: languageAlternates(`/docs/templates/${id}`) } };
}

export default async function LocaleTemplateRoute({ params }: LocaleIdParams) {
  const { locale, id } = await params;
  if (!isLocale(locale) || locale === 'en' || !templateIds.includes(id)) notFound();
  return <TemplateDetail id={id} locale={locale} />;
}
