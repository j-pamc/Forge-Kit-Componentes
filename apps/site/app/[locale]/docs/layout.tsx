import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { DocsFrame } from '@/components/docs-sidebar';
import { isLocale } from '@/lib/locales';

type LocaleParams = { params: Promise<{ locale: string }> };

export default async function LocaleDocsLayout({ children, params }: LocaleParams & { children: ReactNode }) {
  const { locale } = await params;
  if (!isLocale(locale) || locale === 'en') notFound();
  return <DocsFrame locale={locale}>{children}</DocsFrame>;
}
