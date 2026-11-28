import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TemplateDetail } from '@/components/template-detail';
import { languageAlternates } from '@/lib/locales';
import { templateIds, templateTitle } from '@/lib/template-ids';

type IdParams = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return templateIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: IdParams): Promise<Metadata> {
  const { id } = await params;
  return { title: templateTitle(id) ?? 'Templates', alternates: { languages: languageAlternates(`/docs/templates/${id}`) } };
}

export default async function TemplateRoute({ params }: IdParams) {
  const { id } = await params;
  if (!templateIds.includes(id)) notFound();
  return <TemplateDetail id={id} locale="en" />;
}
