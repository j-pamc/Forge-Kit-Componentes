import type { Metadata } from 'next';
import { TemplatesPage } from '@/components/templates-page';
import { languageAlternates } from '@/lib/locales';

export const metadata: Metadata = {
  title: 'Templates',
  description: 'Ready-made screens built only with ForgeKC: download one screen or a whole project for Next.js or Vite.',
  alternates: { languages: languageAlternates('/docs/templates') }
};

export default function TemplatesRoute() {
  return <TemplatesPage locale="en" />;
}
